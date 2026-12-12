import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { PostgresUrlAdapter, type PgClientLike, type PgPoolLike } from './pgAdapter.ts';
import type { RelationalDatabaseState } from './database.ts';

function buildMinimalState(): RelationalDatabaseState {
  const now = new Date().toISOString();
  return {
    user_roles: [{ id: 'role_student', name: 'STUDENT', description: 'Student role' }],
    users: [
      {
        id: 'usr_1',
        email: 'student@coinedu.in',
        fullName: 'Test Student',
        username: 'test_student',
        googleSub: 'sub_12345',
        loginCount: 4,
        profileCompleted: true,
        passwordHash: 'salt:hash',
        roleId: 'role_student',
        roleName: 'STUDENT',
        isActive: true,
        bio: 'Learning personal finance',
        createdAt: now,
        updatedAt: now,
      },
    ],
    administrator_permissions: [],
    course_categories: [
      {
        id: 'cat_1',
        slug: 'personal-finance',
        name: 'Personal Finance',
        description: 'Foundational money habits',
        displayOrder: 1,
        topics: ['Budgeting'],
        createdAt: now,
      },
    ],
    courses: [
      {
        id: 'crs_1',
        categoryId: 'cat_1',
        slug: 'budgeting-101',
        title: 'Budgeting 101',
        summary: 'Learn budgeting',
        description: 'Detailed budgeting guide',
        level: 'Foundational',
        thumbnailUrl: '',
        isPublished: true,
        isArchived: false,
        isFree: true,
        priceInr: 0,
        createdAt: now,
        updatedAt: now,
      },
    ],
    chapters: [],
    learning_content: [],
    course_enrolments: [],
    quizzes: [],
    quiz_questions: [],
    quiz_answers: [],
    quiz_attempts: [],
    flashcards: [],
    flashcard_mastery: [],
    student_progress: [],
    saved_courses: [],
    saved_resources: [],
    educational_resources: [],
    glossary_terms: [],
    learning_events: [],
    community_posts: [
      {
        id: 'cpost_1',
        authorUserId: 'usr_1',
        authorName: 'Test Student',
        authorUsername: 'test_student',
        authorRole: 'STUDENT',
        targetUsername: null,
        courseId: 'crs_1',
        courseTitle: 'Budgeting 101',
        title: 'How does SIP compounding work?',
        body: 'Looking for a practical explanation.',
        reportsCount: 1,
        createdAt: now,
        updatedAt: now,
        replies: [],
      },
    ],
    community_reports: [
      {
        id: 'crpt_1',
        postId: 'cpost_1',
        reporterUserId: 'usr_1',
        reason: 'R'.repeat(295), // Verifies reason > 200 chars up to 300 chars works cleanly
        createdAt: now,
      },
    ],
    revoked_tokens: [],
    password_reset_tokens: [],
    password_reset_requests: [],
    activity_logs: [],
    branding: {
      brandName: 'CoinEdu',
      domain: 'coinedu.in',
      positioning: 'Financial Education and Learning Platform',
      primarySupportEmail: 'support@coinedu.in',
      liveClassesConfigured: false,
      cryptoPhaseEnabled: false,
    },
    subjects: [],
    term_categories: [],
    financial_terms: [],
    saved_terms: [],
    term_search_history: [],
    recently_viewed_terms: [],
    assessment_questions: [],
    test_attempts: [],
    term_mastery_records: [],
    achievements: [],
    student_achievements: [],
    specialist_applications: [],
    specialist_contributions: [],
    contact_submissions: [],
    platform_settings: {
      siteName: 'CoinEdu',
      domain: 'coinedu.in',
      supportEmail: 'support@coinedu.in',
      supportPhone: '+91 80 4568 2100',
      masteryPercentageThreshold: 80,
      minSearchFrequencyForMastery: 2,
      allowStudentRegistration: true,
      allowSpecialistApplications: true,
      videoAutoEmbed: true,
      defaultTestQuestionCount: 10,
      qnaMinKeywordMatchPercent: 50,
      updatedAt: now,
    },
  };
}

interface RecordedQuery {
  text: string;
  values?: any[];
}

function createMockPgPool(options: {
  initialStateRow?: { state_json: RelationalDatabaseState; version: number } | null;
  legacyUsersRows?: any[];
}) {
  const queries: RecordedQuery[] = [];
  let storedStateRow = options.initialStateRow ?? null;

  const execute = async <T = any>(text: string, values?: any[]): Promise<{ rows: T[] }> => {
    queries.push({ text: text.trim(), values });
    const normalized = text.replace(/\s+/g, ' ').trim();

    if (normalized === 'SELECT 1') {
      return { rows: [{ '?column?': 1 } as T] };
    }

    if (normalized.startsWith('SELECT state_json, version FROM coinedu_state_store')) {
      if (!storedStateRow) return { rows: [] };
      return { rows: [storedStateRow as unknown as T] };
    }

    if (normalized.startsWith('SELECT version FROM coinedu_state_store')) {
      if (!storedStateRow) return { rows: [] };
      return { rows: [{ version: storedStateRow.version } as unknown as T] };
    }

    if (normalized.includes('FROM users u')) {
      return { rows: (options.legacyUsersRows || []) as T[] };
    }

    if (normalized.includes('FROM administrator_permissions')) {
      return { rows: [] };
    }

    if (normalized.startsWith('INSERT INTO coinedu_state_store') && normalized.includes('RETURNING version')) {
      const nextVersion = (storedStateRow?.version ?? 0) + 1;
      const parsed = typeof values?.[1] === 'string' ? JSON.parse(values[1]) : values?.[1];
      storedStateRow = { state_json: parsed, version: nextVersion };
      return { rows: [{ version: nextVersion } as unknown as T] };
    }

    if (normalized.startsWith('INSERT INTO coinedu_state_store') && normalized.includes('DO NOTHING')) {
      if (!storedStateRow) {
        const parsed = typeof values?.[1] === 'string' ? JSON.parse(values[1]) : values?.[1];
        storedStateRow = { state_json: parsed, version: 1 };
      }
      return { rows: [] };
    }

    return { rows: [] };
  };

  const client: PgClientLike = {
    query: execute,
    release: () => undefined,
  };

  const pool: PgPoolLike = {
    query: execute,
    connect: async () => client,
    end: async () => undefined,
  };

  return {
    pool,
    queries,
    setRemoteState(state: RelationalDatabaseState, version: number) {
      storedStateRow = { state_json: state, version };
    },
  };
}

describe('PostgresUrlAdapter Reliability & Multi-Worker Sync (Mock Pool)', () => {
  it('unconditionally fails fast in NODE_ENV=production when DATABASE_URL is missing and reports accurate healthCheck status', async () => {
    const prevEnv = process.env.NODE_ENV;
    const prevUrl = process.env.DATABASE_URL;

    try {
      process.env.NODE_ENV = 'production';
      delete process.env.DATABASE_URL;

      const adapter = new PostgresUrlAdapter();
      await assert.rejects(
        () => adapter.initialize(buildMinimalState()),
        /DATABASE_URL is .* in production mode/i
      );

      const disconnectedHealth = await adapter.healthCheck();
      assert.deepEqual(disconnectedHealth, {
        provider: 'local-fallback',
        connected: false,
        configured: false,
      });
    } finally {
      if (prevEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = prevEnv;
      if (prevUrl === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = prevUrl;
    }
  });

  it('hydrates complete user columns including username, google_sub, login_count, and profile_completed', async () => {
    const now = new Date().toISOString();
    const mock = createMockPgPool({
      initialStateRow: null,
      legacyUsersRows: [
        {
          id: 'usr_pg_legacy',
          email: 'existing@coinedu.in',
          full_name: 'Existing Learner',
          username: 'existing_learner',
          google_sub: 'google_sub_999',
          login_count: 7,
          profile_completed: true,
          password_hash: 's:h',
          role_id: 'role_student',
          role_name: 'STUDENT',
          is_active: true,
          bio: 'Preserved bio',
          created_at: now,
          updated_at: now,
        },
      ],
    });

    const adapter = new PostgresUrlAdapter();
    const hydrated = await adapter.initialize(buildMinimalState(), mock.pool);
    assert.ok(hydrated);
    const restoredUser = hydrated.users.find((u) => u.id === 'usr_pg_legacy');
    assert.ok(restoredUser, 'Existing PostgreSQL user must be preserved during hydration');
    assert.equal(restoredUser.username, 'existing_learner');
    assert.equal(restoredUser.googleSub, 'google_sub_999');
    assert.equal(restoredUser.loginCount, 7);
    assert.equal(restoredUser.profileCompleted, true);
    await adapter.flushAndClose();
  });

  it('uses advisory locking, increments version, reconciles deletions, and preserves 300-char report reasons on persistNow()', async () => {
    const state = buildMinimalState();
    const mock = createMockPgPool({
      initialStateRow: { state_json: state, version: 1 },
    });

    const adapter = new PostgresUrlAdapter();
    await adapter.initialize(state, mock.pool);
    assert.equal(adapter.getLastKnownVersion(), 1);

    // Delete the course and persist
    state.courses = [];
    await adapter.persistNow(state);

    assert.equal(adapter.getLastKnownVersion(), 2);

    const hasAdvisoryLock = mock.queries.some((q) => q.text.includes('pg_advisory_xact_lock'));
    assert.equal(hasAdvisoryLock, true, 'Write transaction must acquire pg_advisory_xact_lock');

    const hasCourseDeletePrune = mock.queries.some((q) => q.text === 'DELETE FROM courses');
    assert.equal(hasCourseDeletePrune, true, 'Empty courses table must prune deleted rows from SQL');

    const reportInsert = mock.queries.find((q) => q.text.includes('INSERT INTO community_reports'));
    assert.ok(reportInsert, 'community_reports row must be synced');
    assert.equal(
      String(reportInsert.values?.[3]).length,
      295,
      'Report reason up to 300 characters must not be prematurely truncated'
    );

    await adapter.flushAndClose();
  });

  it('detects newer multi-worker versions via fetchLatestIfNewer()', async () => {
    const stateV1 = buildMinimalState();
    const mock = createMockPgPool({
      initialStateRow: { state_json: stateV1, version: 3 },
    });

    const adapter = new PostgresUrlAdapter();
    await adapter.initialize(stateV1, mock.pool);

    // No change when remote version matches local version
    const unchanged = await adapter.fetchLatestIfNewer();
    assert.equal(unchanged, null);

    // Simulate another Passenger worker writing version 4
    const stateV4 = buildMinimalState();
    stateV4.users.push({
      ...stateV4.users[0],
      id: 'usr_worker_2',
      email: 'worker2@coinedu.in',
      username: 'worker2_user',
    });
    mock.setRemoteState(stateV4, 4);

    const refreshed = await adapter.fetchLatestIfNewer();
    assert.ok(refreshed, 'Adapter must reload state when remote version is higher');
    assert.equal(adapter.getLastKnownVersion(), 4);
    assert.ok(refreshed.users.some((u) => u.id === 'usr_worker_2'));

    await adapter.flushAndClose();
  });
});
