import fs from 'node:fs';
import path from 'node:path';
import { Pool, type PoolClient } from 'pg';
import { resolveDatabaseUrlConfig } from './pgConfig.ts';
import type { RelationalDatabaseState } from './database.ts';

declare global {
  var _coineduPgPool: Pool | undefined;
}

const COINED_ADVISORY_LOCK_KEY = 72491823;

export interface PgPoolLike {
  query: <T = any>(text: string, values?: any[]) => Promise<{ rows: T[] }>;
  connect: () => Promise<PgClientLike>;
  end: () => Promise<void>;
}

export interface PgClientLike {
  query: <T = any>(text: string, values?: any[]) => Promise<{ rows: T[] }>;
  release: () => void;
}

async function pruneDeletedRows(
  client: PgClientLike,
  tableName: string,
  idColumn: string,
  retainedIds: string[]
): Promise<void> {
  if (retainedIds.length === 0) {
    await client.query(`DELETE FROM ${tableName}`);
    return;
  }
  await client.query(
    `DELETE FROM ${tableName} WHERE NOT (${idColumn} = ANY($1::varchar[]))`,
    [retainedIds]
  );
}

export class PostgresUrlAdapter {
  private pool: PgPoolLike | null = null;
  private isConnected = false;
  private writeQueue: Promise<void> = Promise.resolve();
  private redactedLabel = 'unconfigured';
  private configured = false;
  private lastKnownVersion = 0;

  public isEnabled(): boolean {
    return this.isConnected && this.pool !== null;
  }

  public getRedactedTarget(): string {
    return this.redactedLabel;
  }

  public getLastKnownVersion(): number {
    return this.lastKnownVersion;
  }

  public async healthCheck(): Promise<{
    provider: 'postgresql' | 'local-fallback';
    connected: boolean;
    configured: boolean;
  }> {
    if (!this.pool || !this.isConnected) {
      return {
        provider: 'local-fallback',
        connected: false,
        configured: this.configured,
      };
    }

    try {
      await this.pool.query('SELECT 1');
      return {
        provider: 'postgresql',
        connected: true,
        configured: true,
      };
    } catch {
      return {
        provider: 'postgresql',
        connected: false,
        configured: true,
      };
    }
  }

  public async flushAndClose(): Promise<void> {
    try {
      await this.writeQueue;
    } catch {
      // Queue errors are handled per write call
    }
    if (this.pool) {
      const poolToClose = this.pool;
      this.pool = null;
      this.isConnected = false;
      global._coineduPgPool = undefined;
      try {
        await poolToClose.end();
      } catch (err: any) {
        console.error('Error closing PostgreSQL connection pool:', err?.message || 'Close error');
      }
    }
  }

  public async initialize(
    initialFallbackState: RelationalDatabaseState,
    customPool?: PgPoolLike
  ): Promise<RelationalDatabaseState | null> {
    const isProduction = process.env.NODE_ENV === 'production';
    const allowLocalFallbackInProd = process.env.ALLOW_LOCAL_FALLBACK === 'true';

    const config = customPool
      ? {
          enabled: true,
          connectionString: 'injected-pool',
          useSsl: false,
          redactedLabel: 'injected-test-pool',
        }
      : resolveDatabaseUrlConfig(process.env.DATABASE_URL, process.env.DATABASE_SSL);

    this.redactedLabel = config.redactedLabel;
    this.configured = config.enabled;

    if (!config.enabled) {
      if (isProduction && !allowLocalFallbackInProd) {
        throw new Error(
          `DATABASE_URL is ${config.redactedLabel} in production mode. Configure a valid PostgreSQL DATABASE_URL (or explicitly set ALLOW_LOCAL_FALLBACK=true for non-production testing).`
        );
      }
      console.log(
        `CoinEdu DATABASE_URL is ${config.redactedLabel}; using local relational fallback store (development mode).`
      );
      return null;
    }

    try {
      if (customPool) {
        this.pool = customPool;
      } else {
        if (!global._coineduPgPool) {
          global._coineduPgPool = new Pool({
            connectionString: config.connectionString,
            ssl: config.useSsl ? { rejectUnauthorized: false } : undefined,
            max: 10,
            connectionTimeoutMillis: 10000,
          });

          global._coineduPgPool.on('error', (err) => {
            console.error('PostgreSQL pool idle client error:', err.message);
          });
        }
        this.pool = global._coineduPgPool;
      }

      // Apply relational SQL migration idempotently (never drops or destroys data)
      const migrationPath = path.resolve(process.cwd(), 'migrations/001_initial_schema.sql');
      if (fs.existsSync(migrationPath)) {
        const migrationSql = fs.readFileSync(migrationPath, 'utf8');
        await this.pool.query(migrationSql);
      }

      await this.pool.query(`
        CREATE TABLE IF NOT EXISTS coinedu_state_store (
          id VARCHAR(32) PRIMARY KEY,
          state_json JSONB NOT NULL,
          version BIGINT NOT NULL DEFAULT 1,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await this.pool.query(`
        ALTER TABLE coinedu_state_store ADD COLUMN IF NOT EXISTS version BIGINT NOT NULL DEFAULT 1;
      `);

      this.isConnected = true;
      console.log(`CoinEdu PostgreSQL connected via DATABASE_URL (${this.redactedLabel}).`);

      const existing = await this.pool.query<{
        state_json: RelationalDatabaseState;
        version?: string | number;
      }>('SELECT state_json, version FROM coinedu_state_store WHERE id = $1', ['primary']);

      if (existing.rows.length > 0 && existing.rows[0].state_json) {
        this.lastKnownVersion = Number(existing.rows[0].version || 1);
        return existing.rows[0].state_json;
      }

      // Non-destructive first-time initialization:
      // Preserve any pre-existing relational user records and never overwrite existing rows.
      const hydratedState = await this.preserveExistingUsersIfPresent(initialFallbackState);
      await this.seedIfAbsentInPostgres(hydratedState);
      this.lastKnownVersion = 1;
      return hydratedState;
    } catch (err: any) {
      const msg = String(err?.message || 'Connection error');
      const lower = msg.toLowerCase();
      let hint = '';
      if (
        lower.includes('no pg_hba.conf') ||
        lower.includes('ssl is required') ||
        lower.includes('no encryption')
      ) {
        hint = ' Hint: Set DATABASE_SSL=true in your environment variables if your host requires TLS.';
      } else if (lower.includes('does not support ssl')) {
        hint = ' Hint: Set DATABASE_SSL=false in your environment variables if your PostgreSQL instance runs without TLS.';
      }

      this.isConnected = false;
      this.pool = null;

      if (isProduction && !allowLocalFallbackInProd) {
        throw new Error(
          `PostgreSQL connection via DATABASE_URL (${this.redactedLabel}) failed in production: ${msg}.${hint}`
        );
      }

      console.error(
        `PostgreSQL connection via DATABASE_URL (${this.redactedLabel}) unavailable; continuing with local fallback store: ${msg}.${hint}`
      );
      return null;
    }
  }

  /**
   * Lightweight multi-worker synchronization check for Phusion Passenger:
   * Checks if another worker has committed a newer state version in PostgreSQL.
   */
  public async fetchLatestIfNewer(): Promise<RelationalDatabaseState | null> {
    if (!this.isEnabled() || !this.pool) return null;
    try {
      const res = await this.pool.query<{ version: string | number }>(
        'SELECT version FROM coinedu_state_store WHERE id = $1',
        ['primary']
      );
      if (res.rows.length === 0) return null;
      const remoteVersion = Number(res.rows[0].version || 0);
      if (remoteVersion > this.lastKnownVersion) {
        const full = await this.pool.query<{
          state_json: RelationalDatabaseState;
          version: string | number;
        }>('SELECT state_json, version FROM coinedu_state_store WHERE id = $1', ['primary']);
        if (full.rows.length > 0 && full.rows[0].state_json) {
          this.lastKnownVersion = Number(full.rows[0].version || remoteVersion);
          return full.rows[0].state_json;
        }
      }
      return null;
    } catch (err: any) {
      console.error('PostgreSQL multi-worker version check failed:', err?.message || 'Read error');
      return null;
    }
  }

  private async preserveExistingUsersIfPresent(
    baseState: RelationalDatabaseState
  ): Promise<RelationalDatabaseState> {
    if (!this.pool) return baseState;
    try {
      const existingUsersRes = await this.pool.query<{
        id: string;
        email: string;
        full_name: string;
        username: string | null;
        google_sub: string | null;
        login_count: number | null;
        profile_completed: boolean | null;
        password_hash: string;
        role_id: string;
        role_name: string | null;
        is_active: boolean;
        bio: string | null;
        created_at: Date | string;
        updated_at: Date | string;
      }>(
        `SELECT u.id, u.email, u.full_name, u.username, u.google_sub, u.login_count,
                u.profile_completed, u.password_hash, u.role_id, r.name AS role_name,
                u.is_active, u.bio, u.created_at, u.updated_at
         FROM users u
         LEFT JOIN user_roles r ON r.id = u.role_id`
      );

      if (existingUsersRes.rows.length === 0) {
        return baseState;
      }

      const cloned = JSON.parse(JSON.stringify(baseState)) as RelationalDatabaseState;
      const existingById = new Set(cloned.users.map((u) => u.id));
      for (const row of existingUsersRes.rows) {
        if (existingById.has(row.id)) continue;
        const normalizedRole =
          row.role_name === 'SUPER_ADMIN' || row.role_name === 'ADMIN' || row.role_name === 'STUDENT'
            ? row.role_name
            : 'STUDENT';
        cloned.users.push({
          id: row.id,
          email: row.email,
          fullName: row.full_name,
          username: row.username ?? null,
          googleSub: row.google_sub ?? null,
          loginCount: typeof row.login_count === 'number' ? row.login_count : 0,
          profileCompleted: row.profile_completed !== false,
          passwordHash: row.password_hash,
          roleId: row.role_id,
          roleName: normalizedRole,
          isActive: row.is_active,
          bio: row.bio || '',
          createdAt: new Date(row.created_at).toISOString(),
          updatedAt: new Date(row.updated_at).toISOString(),
        });
      }

      const permsRes = await this.pool.query<{
        id: string;
        user_id: string;
        can_manage_courses: boolean;
        can_manage_quizzes: boolean;
        can_manage_students: boolean;
        can_manage_admins: boolean;
        can_manage_resources: boolean;
        updated_at: Date | string;
      }>(
        `SELECT id, user_id, can_manage_courses, can_manage_quizzes,
                can_manage_students, can_manage_admins, can_manage_resources, updated_at
         FROM administrator_permissions`
      );

      const permIds = new Set(cloned.administrator_permissions.map((p) => p.id));
      for (const p of permsRes.rows) {
        if (permIds.has(p.id)) continue;
        cloned.administrator_permissions.push({
          id: p.id,
          userId: p.user_id,
          canManageCourses: p.can_manage_courses,
          canManageQuizzes: p.can_manage_quizzes,
          canManageStudents: p.can_manage_students,
          canManageAdmins: p.can_manage_admins,
          canManageResources: p.can_manage_resources,
          updatedAt: new Date(p.updated_at).toISOString(),
        });
      }

      console.log(
        `Preserved ${existingUsersRes.rows.length} existing PostgreSQL user record(s) during initial hydration.`
      );
      return cloned;
    } catch {
      return baseState;
    }
  }

  private async seedIfAbsentInPostgres(state: RelationalDatabaseState): Promise<void> {
    if (!this.pool) return;
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock($1)', [COINED_ADVISORY_LOCK_KEY]);

      await client.query(
        `INSERT INTO coinedu_state_store (id, state_json, version, updated_at)
         VALUES ($1, $2::jsonb, 1, NOW())
         ON CONFLICT (id) DO NOTHING`,
        ['primary', JSON.stringify(state)]
      );

      for (const role of state.user_roles) {
        await client.query(
          `INSERT INTO user_roles (id, name, description)
           VALUES ($1, $2, $3)
           ON CONFLICT DO NOTHING`,
          [role.id, role.name, role.description]
        );
      }

      for (const cat of state.course_categories) {
        await client.query(
          `INSERT INTO course_categories (id, slug, name, description, display_order, topics_json, created_at)
           VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)
           ON CONFLICT DO NOTHING`,
          [cat.id, cat.slug, cat.name, cat.description, cat.displayOrder, JSON.stringify(cat.topics), cat.createdAt]
        );
      }

      for (const course of state.courses) {
        await client.query(
          `INSERT INTO courses (
             id, category_id, slug, title, summary, description, level,
             thumbnail_url, is_published, is_archived, is_free, price_inr, created_at, updated_at
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
           ON CONFLICT DO NOTHING`,
          [
            course.id,
            course.categoryId,
            course.slug,
            course.title,
            course.summary,
            course.description,
            course.level,
            course.thumbnailUrl || '',
            course.isPublished,
            course.isArchived,
            course.isFree,
            course.priceInr,
            course.createdAt,
            course.updatedAt,
          ]
        );
      }

      for (const chap of state.chapters) {
        await client.query(
          `INSERT INTO chapters (id, course_id, title, summary, display_order, created_at)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT DO NOTHING`,
          [chap.id, chap.courseId, chap.title, chap.summary, chap.displayOrder, chap.createdAt]
        );
      }

      for (const cnt of state.learning_content) {
        await client.query(
          `INSERT INTO learning_content (
             id, chapter_id, course_id, title, content_type, body_text,
             media_url, resource_notes, duration_minutes, display_order, created_at
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
           ON CONFLICT DO NOTHING`,
          [
            cnt.id,
            cnt.chapterId,
            cnt.courseId,
            cnt.title,
            cnt.contentType,
            cnt.bodyText,
            cnt.mediaUrl || '',
            cnt.resourceNotes || '',
            cnt.durationMinutes,
            cnt.displayOrder,
            cnt.createdAt,
          ]
        );
      }

      for (const quiz of state.quizzes) {
        await client.query(
          `INSERT INTO quizzes (id, course_id, chapter_id, title, description, passing_percentage, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT DO NOTHING`,
          [quiz.id, quiz.courseId, quiz.chapterId, quiz.title, quiz.description, quiz.passingPercentage, quiz.createdAt]
        );
      }

      for (const qq of state.quiz_questions) {
        await client.query(
          `INSERT INTO quiz_questions (id, quiz_id, question_text, explanation, marks, display_order)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT DO NOTHING`,
          [qq.id, qq.quizId, qq.questionText, qq.explanation, qq.marks, qq.displayOrder]
        );
      }

      for (const qa of state.quiz_answers) {
        await client.query(
          `INSERT INTO quiz_answers (id, question_id, answer_text, is_correct, display_order)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT DO NOTHING`,
          [qa.id, qa.questionId, qa.answerText, qa.isCorrect, qa.displayOrder]
        );
      }

      for (const fc of state.flashcards) {
        await client.query(
          `INSERT INTO flashcards (id, course_id, front_question, back_answer, topic_tag, display_order, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT DO NOTHING`,
          [fc.id, fc.courseId, fc.frontQuestion, fc.backAnswer, fc.topicTag, fc.displayOrder, fc.createdAt]
        );
      }

      for (const res of state.educational_resources || []) {
        await client.query(
          `INSERT INTO educational_resources (
             id, category_id, title, type, summary, content_body, reading_time_minutes, is_published, created_at
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           ON CONFLICT DO NOTHING`,
          [
            res.id,
            res.categoryId,
            res.title,
            res.type,
            res.summary,
            res.contentBody,
            res.readingTimeMinutes,
            res.isPublished,
            res.createdAt,
          ]
        );
      }

      for (const gl of state.glossary_terms || []) {
        await client.query(
          `INSERT INTO glossary_terms (id, term, category, definition, example)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT DO NOTHING`,
          [gl.id, gl.term, gl.category, gl.definition, gl.example || '']
        );
      }

      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Queues a serialized PostgreSQL write and returns a Promise that resolves ONLY
   * after PostgreSQL has committed the transaction (or rejects on failure).
   */
  public persistNow(stateSnapshot: RelationalDatabaseState): Promise<void> {
    if (!this.isEnabled()) return Promise.resolve();
    const cloned = JSON.parse(JSON.stringify(stateSnapshot)) as RelationalDatabaseState;
    const operation = this.writeQueue.then(() => this.syncStateToPostgres(cloned));
    // Keep internal queue healthy even if one operation rejects
    this.writeQueue = operation.catch(() => {});
    return operation;
  }

  public enqueuePersist(stateSnapshot: RelationalDatabaseState): void {
    if (!this.isEnabled()) return;
    this.persistNow(stateSnapshot).catch((err: any) => {
      console.error('PostgreSQL persistence failed:', err?.message || 'Write error');
    });
  }

  public async syncStateToPostgres(state: RelationalDatabaseState): Promise<void> {
    if (!this.pool) return;
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      // Serialize concurrent Phusion Passenger workers writing to PostgreSQL
      await client.query('SELECT pg_advisory_xact_lock($1)', [COINED_ADVISORY_LOCK_KEY]);

      // 1. Atomic JSONB state snapshot with monotonically increasing version
      const storeRes = await client.query<{ version: string | number }>(
        `INSERT INTO coinedu_state_store (id, state_json, version, updated_at)
         VALUES ($1, $2::jsonb, 1, NOW())
         ON CONFLICT (id) DO UPDATE SET
           state_json = EXCLUDED.state_json,
           version = coinedu_state_store.version + 1,
           updated_at = NOW()
         RETURNING version`,
        ['primary', JSON.stringify(state)]
      );

      // 2. Upsert normalized relational tables in parent-to-child FK order
      for (const role of state.user_roles) {
        await client.query(
          `INSERT INTO user_roles (id, name, description)
           VALUES ($1, $2, $3)
           ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description`,
          [role.id, role.name, role.description]
        );
      }

      for (const user of state.users) {
        await client.query(
          `INSERT INTO users (
             id, email, full_name, username, google_sub, login_count, profile_completed,
             password_hash, role_id, is_active, bio, created_at, updated_at
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
           ON CONFLICT (id) DO UPDATE SET
             email = EXCLUDED.email,
             full_name = EXCLUDED.full_name,
             username = EXCLUDED.username,
             google_sub = EXCLUDED.google_sub,
             login_count = EXCLUDED.login_count,
             profile_completed = EXCLUDED.profile_completed,
             password_hash = EXCLUDED.password_hash,
             role_id = EXCLUDED.role_id,
             is_active = EXCLUDED.is_active,
             bio = EXCLUDED.bio,
             updated_at = EXCLUDED.updated_at`,
          [
            user.id,
            user.email,
            user.fullName,
            user.username ?? null,
            user.googleSub ?? null,
            user.loginCount ?? 0,
            user.profileCompleted !== false,
            user.passwordHash,
            user.roleId,
            user.isActive,
            user.bio || '',
            user.createdAt,
            user.updatedAt,
          ]
        );
      }

      for (const perm of state.administrator_permissions) {
        await client.query(
          `INSERT INTO administrator_permissions (
             id, user_id, can_manage_courses, can_manage_quizzes,
             can_manage_students, can_manage_admins, can_manage_resources, updated_at
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (id) DO UPDATE SET
             can_manage_courses = EXCLUDED.can_manage_courses,
             can_manage_quizzes = EXCLUDED.can_manage_quizzes,
             can_manage_students = EXCLUDED.can_manage_students,
             can_manage_admins = EXCLUDED.can_manage_admins,
             can_manage_resources = EXCLUDED.can_manage_resources,
             updated_at = EXCLUDED.updated_at`,
          [
            perm.id,
            perm.userId,
            perm.canManageCourses,
            perm.canManageQuizzes,
            perm.canManageStudents,
            perm.canManageAdmins,
            perm.canManageResources,
            perm.updatedAt,
          ]
        );
      }

      for (const cat of state.course_categories) {
        await client.query(
          `INSERT INTO course_categories (id, slug, name, description, display_order, topics_json, created_at)
           VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)
           ON CONFLICT (id) DO UPDATE SET
             slug = EXCLUDED.slug,
             name = EXCLUDED.name,
             description = EXCLUDED.description,
             display_order = EXCLUDED.display_order,
             topics_json = EXCLUDED.topics_json`,
          [cat.id, cat.slug, cat.name, cat.description, cat.displayOrder, JSON.stringify(cat.topics), cat.createdAt]
        );
      }

      for (const course of state.courses) {
        await client.query(
          `INSERT INTO courses (
             id, category_id, slug, title, summary, description, level,
             thumbnail_url, is_published, is_archived, is_free, price_inr, created_at, updated_at
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
           ON CONFLICT (id) DO UPDATE SET
             category_id = EXCLUDED.category_id,
             slug = EXCLUDED.slug,
             title = EXCLUDED.title,
             summary = EXCLUDED.summary,
             description = EXCLUDED.description,
             level = EXCLUDED.level,
             thumbnail_url = EXCLUDED.thumbnail_url,
             is_published = EXCLUDED.is_published,
             is_archived = EXCLUDED.is_archived,
             is_free = EXCLUDED.is_free,
             price_inr = EXCLUDED.price_inr,
             updated_at = EXCLUDED.updated_at`,
          [
            course.id,
            course.categoryId,
            course.slug,
            course.title,
            course.summary,
            course.description,
            course.level,
            course.thumbnailUrl || '',
            course.isPublished,
            course.isArchived,
            course.isFree,
            course.priceInr,
            course.createdAt,
            course.updatedAt,
          ]
        );
      }

      for (const chap of state.chapters) {
        await client.query(
          `INSERT INTO chapters (id, course_id, title, summary, display_order, created_at)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (id) DO UPDATE SET
             title = EXCLUDED.title,
             summary = EXCLUDED.summary,
             display_order = EXCLUDED.display_order`,
          [chap.id, chap.courseId, chap.title, chap.summary, chap.displayOrder, chap.createdAt]
        );
      }

      for (const cnt of state.learning_content) {
        await client.query(
          `INSERT INTO learning_content (
             id, chapter_id, course_id, title, content_type, body_text,
             media_url, resource_notes, duration_minutes, display_order, created_at
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
           ON CONFLICT (id) DO UPDATE SET
             title = EXCLUDED.title,
             content_type = EXCLUDED.content_type,
             body_text = EXCLUDED.body_text,
             media_url = EXCLUDED.media_url,
             resource_notes = EXCLUDED.resource_notes,
             duration_minutes = EXCLUDED.duration_minutes,
             display_order = EXCLUDED.display_order`,
          [
            cnt.id,
            cnt.chapterId,
            cnt.courseId,
            cnt.title,
            cnt.contentType,
            cnt.bodyText,
            cnt.mediaUrl || '',
            cnt.resourceNotes || '',
            cnt.durationMinutes,
            cnt.displayOrder,
            cnt.createdAt,
          ]
        );
      }

      for (const enr of state.course_enrolments) {
        await client.query(
          `INSERT INTO course_enrolments (id, user_id, course_id, status, enrolled_at, completed_at)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (id) DO UPDATE SET
             status = EXCLUDED.status,
             completed_at = EXCLUDED.completed_at`,
          [enr.id, enr.userId, enr.courseId, enr.status, enr.enrolledAt, enr.completedAt]
        );
      }

      for (const quiz of state.quizzes) {
        await client.query(
          `INSERT INTO quizzes (id, course_id, chapter_id, title, description, passing_percentage, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (id) DO UPDATE SET
             chapter_id = EXCLUDED.chapter_id,
             title = EXCLUDED.title,
             description = EXCLUDED.description,
             passing_percentage = EXCLUDED.passing_percentage`,
          [quiz.id, quiz.courseId, quiz.chapterId, quiz.title, quiz.description, quiz.passingPercentage, quiz.createdAt]
        );
      }

      for (const qq of state.quiz_questions) {
        await client.query(
          `INSERT INTO quiz_questions (id, quiz_id, question_text, explanation, marks, display_order)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (id) DO UPDATE SET
             question_text = EXCLUDED.question_text,
             explanation = EXCLUDED.explanation,
             marks = EXCLUDED.marks,
             display_order = EXCLUDED.display_order`,
          [qq.id, qq.quizId, qq.questionText, qq.explanation, qq.marks, qq.displayOrder]
        );
      }

      for (const qa of state.quiz_answers) {
        await client.query(
          `INSERT INTO quiz_answers (id, question_id, answer_text, is_correct, display_order)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (id) DO UPDATE SET
             answer_text = EXCLUDED.answer_text,
             is_correct = EXCLUDED.is_correct,
             display_order = EXCLUDED.display_order`,
          [qa.id, qa.questionId, qa.answerText, qa.isCorrect, qa.displayOrder]
        );
      }

      for (const att of state.quiz_attempts) {
        await client.query(
          `INSERT INTO quiz_attempts (
             id, quiz_id, user_id, course_id, earned_marks, total_marks,
             score_percentage, answers_json, attempted_at
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9)
           ON CONFLICT (id) DO NOTHING`,
          [
            att.id,
            att.quizId,
            att.userId,
            att.courseId,
            att.earnedMarks,
            att.totalMarks,
            att.scorePercentage,
            JSON.stringify(att.answers),
            att.attemptedAt,
          ]
        );
      }

      for (const fc of state.flashcards) {
        await client.query(
          `INSERT INTO flashcards (id, course_id, front_question, back_answer, topic_tag, display_order, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (id) DO UPDATE SET
             front_question = EXCLUDED.front_question,
             back_answer = EXCLUDED.back_answer,
             topic_tag = EXCLUDED.topic_tag,
             display_order = EXCLUDED.display_order`,
          [fc.id, fc.courseId, fc.frontQuestion, fc.backAnswer, fc.topicTag, fc.displayOrder, fc.createdAt]
        );
      }

      for (const prog of state.student_progress) {
        await client.query(
          `INSERT INTO student_progress (id, user_id, course_id, content_id, completed_at)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (id) DO NOTHING`,
          [prog.id, prog.userId, prog.courseId, prog.contentId, prog.completedAt]
        );
      }

      for (const sav of state.saved_courses) {
        await client.query(
          `INSERT INTO saved_courses (id, user_id, course_id, saved_at)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (id) DO NOTHING`,
          [sav.id, sav.userId, sav.courseId, sav.savedAt]
        );
      }

      for (const savr of state.saved_resources) {
        await client.query(
          `INSERT INTO saved_resources (id, user_id, resource_id, saved_at)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (id) DO NOTHING`,
          [savr.id, savr.userId, savr.resourceId, savr.savedAt]
        );
      }

      for (const log of state.activity_logs.slice(0, 100)) {
        await client.query(
          `INSERT INTO activity_logs (
             id, actor_user_id, actor_email, actor_role, action, entity_type, entity_id, details, created_at
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           ON CONFLICT (id) DO NOTHING`,
          [
            log.id,
            log.actorUserId,
            log.actorEmail,
            log.actorRole,
            log.action,
            log.entityType,
            log.entityId,
            log.details,
            log.createdAt,
          ]
        );
      }

      const allReplyIds: string[] = [];
      for (const post of state.community_posts || []) {
        await client.query(
          `INSERT INTO community_posts (
             id, author_user_id, author_name, author_username, author_role, target_username,
             course_id, course_title, title, body, reports_count, created_at, updated_at
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
           ON CONFLICT (id) DO UPDATE SET
             author_name = EXCLUDED.author_name,
             author_username = EXCLUDED.author_username,
             target_username = EXCLUDED.target_username,
             course_id = EXCLUDED.course_id,
             course_title = EXCLUDED.course_title,
             title = EXCLUDED.title,
             body = EXCLUDED.body,
             reports_count = EXCLUDED.reports_count,
             updated_at = EXCLUDED.updated_at`,
          [
            post.id,
            post.authorUserId,
            post.authorName,
            post.authorUsername ?? null,
            post.authorRole,
            post.targetUsername ?? null,
            post.courseId,
            post.courseTitle,
            post.title,
            post.body,
            post.reportsCount ?? 0,
            post.createdAt,
            post.updatedAt,
          ]
        );

        for (const reply of post.replies || []) {
          allReplyIds.push(reply.id);
          await client.query(
            `INSERT INTO community_replies (
               id, post_id, author_user_id, author_name, author_username, author_role, body, created_at
             )
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             ON CONFLICT (id) DO UPDATE SET
               author_name = EXCLUDED.author_name,
               author_username = EXCLUDED.author_username,
               body = EXCLUDED.body`,
            [
              reply.id,
              reply.postId,
              reply.authorUserId,
              reply.authorName,
              reply.authorUsername ?? null,
              reply.authorRole,
              reply.body,
              reply.createdAt,
            ]
          );
        }
      }

      for (const rep of state.community_reports || []) {
        await client.query(
          `INSERT INTO community_reports (id, post_id, reporter_user_id, reason, created_at)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (id) DO NOTHING`,
          [rep.id, rep.postId, rep.reporterUserId, String(rep.reason || '').slice(0, 300), rep.createdAt]
        );
      }

      for (const fm of state.flashcard_mastery || []) {
        await client.query(
          `INSERT INTO flashcard_mastery (id, user_id, course_id, flashcard_id, status, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (user_id, flashcard_id) DO UPDATE SET
             status = EXCLUDED.status,
             updated_at = EXCLUDED.updated_at`,
          [fm.id, fm.userId, fm.courseId, fm.flashcardId, fm.status, fm.updatedAt]
        );
      }

      for (const res of state.educational_resources || []) {
        await client.query(
          `INSERT INTO educational_resources (
             id, category_id, title, type, summary, content_body, reading_time_minutes, is_published, created_at
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           ON CONFLICT (id) DO UPDATE SET
             category_id = EXCLUDED.category_id,
             title = EXCLUDED.title,
             type = EXCLUDED.type,
             summary = EXCLUDED.summary,
             content_body = EXCLUDED.content_body,
             reading_time_minutes = EXCLUDED.reading_time_minutes,
             is_published = EXCLUDED.is_published`,
          [
            res.id,
            res.categoryId,
            res.title,
            res.type,
            res.summary,
            res.contentBody,
            res.readingTimeMinutes,
            res.isPublished,
            res.createdAt,
          ]
        );
      }

      for (const gl of state.glossary_terms || []) {
        await client.query(
          `INSERT INTO glossary_terms (id, term, category, definition, example)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (id) DO UPDATE SET
             term = EXCLUDED.term,
             category = EXCLUDED.category,
             definition = EXCLUDED.definition,
             example = EXCLUDED.example`,
          [gl.id, gl.term, gl.category, gl.definition, gl.example || '']
        );
      }

      for (const ev of state.learning_events || []) {
        await client.query(
          `INSERT INTO learning_events (
             id, title, description, event_type, scheduled_date, duration_minutes, join_url, is_active
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (id) DO UPDATE SET
             title = EXCLUDED.title,
             description = EXCLUDED.description,
             event_type = EXCLUDED.event_type,
             scheduled_date = EXCLUDED.scheduled_date,
             duration_minutes = EXCLUDED.duration_minutes,
             join_url = EXCLUDED.join_url,
             is_active = EXCLUDED.is_active`,
          [
            ev.id,
            ev.title,
            ev.description,
            ev.eventType,
            ev.scheduledDate,
            ev.durationMinutes,
            ev.joinUrl || '',
            ev.isActive,
          ]
        );
      }

      for (const rt of state.revoked_tokens || []) {
        await client.query(
          `INSERT INTO revoked_tokens (signature, expires_at)
           VALUES ($1, $2)
           ON CONFLICT (signature) DO NOTHING`,
          [rt.signature, rt.expiresAt]
        );
      }

      for (const prt of state.password_reset_tokens || []) {
        await client.query(
          `INSERT INTO password_reset_tokens (
             id, user_id, token_hash, expires_at, used_at, created_by_user_id, created_at
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (id) DO UPDATE SET
             used_at = EXCLUDED.used_at`,
          [
            prt.id,
            prt.userId,
            prt.tokenHash,
            prt.expiresAt,
            prt.usedAt,
            prt.createdByUserId,
            prt.createdAt,
          ]
        );
      }

      for (const prr of state.password_reset_requests || []) {
        await client.query(
          `INSERT INTO password_reset_requests (
             id, user_id, email, full_name, status, requested_at, resolved_at
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (id) DO UPDATE SET
             status = EXCLUDED.status,
             resolved_at = EXCLUDED.resolved_at`,
          [prr.id, prr.userId, prr.email, prr.fullName, prr.status, prr.requestedAt, prr.resolvedAt]
        );
      }

      // 3. Reconcile deletions in normalized tables (strict child-to-parent FK order)
      await pruneDeletedRows(client, 'flashcard_mastery', 'id', (state.flashcard_mastery || []).map((r) => r.id));
      await pruneDeletedRows(client, 'community_reports', 'id', (state.community_reports || []).map((r) => r.id));
      await pruneDeletedRows(client, 'community_replies', 'id', allReplyIds);
      await pruneDeletedRows(client, 'community_posts', 'id', (state.community_posts || []).map((r) => r.id));
      await pruneDeletedRows(client, 'saved_resources', 'id', state.saved_resources.map((r) => r.id));
      await pruneDeletedRows(client, 'saved_courses', 'id', state.saved_courses.map((r) => r.id));
      await pruneDeletedRows(client, 'student_progress', 'id', state.student_progress.map((r) => r.id));
      await pruneDeletedRows(client, 'flashcards', 'id', state.flashcards.map((r) => r.id));
      await pruneDeletedRows(client, 'quiz_attempts', 'id', state.quiz_attempts.map((r) => r.id));
      await pruneDeletedRows(client, 'quiz_answers', 'id', state.quiz_answers.map((r) => r.id));
      await pruneDeletedRows(client, 'quiz_questions', 'id', state.quiz_questions.map((r) => r.id));
      await pruneDeletedRows(client, 'quizzes', 'id', state.quizzes.map((r) => r.id));
      await pruneDeletedRows(client, 'course_enrolments', 'id', state.course_enrolments.map((r) => r.id));
      await pruneDeletedRows(client, 'learning_content', 'id', state.learning_content.map((r) => r.id));
      await pruneDeletedRows(client, 'chapters', 'id', state.chapters.map((r) => r.id));
      await pruneDeletedRows(client, 'courses', 'id', state.courses.map((r) => r.id));
      await pruneDeletedRows(client, 'course_categories', 'id', state.course_categories.map((r) => r.id));
      await pruneDeletedRows(client, 'administrator_permissions', 'id', state.administrator_permissions.map((r) => r.id));
      await pruneDeletedRows(client, 'educational_resources', 'id', (state.educational_resources || []).map((r) => r.id));
      await pruneDeletedRows(client, 'glossary_terms', 'id', (state.glossary_terms || []).map((r) => r.id));
      await pruneDeletedRows(client, 'learning_events', 'id', (state.learning_events || []).map((r) => r.id));
      await pruneDeletedRows(client, 'revoked_tokens', 'signature', (state.revoked_tokens || []).map((r) => r.signature));
      await pruneDeletedRows(client, 'password_reset_tokens', 'id', (state.password_reset_tokens || []).map((r) => r.id));
      await pruneDeletedRows(client, 'password_reset_requests', 'id', (state.password_reset_requests || []).map((r) => r.id));

      await client.query('COMMIT');
      if (storeRes.rows.length > 0 && storeRes.rows[0].version !== undefined) {
        this.lastKnownVersion = Number(storeRes.rows[0].version);
      }
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
}

export const pgAdapter = new PostgresUrlAdapter();
