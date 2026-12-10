import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { spawn, type ChildProcess } from 'node:child_process';

function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (!addr || typeof addr === 'string') {
        reject(new Error('Could not determine free port'));
        return;
      }
      const { port } = addr;
      server.close(() => resolve(port));
    });
  });
}

async function waitForHealth(baseUrl: string, timeoutMs = 15000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${baseUrl}/api/health`);
      if (res.ok) return;
    } catch {
      // Server still booting
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timed out waiting for CoinEdu test server at ${baseUrl}`);
}

async function apiJson(
  baseUrl: string,
  route: string,
  options: { method?: string; token?: string; body?: unknown } = {}
): Promise<{ status: number; headers: Headers; data: any }> {
  const headers: Record<string, string> = {};
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(`${baseUrl}${route}`, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { status: res.status, headers: res.headers, data };
}

describe('CoinEdu Isolated End-to-End API, Security, RBAC, Admin & Recovery Integration Suite', () => {
  let tempDataDir = '';
  let port = 0;
  let baseUrl = '';
  let child: ChildProcess | null = null;
  let serverLogs = '';

  let superAdminToken = '';
  let superAdminId = '';
  let limitedAdminToken = '';
  let limitedAdminId = '';
  let studentToken = '';
  let studentId = '';

  before(async () => {
    tempDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'coinedu-e2e-'));
    port = await getFreePort();
    baseUrl = `http://127.0.0.1:${port}`;

    // Explicitly clear DATABASE_URL and Google secrets so tests never touch production or external services
    const isolatedEnv: NodeJS.ProcessEnv = {
      ...process.env,
      PORT: String(port),
      NODE_ENV: 'development',
      DATABASE_URL: '',
      SESSION_SECRET: 'isolated_test_session_secret_32chars_minimum_ok',
      INITIAL_ADMIN_BOOTSTRAP_SECRET: 'isolated_bootstrap_secret_at_least_32_chars_long',
      INITIAL_ADMIN_EMAIL: '',
      GOOGLE_CLIENT_ID: '',
      GOOGLE_CLIENT_SECRET: '',
      APP_URL: baseUrl,
      COINEDU_TEST_DATA_DIR: tempDataDir,
    };

    child = spawn(process.execPath, ['--import', 'tsx', 'server.ts'], {
      cwd: process.cwd(),
      env: isolatedEnv,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    child.stdout?.on('data', (chunk) => {
      serverLogs += chunk.toString();
    });
    child.stderr?.on('data', (chunk) => {
      serverLogs += chunk.toString();
    });

    try {
      await waitForHealth(baseUrl, 20000);
    } catch (err) {
      throw new Error(`${(err as Error).message}\nServer logs:\n${serverLogs}`);
    }
  });

  after(async () => {
    if (child && !child.killed) {
      child.kill('SIGTERM');
      await new Promise((resolve) => {
        const timer = setTimeout(() => {
          child?.kill('SIGKILL');
          resolve(undefined);
        }, 3000);
        child?.once('exit', () => {
          clearTimeout(timer);
          resolve(undefined);
        });
      });
    }
    if (tempDataDir && fs.existsSync(tempDataDir)) {
      fs.rmSync(tempDataDir, { recursive: true, force: true });
    }
  });

  it('enforces security headers, disables X-Powered-By, returns accurate /api/health, returns JSON 404 for unknown API routes, and hides admin email', async () => {
    const health = await apiJson(baseUrl, '/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.headers.get('x-powered-by'), null);
    assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
    assert.deepEqual(health.data, {
      status: 'ok',
      database: {
        provider: 'local-fallback',
        connected: false,
        configured: false,
      },
    });

    const statusRes = await apiJson(baseUrl, '/api/auth/status');
    assert.equal(statusRes.status, 200);
    assert.ok((statusRes.headers.get('cache-control') || '').includes('no-store'));
    assert.equal(statusRes.data.adminBootstrapped, false);
    assert.equal(statusRes.data.requiresBootstrapSecret, true);
    assert.equal('configuredInitialAdminEmail' in statusRes.data, false);

    const notFound = await apiJson(baseUrl, '/api/this-route-does-not-exist');
    assert.equal(notFound.status, 404);
    assert.equal(notFound.data.error, 'API endpoint not found.');
  });

  it('allows one-time Super Admin bootstrap with 32+ char secret and permanently locks bootstrap afterward', async () => {
    // Reject short secret (<32 chars)
    const shortSecret = await apiJson(baseUrl, '/api/auth/bootstrap-admin', {
      method: 'POST',
      body: {
        fullName: 'Primary Super Admin',
        email: 'superadmin@coinedu.test',
        password: 'SuperStrongPassword!2026',
        bootstrapSecret: 'too_short_secret',
      },
    });
    assert.equal(shortSecret.status, 403);

    // Reject wrong 32+ char secret
    const badSecret = await apiJson(baseUrl, '/api/auth/bootstrap-admin', {
      method: 'POST',
      body: {
        fullName: 'Primary Super Admin',
        email: 'superadmin@coinedu.test',
        password: 'SuperStrongPassword!2026',
        bootstrapSecret: 'wrong_bootstrap_secret_that_is_over_32_characters_long',
      },
    });
    assert.equal(badSecret.status, 403);

    // Succeed with valid one-time 32+ char secret
    const created = await apiJson(baseUrl, '/api/auth/bootstrap-admin', {
      method: 'POST',
      body: {
        fullName: 'Primary Super Admin',
        email: 'superadmin@coinedu.test',
        password: 'SuperStrongPassword!2026',
        bootstrapSecret: 'isolated_bootstrap_secret_at_least_32_chars_long',
      },
    });
    assert.equal(created.status, 201);
    assert.equal(created.data.user.roleName, 'SUPER_ADMIN');
    superAdminToken = created.data.token;
    superAdminId = created.data.user.id;

    // Second attempt must be permanently blocked even with the valid secret
    const secondAttempt = await apiJson(baseUrl, '/api/auth/bootstrap-admin', {
      method: 'POST',
      body: {
        fullName: 'Rogue Admin',
        email: 'rogue@coinedu.test',
        password: 'RoguePassword!2026',
        bootstrapSecret: 'isolated_bootstrap_secret_at_least_32_chars_long',
      },
    });
    assert.equal(secondAttempt.status, 403);
    assert.match(secondAttempt.data.error, /permanently locked/i);
  });

  it('supports student registration, login, and persistent token revocation on logout', async () => {
    const reg = await apiJson(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Aarav Learner',
        email: 'aarav@coinedu.test',
        username: 'aarav_learner',
        password: 'StudentPassword!2026',
      },
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.data.user.username, 'aarav_learner');
    const firstToken = reg.data.token;
    studentId = reg.data.user.id;

    const meBeforeLogout = await apiJson(baseUrl, '/api/auth/me', { token: firstToken });
    assert.equal(meBeforeLogout.status, 200);
    assert.equal(meBeforeLogout.data.user.id, studentId);

    const logoutRes = await apiJson(baseUrl, '/api/auth/logout', {
      method: 'POST',
      token: firstToken,
    });
    assert.equal(logoutRes.status, 200);

    const meAfterLogout = await apiJson(baseUrl, '/api/auth/me', { token: firstToken });
    assert.equal(meAfterLogout.status, 401, 'Logged-out token must be rejected');

    // Fresh login for subsequent tests
    const loginRes = await apiJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: {
        email: 'aarav@coinedu.test',
        password: 'StudentPassword!2026',
      },
    });
    assert.equal(loginRes.status, 200);
    studentToken = loginRes.data.token;
  });

  it('enforces RBAC, protects SUPER_ADMIN from non-SUPER_ADMIN modification, and supports editing admin permissions', async () => {
    // Super Admin creates a limited administrator (courses + admins only, no student access)
    const addAdmin = await apiJson(baseUrl, '/api/admin/administrators', {
      method: 'POST',
      token: superAdminToken,
      body: {
        fullName: 'Limited Manager',
        email: 'manager@coinedu.test',
        password: 'ManagerPassword!2026',
        canManageCourses: true,
        canManageQuizzes: false,
        canManageStudents: false,
        canManageAdmins: true,
        canManageResources: false,
      },
    });
    assert.equal(addAdmin.status, 201);
    limitedAdminId = addAdmin.data.administrator.id;

    const loginAdmin = await apiJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: {
        email: 'manager@coinedu.test',
        password: 'ManagerPassword!2026',
      },
    });
    assert.equal(loginAdmin.status, 200);
    limitedAdminToken = loginAdmin.data.token;

    // Limited admin cannot access students endpoint without canManageStudents
    const forbiddenStudents = await apiJson(baseUrl, '/api/admin/students', {
      token: limitedAdminToken,
    });
    assert.equal(forbiddenStudents.status, 403);

    // Limited admin (even with canManageAdmins=true) CANNOT revoke or alter SUPER_ADMIN
    const attemptRevokeSuper = await apiJson(
      baseUrl,
      `/api/admin/administrators/${superAdminId}`,
      { method: 'DELETE', token: limitedAdminToken }
    );
    assert.equal(attemptRevokeSuper.status, 403);

    const attemptEditSuperPerms = await apiJson(
      baseUrl,
      `/api/admin/administrators/${superAdminId}/permissions`,
      {
        method: 'PUT',
        token: limitedAdminToken,
        body: {
          canManageCourses: false,
          canManageQuizzes: false,
          canManageStudents: false,
          canManageAdmins: false,
          canManageResources: false,
        },
      }
    );
    assert.equal(attemptEditSuperPerms.status, 403);

    // Super Admin CAN update limited admin permissions via PUT /permissions
    const grantStudents = await apiJson(
      baseUrl,
      `/api/admin/administrators/${limitedAdminId}/permissions`,
      {
        method: 'PUT',
        token: superAdminToken,
        body: {
          canManageCourses: true,
          canManageQuizzes: true,
          canManageStudents: true,
          canManageAdmins: false,
          canManageResources: true,
        },
      }
    );
    assert.equal(grantStudents.status, 200);
    assert.equal(grantStudents.data.administrator.permissions.canManageStudents, true);

    // Now limited admin can list students and see @username
    const allowedStudents = await apiJson(baseUrl, '/api/admin/students', {
      token: limitedAdminToken,
    });
    assert.equal(allowedStudents.status, 200);
    assert.ok(allowedStudents.data.students.some((s: any) => s.username === 'aarav_learner'));
  });

  it('supports full Admin CRUD for curriculum, events, resources, glossary, and cascade-deletes courses cleanly', async () => {
    // 1. Category create & update
    const catCreate = await apiJson(baseUrl, '/api/admin/categories', {
      method: 'POST',
      token: superAdminToken,
      body: {
        name: 'Taxation Basics',
        description: 'Understanding taxes and filings',
        topics: ['Direct Tax', 'GST'],
      },
    });
    assert.equal(catCreate.status, 201);
    const categoryId = catCreate.data.category.id;

    const catUpdate = await apiJson(baseUrl, `/api/admin/categories/${categoryId}`, {
      method: 'PUT',
      token: superAdminToken,
      body: { name: 'Taxation Fundamentals', description: 'Updated taxation overview' },
    });
    assert.equal(catUpdate.status, 200);
    assert.equal(catUpdate.data.category.name, 'Taxation Fundamentals');

    // 2. Course -> Chapter -> Lesson -> Quiz -> Question -> Flashcard
    const courseRes = await apiJson(baseUrl, '/api/admin/courses', {
      method: 'POST',
      token: superAdminToken,
      body: {
        categoryId,
        title: 'Income Tax Essentials',
        summary: 'Practical guide to income tax',
        description: 'Complete overview of slabs and deductions',
        level: 'Foundational',
        isPublished: true,
      },
    });
    assert.equal(courseRes.status, 201);
    const courseId = courseRes.data.course.id;

    const chapRes = await apiJson(baseUrl, '/api/admin/chapters', {
      method: 'POST',
      token: superAdminToken,
      body: { courseId, title: 'Chapter 1: Tax Slabs', summary: 'Old vs New regime' },
    });
    assert.equal(chapRes.status, 201);
    const chapterId = chapRes.data.chapter.id;

    const contentRes = await apiJson(baseUrl, '/api/admin/content', {
      method: 'POST',
      token: superAdminToken,
      body: {
        courseId,
        chapterId,
        title: 'Understanding Deductions',
        contentType: 'WRITTEN',
        bodyText: '### Section 80C\n- **PPF**\n- **ELSS**',
        durationMinutes: 10,
      },
    });
    assert.equal(contentRes.status, 201);

    const quizRes = await apiJson(baseUrl, '/api/admin/quizzes', {
      method: 'POST',
      token: superAdminToken,
      body: {
        courseId,
        chapterId,
        title: 'Tax Essentials Quiz',
        description: 'Check your knowledge',
        passingPercentage: 60,
      },
    });
    assert.equal(quizRes.status, 201);
    const quizId = quizRes.data.quiz.id;

    const questionRes = await apiJson(baseUrl, `/api/admin/quizzes/${quizId}/questions`, {
      method: 'POST',
      token: superAdminToken,
      body: {
        questionText: 'Which tax is a direct tax?',
        explanation: 'Income tax is levied directly on individual earnings.',
        marks: 5,
        options: ['Income Tax', 'GST', 'Customs Duty'],
        correctIndex: 0,
      },
    });
    assert.equal(questionRes.status, 201);
    const questionId = questionRes.data.question.id;

    const questionEdit = await apiJson(baseUrl, `/api/admin/questions/${questionId}`, {
      method: 'PUT',
      token: superAdminToken,
      body: {
        questionText: 'Which of the following is classified as a direct tax?',
        options: ['Personal Income Tax', 'GST', 'Sales Tax'],
        correctIndex: 0,
      },
    });
    assert.equal(questionEdit.status, 200);

    const flashRes = await apiJson(baseUrl, '/api/admin/flashcards', {
      method: 'POST',
      token: superAdminToken,
      body: {
        courseId,
        frontQuestion: 'What is a Financial Year in India?',
        backAnswer: 'April 1 to March 31 of the following year.',
        topicTag: 'Tax Calendar',
      },
    });
    assert.equal(flashRes.status, 201);

    // 3. Events, Resources, and Glossary CRUD
    const eventRes = await apiJson(baseUrl, '/api/admin/events', {
      method: 'POST',
      token: superAdminToken,
      body: {
        title: 'Tax Planning Q&A Session',
        description: 'Live walkthrough of tax basics',
        scheduledDate: '2026-12-20T14:00:00.000Z',
        eventType: 'QNA_SESSION',
        durationMinutes: 60,
        isActive: true,
      },
    });
    assert.equal(eventRes.status, 201);
    const eventId = eventRes.data.event.id;

    const eventDel = await apiJson(baseUrl, `/api/admin/events/${eventId}`, {
      method: 'DELETE',
      token: superAdminToken,
    });
    assert.equal(eventDel.status, 200);

    const resourceRes = await apiJson(baseUrl, '/api/admin/resources', {
      method: 'POST',
      token: superAdminToken,
      body: {
        title: 'Budgeting Worksheet Guide',
        summary: 'Step-by-step budgeting guide',
        type: 'ARTICLE',
        contentBody: '### Core Rule\nTrack fixed expenses first.',
        readingTimeMinutes: 6,
      },
    });
    assert.equal(resourceRes.status, 201);
    const resourceId = resourceRes.data.resource.id;
    const resourceDel = await apiJson(baseUrl, `/api/admin/resources/${resourceId}`, {
      method: 'DELETE',
      token: superAdminToken,
    });
    assert.equal(resourceDel.status, 200);

    const glossaryRes = await apiJson(baseUrl, '/api/admin/glossary', {
      method: 'POST',
      token: superAdminToken,
      body: {
        term: 'Assessment Year',
        category: 'Taxation',
        definition: 'The year immediately following the financial year in which income is assessed.',
      },
    });
    assert.equal(glossaryRes.status, 201);
    const glossaryId = glossaryRes.data.term.id;
    const glossaryDel = await apiJson(baseUrl, `/api/admin/glossary/${glossaryId}`, {
      method: 'DELETE',
      token: superAdminToken,
    });
    assert.equal(glossaryDel.status, 200);

    // 4. Cascade delete course and verify zero orphaned chapters/lessons/quizzes/flashcards
    const delCourse = await apiJson(baseUrl, `/api/admin/courses/${courseId}`, {
      method: 'DELETE',
      token: superAdminToken,
    });
    assert.equal(delCourse.status, 200);

    const dash = await apiJson(baseUrl, '/api/admin/dashboard', { token: superAdminToken });
    assert.equal(dash.status, 200);
    assert.equal(dash.data.courses.some((c: any) => c.id === courseId), false);
    assert.equal(
      dash.data.courses.some((c: any) => (c.chapters || []).some((ch: any) => ch.courseId === courseId)),
      false
    );
    assert.equal(
      dash.data.courses.some((c: any) =>
        (c.chapters || []).some((ch: any) => (ch.contents || []).some((lc: any) => lc.courseId === courseId))
      ),
      false
    );
    assert.equal(
      dash.data.courses.some((c: any) => (c.quizzes || []).some((q: any) => q.courseId === courseId)),
      false
    );
    assert.equal(
      dash.data.courses.some((c: any) => (c.flashcards || []).some((f: any) => f.courseId === courseId)),
      false
    );
  });

  it('supports Community Report Moderation Queue (report with >200 char reason, dismiss, and delete post)', async () => {
    const postRes = await apiJson(baseUrl, '/api/community/posts', {
      method: 'POST',
      token: studentToken,
      body: {
        title: 'Question about index fund expense ratios',
        body: 'How much difference does a 0.1% vs 1.0% expense ratio make over 20 years?',
      },
    });
    assert.equal(postRes.status, 201);
    const postId = postRes.data.post.id;

    // Report post with a 250-character reason
    const longReason = 'Detailed moderation reason: '.padEnd(250, 'x');
    const reportRes = await apiJson(baseUrl, `/api/community/posts/${postId}/report`, {
      method: 'POST',
      token: superAdminToken,
      body: { reason: longReason },
    });
    assert.equal(reportRes.status, 201);

    const reportsList = await apiJson(baseUrl, '/api/admin/community/reports', {
      token: superAdminToken,
    });
    assert.equal(reportsList.status, 200);
    assert.equal(reportsList.data.reports.length, 1);
    assert.equal(reportsList.data.reports[0].reason.length, 250);
    const reportId = reportsList.data.reports[0].id;

    // Dismiss report
    const dismissRes = await apiJson(
      baseUrl,
      `/api/admin/community/reports/${reportId}/dismiss`,
      { method: 'POST', token: superAdminToken }
    );
    assert.equal(dismissRes.status, 200);

    const afterDismiss = await apiJson(baseUrl, '/api/admin/community/reports', {
      token: superAdminToken,
    });
    assert.equal(afterDismiss.data.reports.length, 0);

    // Delete post via moderation endpoint
    const deletePost = await apiJson(baseUrl, `/api/admin/community/posts/${postId}`, {
      method: 'DELETE',
      token: superAdminToken,
    });
    assert.equal(deletePost.status, 200);
  });

  it('executes full Secure Account Recovery workflow (non-enumerating request, single-use reset link, password change)', async () => {
    // Non-enumerating response for both unknown and known accounts
    const unknownReq = await apiJson(baseUrl, '/api/auth/forgot-password', {
      method: 'POST',
      body: { identifier: 'nobody@coinedu.test' },
    });
    const knownReq = await apiJson(baseUrl, '/api/auth/forgot-password', {
      method: 'POST',
      body: { identifier: 'aarav@coinedu.test' },
    });
    assert.equal(unknownReq.status, 200);
    assert.equal(knownReq.status, 200);
    assert.equal(unknownReq.data.message, knownReq.data.message);

    // Pending request appears in admin queue
    const pendingRes = await apiJson(baseUrl, '/api/admin/password-reset-requests', {
      token: superAdminToken,
    });
    assert.equal(pendingRes.status, 200);
    assert.ok(pendingRes.data.requests.some((r: any) => r.userId === studentId));

    // Admin generates single-use 30-min reset link
    const linkRes = await apiJson(
      baseUrl,
      `/api/admin/users/${studentId}/password-reset-link`,
      { method: 'POST', token: superAdminToken }
    );
    assert.equal(linkRes.status, 201);
    assert.ok(linkRes.data.resetPath.startsWith('/reset-password?token='));
    const rawToken = new URL(linkRes.data.resetUrl).searchParams.get('token');
    assert.ok(rawToken && rawToken.length >= 64);

    // Verify token endpoint returns valid=true
    const verifyRes = await apiJson(
      baseUrl,
      `/api/auth/reset-password/verify?token=${encodeURIComponent(rawToken)}`
    );
    assert.equal(verifyRes.status, 200);
    assert.equal(verifyRes.data.valid, true);

    // Complete password reset
    const resetRes = await apiJson(baseUrl, '/api/auth/reset-password', {
      method: 'POST',
      body: {
        token: rawToken,
        newPassword: 'BrandNewPassword!2026',
      },
    });
    assert.equal(resetRes.status, 200);

    // Reusing the same single-use token must fail with 400
    const reuseRes = await apiJson(baseUrl, '/api/auth/reset-password', {
      method: 'POST',
      body: {
        token: rawToken,
        newPassword: 'AnotherPassword!2026',
      },
    });
    assert.equal(reuseRes.status, 400);

    // Old password rejected, new password accepted
    const oldLogin = await apiJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'aarav@coinedu.test', password: 'StudentPassword!2026' },
    });
    assert.equal(oldLogin.status, 401);

    const newLogin = await apiJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'aarav@coinedu.test', password: 'BrandNewPassword!2026' },
    });
    assert.equal(newLogin.status, 200);
  });

  it('supports Google OAuth status, 4-layer callback handoff HTML, stateless multi-worker ticket exchange, and cookie auth fallback', async () => {
    const statusRes = await apiJson(baseUrl, '/api/auth/google/status?origin=https%3A%2F%2Fcoinedu.in');
    assert.equal(statusRes.status, 200);
    assert.equal(statusRes.data.configured, false);
    assert.equal(statusRes.data.redirectUri, 'https://coinedu.in/api/auth/google/callback');

    const cbRes = await fetch(`${baseUrl}/api/auth/google/callback?error=access_denied`);
    assert.equal(cbRes.status, 200);
    const cbHtml = await cbRes.text();
    assert.ok(cbHtml.includes('COINEDU_GOOGLE_AUTH_CANCELLED'));
    assert.ok(cbHtml.includes('BroadcastChannel'));
    assert.ok(cbHtml.includes('coinedu_google_auth_result'));

    // Issue a stateless HMAC ticket signed with the test server's SESSION_SECRET (simulating multi-worker callback)
    const { createHmac } = await import('node:crypto');
    const nowSec = Math.floor(Date.now() / 1000);
    const ticketBody = {
      purpose: 'coinedu_google_ticket',
      jti: 'test_multiworker_jti_001',
      userId: studentId,
      isFirstLogin: false,
      needsProfileCompletion: false,
      iat: nowSec,
      exp: nowSec + 180,
    };
    const encoded = Buffer.from(JSON.stringify(ticketBody), 'utf8').toString('base64url');
    const sig = createHmac('sha256', 'isolated_test_session_secret_32chars_minimum_ok')
      .update(encoded)
      .digest('base64url');
    const statelessTicket = `${encoded}.${sig}`;

    const exRes = await apiJson(baseUrl, '/api/auth/google/exchange', {
      method: 'POST',
      body: { ticket: statelessTicket },
    });
    assert.equal(exRes.status, 200);
    assert.equal(exRes.data.user.id, studentId);
    assert.ok(exRes.data.token);

    const setCookieHeader = exRes.headers.get('set-cookie') || '';
    assert.ok(setCookieHeader.includes('coinedu_session='));
    assert.ok(!setCookieHeader.includes('Partitioned'));

    // Single-use enforcement: replaying the same stateless ticket must return 401
    const replayRes = await apiJson(baseUrl, '/api/auth/google/exchange', {
      method: 'POST',
      body: { ticket: statelessTicket },
    });
    assert.equal(replayRes.status, 401);

    // Cookie-only authentication against /api/auth/me must succeed
    const cookiePair = setCookieHeader.split(';')[0];
    const meWithCookie = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Cookie: cookiePair },
    });
    assert.equal(meWithCookie.status, 200);
    const meData = await meWithCookie.json();
    assert.equal(meData.user.id, studentId);
  });
});
