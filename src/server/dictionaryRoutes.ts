import express, { type Request, type Response, type NextFunction } from 'express';
import { dbEngine } from './database.ts';
import {
  sanitizeText,
  validateSafeUrl,
  validateDataThumbnailOrUrl,
  verifyPassword,
  hashPassword,
} from './security.ts';
import {
  searchFinancialTerms,
  slugifyTerm,
  calculateStudentStatistics,
  gradeAssessmentSubmission,
  evaluateStudentAchievements,
} from '../utils/coineduLogic.ts';
import { validateUsername } from '../utils/usernameValidation.ts';
import type {
  UserRecord,
  AdministratorPermission,
  FinancialTerm,
  AssessmentQuestion,
  AssessmentFormat,
  QuestionDifficulty,
  AchievementDefinition,
  AchievementMetricKey,
  SpecialistApplication,
  SpecialistContribution,
  ContactSubmission,
} from '../types/models.ts';

export interface AuthenticatedRequest extends Request {
  authUser?: UserRecord;
  authToken?: string;
}

type AdminPermKey = keyof Omit<AdministratorPermission, 'id' | 'userId' | 'updatedAt'>;

interface RouterDeps {
  requireAuth: (req: AuthenticatedRequest, res: Response, next: NextFunction) => void;
  requireAdmin: (permissionKey?: AdminPermKey) => (req: AuthenticatedRequest, res: Response, next: NextFunction) => void;
  tryResolveUser: (req: Request) => UserRecord | null;
}

function hasEffectiveAdminPermission(user: UserRecord, key: AdminPermKey): boolean {
  if (user.roleName === 'SUPER_ADMIN') return true;
  if (user.roleName !== 'ADMIN') return false;
  const perms = dbEngine.getAdminPermissions(user.id);
  if (!perms) return false;
  if (typeof perms[key] === 'boolean') return Boolean(perms[key]);
  // Backward compatibility fallback for pre-existing admin records
  if (key === 'canManageDictionary') return Boolean(perms.canManageCourses || perms.canManageResources);
  if (key === 'canManageSpecialists') return Boolean(perms.canManageStudents || perms.canManageCourses);
  if (key === 'canManageAchievements') return Boolean(perms.canManageQuizzes || perms.canManageCourses);
  if (key === 'canManageSettings') return Boolean(perms.canManageAdmins);
  return false;
}

function syncStudentMasteryAndAchievements(userId: string) {
  const state = dbEngine.getState();
  const stats = calculateStudentStatistics({
    userId,
    terms: state.financial_terms,
    searchHistory: state.term_search_history,
    testAttempts: state.test_attempts,
    savedTerms: state.saved_terms,
    settings: state.platform_settings,
  });

  const now = new Date().toISOString();

  // Persist term mastery records cleanly without duplicates
  for (const item of stats.termBreakdown) {
    let record = state.term_mastery_records.find(
      (r) => r.userId === userId && r.termId === item.termId
    );
    if (!record) {
      record = {
        id: dbEngine.generateId('tm'),
        userId,
        termId: item.termId,
        searchCount: item.searchCount,
        testQuestionsAttempted: item.testQuestionsAttempted,
        testAccuracyPercentage: item.testAccuracyPercentage,
        isMastered: item.isMastered,
        masteredAt: item.isMastered ? now : null,
        updatedAt: now,
      };
      state.term_mastery_records.push(record);
    } else {
      record.searchCount = item.searchCount;
      record.testQuestionsAttempted = item.testQuestionsAttempted;
      record.testAccuracyPercentage = item.testAccuracyPercentage;
      if (item.isMastered && !record.isMastered) {
        record.masteredAt = now;
      } else if (!item.isMastered) {
        record.masteredAt = null;
      }
      record.isMastered = item.isMastered;
      record.updatedAt = now;
    }
  }

  // Persist newly earned achievements based strictly on real activity
  const evaluated = evaluateStudentAchievements({
    achievements: state.achievements,
    stats,
    contributions: state.specialist_contributions,
    userId,
  });

  for (const ev of evaluated) {
    if (ev.isEarned) {
      const exists = state.student_achievements.some(
        (sa) => sa.userId === userId && sa.achievementId === ev.achievement.id
      );
      if (!exists) {
        state.student_achievements.push({
          id: dbEngine.generateId('sach'),
          userId,
          achievementId: ev.achievement.id,
          earnedAt: now,
        });
      }
    }
  }

  return { stats, evaluated };
}

function hydrateTerm(term: FinancialTerm) {
  const state = dbEngine.getState();
  const category = state.term_categories.find((c) => c.id === term.categoryId) || null;
  const subjects = state.subjects.filter((s) => (term.subjectIds || []).includes(s.id));
  const relatedTerms = state.financial_terms
    .filter((t) => t.status === 'PUBLISHED' && (term.relatedTermIds || []).includes(t.id))
    .map((t) => ({
      id: t.id,
      slug: t.slug,
      term: t.term,
      officialDefinition: t.officialDefinition,
    }));

  return {
    ...term,
    categoryName: category?.name || 'General Finance',
    subjects: subjects.map((s) => ({ id: s.id, slug: s.slug, name: s.name })),
    relatedTerms,
  };
}

export function createDictionaryRouter(deps: RouterDeps): express.Router {
  const router = express.Router();
  const { requireAuth, tryResolveUser } = deps;

  const requireGranularAdmin = (permKey?: AdminPermKey) => {
    return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
      const user = req.authUser;
      if (!user || (user.roleName !== 'ADMIN' && user.roleName !== 'SUPER_ADMIN')) {
        res.status(403).json({ error: 'Forbidden: Administrator privileges required.' });
        return;
      }
      if (permKey && !hasEffectiveAdminPermission(user, permKey)) {
        res.status(403).json({ error: `Forbidden: Missing administrator permission (${permKey}).` });
        return;
      }
      next();
    };
  };

  // ==========================================================================
  // 1. PUBLIC DICTIONARY, CONTACT & SPECIALIST APPLICATION ROUTES
  // ==========================================================================

  router.get('/dictionary/overview', (_req: Request, res: Response) => {
    const state = dbEngine.getState();
    const published = state.financial_terms.filter((t) => t.status === 'PUBLISHED');

    const popularTerms = [...published]
      .sort((a, b) => (b.searchCount + b.viewCount) - (a.searchCount + a.viewCount))
      .slice(0, 8)
      .map(hydrateTerm);

    const recentTerms = [...published]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 8)
      .map(hydrateTerm);

    const subjects = [...state.subjects]
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map((s) => ({
        ...s,
        termCount: published.filter((t) => (t.subjectIds || []).includes(s.id)).length,
      }));

    const categories = [...state.term_categories]
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map((c) => ({
        ...c,
        termCount: published.filter((t) => t.categoryId === c.id).length,
      }));

    res.json({
      totalTerms: published.length,
      totalSubjects: subjects.length,
      totalCategories: categories.length,
      popularTerms,
      recentTerms,
      subjects,
      categories,
      settings: {
        siteName: state.platform_settings.siteName,
        domain: state.platform_settings.domain,
        supportEmail: state.platform_settings.supportEmail,
        supportPhone: state.platform_settings.supportPhone,
        allowStudentRegistration: state.platform_settings.allowStudentRegistration,
        allowSpecialistApplications: state.platform_settings.allowSpecialistApplications,
      },
    });
  });

  router.get('/dictionary/search', (req: Request, res: Response) => {
    const state = dbEngine.getState();
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId : 'ALL';
    const subjectId = typeof req.query.subjectId === 'string' ? req.query.subjectId : 'ALL';
    const letter = typeof req.query.letter === 'string' ? req.query.letter : 'ALL';
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'relevance';
    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 100));

    let matches = searchFinancialTerms(state.financial_terms, q, {
      onlyPublished: true,
      categoryId,
      subjectId,
      letter,
    });

    if (!q.trim()) {
      if (sort === 'popular') {
        matches = matches.sort(
          (a, b) => (b.term.searchCount + b.term.viewCount) - (a.term.searchCount + a.term.viewCount)
        );
      } else if (sort === 'recent') {
        matches = matches.sort(
          (a, b) => new Date(b.term.createdAt).getTime() - new Date(a.term.createdAt).getTime()
        );
      }
    }

    const items = matches.slice(0, limit).map((m) => ({
      ...hydrateTerm(m.term),
      matchedViaAlias: m.matchedViaAlias,
      matchedAlias: m.matchedAlias,
    }));

    res.json({
      query: q,
      total: matches.length,
      terms: items,
    });
  });

  router.get('/dictionary/terms/:slugOrId', async (req: Request, res: Response) => {
    const state = dbEngine.getState();
    const key = String(req.params.slugOrId || '').trim().toLowerCase();
    const user = tryResolveUser(req);
    const isAdmin = Boolean(user && (user.roleName === 'ADMIN' || user.roleName === 'SUPER_ADMIN'));

    const term = state.financial_terms.find(
      (t) =>
        (t.slug.toLowerCase() === key || t.id.toLowerCase() === key) &&
        (t.status === 'PUBLISHED' || isAdmin)
    );

    if (!term) {
      res.status(404).json({ error: 'Financial term not found.' });
      return;
    }

    // Track view count & authenticated student recently viewed timestamp (does NOT increment search count!)
    const skipViewTrack = req.query.noTrack === '1';
    if (!skipViewTrack) {
      term.viewCount = (term.viewCount || 0) + 1;
      if (user) {
        const now = new Date().toISOString();
        user.lastActiveAt = now;
        const existingRecent = state.recently_viewed_terms.find(
          (rv) => rv.userId === user.id && rv.termId === term.id
        );
        if (existingRecent) {
          existingRecent.viewedAt = now;
          existingRecent.viewCount += 1;
        } else {
          state.recently_viewed_terms.unshift({
            id: dbEngine.generateId('rv'),
            userId: user.id,
            termId: term.id,
            viewedAt: now,
            viewCount: 1,
          });
        }
      }
      await dbEngine.saveAsync();
    }

    const savedEntry = user
      ? state.saved_terms.find((s) => s.userId === user.id && s.termId === term.id) || null
      : null;

    const questionCount = state.assessment_questions.filter(
      (q) => q.status === 'ACTIVE' && (q.termIds || []).includes(term.id)
    ).length;

    res.json({
      term: hydrateTerm(term),
      isSaved: Boolean(savedEntry),
      savedNote: savedEntry
        ? {
            id: savedEntry.id,
            personalMeaning: savedEntry.personalMeaning,
            folderTag: savedEntry.folderTag,
            savedAt: savedEntry.savedAt,
            updatedAt: savedEntry.updatedAt,
          }
        : null,
      practiceQuestionCount: questionCount,
    });
  });

  router.post('/dictionary/terms/:termId/video-view', async (req: Request, res: Response) => {
    const state = dbEngine.getState();
    const term = state.financial_terms.find((t) => t.id === req.params.termId && t.status === 'PUBLISHED');
    if (!term) {
      res.status(404).json({ error: 'Term not found.' });
      return;
    }
    term.videoViewCount = (term.videoViewCount || 0) + 1;
    await dbEngine.saveAsync();
    res.json({ success: true, videoViewCount: term.videoViewCount });
  });

  router.post('/public/contact', async (req: Request, res: Response) => {
    const name = sanitizeText(req.body?.name, 120);
    const email = sanitizeText(req.body?.email, 200).toLowerCase();
    const subject = sanitizeText(req.body?.subject, 200);
    const message = sanitizeText(req.body?.message, 3000);

    if (!name || name.length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (!subject || subject.length < 3) {
      res.status(400).json({ error: 'Please enter a subject for your inquiry.' });
      return;
    }
    if (!message || message.length < 10) {
      res.status(400).json({ error: 'Please enter a message of at least 10 characters.' });
      return;
    }

    const state = dbEngine.getState();
    const submission: ContactSubmission = {
      id: dbEngine.generateId('cnt'),
      name,
      email,
      subject,
      message,
      status: 'NEW',
      createdAt: new Date().toISOString(),
    };
    state.contact_submissions.unshift(submission);
    dbEngine.logActivity({
      actorUserId: null,
      actorEmail: email,
      actorRole: 'VISITOR',
      action: 'CONTACT_SUBMISSION',
      entityType: 'CONTACT',
      entityId: submission.id,
      details: `Contact message submitted: ${subject}`,
    });
    await dbEngine.saveAsync();

    res.status(201).json({
      success: true,
      id: submission.id,
      message: 'Thank you for contacting CoinEdu. Our team has received your message.',
    });
  });

  router.post('/public/specialist-apply', async (req: Request, res: Response) => {
    const state = dbEngine.getState();
    if (!state.platform_settings.allowSpecialistApplications) {
      res.status(403).json({ error: 'Specialist applications are currently closed.' });
      return;
    }

    const authUser = tryResolveUser(req);
    const fullName = sanitizeText(req.body?.fullName || authUser?.fullName, 140);
    const email = sanitizeText(req.body?.email || authUser?.email, 200).toLowerCase();
    const college = sanitizeText(req.body?.college || authUser?.college, 180);
    const courseOfStudy = sanitizeText(req.body?.courseOfStudy || authUser?.courseOfStudy, 120);
    const qualifications = sanitizeText(req.body?.qualifications, 600);
    const sampleTermTopic = sanitizeText(req.body?.sampleTermTopic, 160);
    const motivation = sanitizeText(req.body?.motivation, 1500);

    if (!fullName || fullName.length < 2) {
      res.status(400).json({ error: 'Please provide your full name.' });
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (!courseOfStudy) {
      res.status(400).json({ error: 'Please specify your finance course or qualification (e.g., B.Com, CA, MBA).' });
      return;
    }
    if (!motivation || motivation.length < 20) {
      res.status(400).json({ error: 'Please explain your motivation and finance background (at least 20 characters).' });
      return;
    }

    const existingPending = state.specialist_applications.find(
      (a) => a.email.toLowerCase() === email && a.status === 'PENDING'
    );
    if (existingPending) {
      res.status(409).json({
        error: 'You already have a pending Specialist application under review.',
      });
      return;
    }

    const linkedUser = authUser || state.users.find((u) => u.email.toLowerCase() === email) || null;
    const application: SpecialistApplication = {
      id: dbEngine.generateId('spapp'),
      userId: linkedUser?.id || null,
      fullName,
      email,
      college,
      courseOfStudy,
      qualifications,
      sampleTermTopic,
      motivation,
      status: 'PENDING',
      reviewNote: '',
      reviewedByUserId: null,
      createdAt: new Date().toISOString(),
      reviewedAt: null,
    };

    state.specialist_applications.unshift(application);
    dbEngine.logActivity({
      actorUserId: linkedUser?.id || null,
      actorEmail: email,
      actorRole: linkedUser?.roleName || 'VISITOR',
      action: 'SPECIALIST_APPLIED',
      entityType: 'SPECIALIST_APPLICATION',
      entityId: application.id,
      details: `Specialist application submitted by ${fullName} (${courseOfStudy})`,
    });
    await dbEngine.saveAsync();

    res.status(201).json({
      success: true,
      application,
      message: 'Your CoinEdu Specialist application has been submitted for administrator review.',
    });
  });

  // ==========================================================================
  // 2. STUDENT PORTAL ROUTES (Authenticated students & admins)
  // ==========================================================================

  // Explicitly records a real financial term search when submitted or selected from suggestions
  router.post('/student/search-track', async (req: Request, res: Response) => {
    const state = dbEngine.getState();
    const user = tryResolveUser(req);
    const rawQuery = sanitizeText(req.body?.query, 180);
    const explicitTermId = sanitizeText(req.body?.termId, 80);

    let matchedTerm: FinancialTerm | undefined;
    let matchedViaAlias = false;

    if (explicitTermId) {
      matchedTerm = state.financial_terms.find(
        (t) => t.id === explicitTermId && t.status === 'PUBLISHED'
      );
      if (matchedTerm && rawQuery) {
        const resMatch = searchFinancialTerms([matchedTerm], rawQuery, { onlyPublished: true });
        matchedViaAlias = Boolean(resMatch[0]?.matchedViaAlias);
      }
    } else if (rawQuery) {
      const matches = searchFinancialTerms(state.financial_terms, rawQuery, {
        onlyPublished: true,
        limit: 1,
      });
      if (matches.length > 0) {
        matchedTerm = matches[0].term;
        matchedViaAlias = matches[0].matchedViaAlias;
      }
    }

    if (!matchedTerm) {
      res.json({ tracked: false, matchedTerm: null });
      return;
    }

    const now = new Date().toISOString();
    matchedTerm.searchCount = (matchedTerm.searchCount || 0) + 1;

    state.term_search_history.unshift({
      id: dbEngine.generateId('srch'),
      userId: user ? user.id : null,
      termId: matchedTerm.id,
      rawQuery: rawQuery || matchedTerm.term,
      matchedViaAlias,
      searchedAt: now,
    });

    if (state.term_search_history.length > 10000) {
      state.term_search_history = state.term_search_history.slice(0, 10000);
    }

    let stats = null;
    if (user) {
      user.lastActiveAt = now;
      const synced = syncStudentMasteryAndAchievements(user.id);
      stats = synced.stats;
    }

    await dbEngine.saveAsync();
    res.json({
      tracked: true,
      matchedTerm: hydrateTerm(matchedTerm),
      matchedViaAlias,
      statistics: stats,
    });
  });

  router.get('/student/dictionary-dashboard', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const state = dbEngine.getState();
    const { stats, evaluated } = syncStudentMasteryAndAchievements(user.id);

    const saved = state.saved_terms
      .filter((s) => s.userId === user.id)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .map((s) => {
        const term = state.financial_terms.find((t) => t.id === s.termId);
        return term ? { ...s, term: hydrateTerm(term) } : null;
      })
      .filter(Boolean);

    const recentlyViewed = state.recently_viewed_terms
      .filter((rv) => rv.userId === user.id)
      .sort((a, b) => new Date(b.viewedAt).getTime() - new Date(a.viewedAt).getTime())
      .slice(0, 20)
      .map((rv) => {
        const term = state.financial_terms.find((t) => t.id === rv.termId && t.status === 'PUBLISHED');
        return term ? { ...rv, term: hydrateTerm(term) } : null;
      })
      .filter(Boolean);

    const popularTerms = state.financial_terms
      .filter((t) => t.status === 'PUBLISHED')
      .sort((a, b) => (b.searchCount + b.viewCount) - (a.searchCount + a.viewCount))
      .slice(0, 12)
      .map(hydrateTerm);

    const recentAttempts = state.test_attempts
      .filter((a) => a.userId === user.id)
      .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())
      .slice(0, 10);

    const myApplication = state.specialist_applications.find(
      (a) => a.userId === user.id || a.email.toLowerCase() === user.email.toLowerCase()
    ) || null;

    const earnedMap = new Map(
      state.student_achievements
        .filter((sa) => sa.userId === user.id)
        .map((sa) => [sa.achievementId, sa.earnedAt])
    );

    const achievements = evaluated.map((ev) => ({
      ...ev,
      earnedAt: earnedMap.get(ev.achievement.id) || null,
    }));

    res.json({
      user: dbEngine.toSafeUser(user),
      statistics: stats,
      savedTerms: saved,
      recentlyViewed,
      popularTerms,
      recentAttempts,
      achievements,
      specialistApplication: myApplication,
      subjects: [...state.subjects].sort((a, b) => a.displayOrder - b.displayOrder),
      categories: [...state.term_categories].sort((a, b) => a.displayOrder - b.displayOrder),
    });
  });

  // MY NOTES: Save a term & private personal meaning (never modifies official definition)
  router.post('/student/notes/save', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const state = dbEngine.getState();
    const termId = sanitizeText(req.body?.termId, 80);
    const personalMeaning = sanitizeText(req.body?.personalMeaning ?? '', 2500);
    const folderTag = sanitizeText(req.body?.folderTag || 'General', 60) || 'General';

    const term = state.financial_terms.find((t) => t.id === termId && t.status === 'PUBLISHED');
    if (!term) {
      res.status(404).json({ error: 'Financial term not found.' });
      return;
    }

    const now = new Date().toISOString();
    let entry = state.saved_terms.find((s) => s.userId === user.id && s.termId === term.id);

    if (entry) {
      if (typeof req.body?.personalMeaning === 'string') {
        entry.personalMeaning = personalMeaning;
      }
      if (typeof req.body?.folderTag === 'string' && folderTag) {
        entry.folderTag = folderTag;
      }
      entry.updatedAt = now;
    } else {
      entry = {
        id: dbEngine.generateId('sterm'),
        userId: user.id,
        termId: term.id,
        personalMeaning,
        folderTag,
        savedAt: now,
        updatedAt: now,
      };
      state.saved_terms.unshift(entry);
      term.saveCount = (term.saveCount || 0) + 1;
    }

    user.lastActiveAt = now;
    const { stats } = syncStudentMasteryAndAchievements(user.id);
    await dbEngine.saveAsync();

    res.status(201).json({
      savedTerm: { ...entry, term: hydrateTerm(term) },
      statistics: stats,
    });
  });

  router.patch('/student/notes/:termId', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const state = dbEngine.getState();
    const entry = state.saved_terms.find(
      (s) => s.userId === user.id && s.termId === req.params.termId
    );
    if (!entry) {
      res.status(404).json({ error: 'Saved term not found in your notebook.' });
      return;
    }

    if (typeof req.body?.personalMeaning === 'string') {
      entry.personalMeaning = sanitizeText(req.body.personalMeaning, 2500);
    }
    if (typeof req.body?.folderTag === 'string') {
      entry.folderTag = sanitizeText(req.body.folderTag, 60) || 'General';
    }
    entry.updatedAt = new Date().toISOString();
    user.lastActiveAt = entry.updatedAt;

    const { stats } = syncStudentMasteryAndAchievements(user.id);
    await dbEngine.saveAsync();

    const term = state.financial_terms.find((t) => t.id === entry.termId);
    res.json({
      savedTerm: term ? { ...entry, term: hydrateTerm(term) } : entry,
      statistics: stats,
    });
  });

  router.delete('/student/notes/:termId', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const state = dbEngine.getState();
    const idx = state.saved_terms.findIndex(
      (s) => s.userId === user.id && s.termId === req.params.termId
    );
    if (idx === -1) {
      res.status(404).json({ error: 'Saved term not found in your notebook.' });
      return;
    }

    const removed = state.saved_terms[idx];
    state.saved_terms.splice(idx, 1);
    const term = state.financial_terms.find((t) => t.id === removed.termId);
    if (term && term.saveCount > 0) {
      term.saveCount -= 1;
    }

    const { stats } = syncStudentMasteryAndAchievements(user.id);
    await dbEngine.saveAsync();
    res.json({ success: true, statistics: stats });
  });

  // MY TESTS: Fetch filtered multi-format assessment questions (stripping correct flags before submission!)
  router.get('/student/tests/questions', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const format = typeof req.query.format === 'string' ? req.query.format : 'MCQ';
    const subjectId = typeof req.query.subjectId === 'string' ? req.query.subjectId : 'ALL';
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId : 'ALL';
    const difficulty = typeof req.query.difficulty === 'string' ? req.query.difficulty : 'ALL';
    const termIdsRaw = typeof req.query.termIds === 'string' ? req.query.termIds : '';
    const selectedTermIds = termIdsRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const matching = state.assessment_questions.filter((q) => {
      if (q.status !== 'ACTIVE') return false;
      if (format !== 'ALL' && q.format !== format) return false;
      if (subjectId !== 'ALL' && q.subjectId !== subjectId) return false;
      if (categoryId !== 'ALL' && q.categoryId !== categoryId) return false;
      if (difficulty !== 'ALL' && q.difficulty !== difficulty) return false;
      if (
        selectedTermIds.length > 0 &&
        !(q.termIds || []).some((tid) => selectedTermIds.includes(tid))
      ) {
        return false;
      }
      return true;
    });

    const sanitizedQuestions = matching.map((q) => ({
      id: q.id,
      format: q.format,
      prompt: q.prompt,
      scenarioText: q.scenarioText || '',
      allowMultiple: Boolean(q.allowMultiple),
      options: (q.options || []).map((o) => ({ id: o.id, text: o.text })),
      caseSubQuestions: (q.caseSubQuestions || []).map((sub) => ({
        id: sub.id,
        prompt: sub.prompt,
        type: sub.type,
        options: (sub.options || []).map((o) => ({ id: o.id, text: o.text })),
      })),
      difficulty: q.difficulty,
      subjectId: q.subjectId,
      categoryId: q.categoryId,
      termIds: q.termIds,
      linkedTerms: state.financial_terms
        .filter((t) => (q.termIds || []).includes(t.id))
        .map((t) => ({ id: t.id, slug: t.slug, term: t.term })),
    }));

    res.json({
      total: sanitizedQuestions.length,
      questions: sanitizedQuestions,
    });
  });

  // MY TESTS: Submit answers, grade on server, record attempt, recalculate mastery & achievements
  router.post('/student/tests/submit', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const state = dbEngine.getState();

    const format = (sanitizeText(req.body?.format, 30) || 'MCQ') as AssessmentFormat;
    const questionIds: string[] = Array.isArray(req.body?.questionIds)
      ? req.body.questionIds.map((id: unknown) => String(id))
      : [];
    const answers =
      req.body?.answers && typeof req.body.answers === 'object' ? req.body.answers : {};
    const subjectId = req.body?.subjectId && req.body.subjectId !== 'ALL' ? String(req.body.subjectId) : null;
    const categoryId = req.body?.categoryId && req.body.categoryId !== 'ALL' ? String(req.body.categoryId) : null;
    const difficulty = (req.body?.difficulty || 'ALL') as QuestionDifficulty | 'ALL';

    const questions: AssessmentQuestion[] = questionIds
      .map((qid: string) => state.assessment_questions.find((q) => q.id === qid && q.status === 'ACTIVE'))
      .filter((q): q is AssessmentQuestion => Boolean(q));

    if (questions.length === 0) {
      res.status(400).json({ error: 'No valid assessment questions were submitted.' });
      return;
    }

    const graded = gradeAssessmentSubmission({
      questions,
      answers,
      qnaMinKeywordMatchPercent: state.platform_settings.qnaMinKeywordMatchPercent,
    });

    const uniqueTermIds: string[] = Array.from(
      new Set<string>(questions.flatMap((q) => q.termIds || []))
    );

    const now = new Date().toISOString();
    const attempt = {
      id: dbEngine.generateId('tatt'),
      userId: user.id,
      format,
      subjectId,
      categoryId,
      difficulty,
      termIds: uniqueTermIds,
      totalQuestions: graded.totalQuestions,
      correctCount: graded.correctCount,
      scorePercentage: graded.scorePercentage,
      responses: graded.responses,
      completedAt: now,
    };

    state.test_attempts.unshift(attempt);
    user.lastActiveAt = now;

    const { stats, evaluated } = syncStudentMasteryAndAchievements(user.id);

    dbEngine.logActivity({
      actorUserId: user.id,
      actorEmail: user.email,
      actorRole: user.roleName,
      action: 'TEST_COMPLETED',
      entityType: 'TEST_ATTEMPT',
      entityId: attempt.id,
      details: `Completed ${format} test (${graded.scorePercentage}% — ${graded.correctCount}/${graded.totalQuestions})`,
    });

    await dbEngine.saveAsync();

    res.status(201).json({
      attempt,
      statistics: stats,
      achievements: evaluated,
    });
  });

  router.get('/student/tests/history', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const state = dbEngine.getState();
    const attempts = state.test_attempts
      .filter((a) => a.userId === user.id)
      .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());

    const { stats } = syncStudentMasteryAndAchievements(user.id);
    res.json({
      attempts,
      termPerformance: stats.termBreakdown.filter((tb) => tb.testQuestionsAttempted > 0),
    });
  });

  // MY PROFILE: Update academic profile, picture URL, personal details
  router.put('/student/academic-profile', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const fullName = sanitizeText(req.body?.fullName ?? user.fullName, 120);
    const bio = sanitizeText(req.body?.bio ?? user.bio, 500);
    const phone = sanitizeText(req.body?.phone ?? user.phone ?? '', 30);
    const college = sanitizeText(req.body?.college ?? user.college ?? '', 180);
    const courseOfStudy = sanitizeText(req.body?.courseOfStudy ?? user.courseOfStudy ?? '', 120);
    const yearOfStudy = sanitizeText(req.body?.yearOfStudy ?? user.yearOfStudy ?? '', 60);
    const profilePictureUrl = typeof req.body?.profilePictureUrl === 'string'
      ? req.body.profilePictureUrl.trim()
      : user.profilePictureUrl || '';

    if (!fullName || fullName.length < 2) {
      res.status(400).json({ error: 'Full name must be at least 2 characters.' });
      return;
    }

    let safeProfilePictureUrl = '';
    if (profilePictureUrl) {
      try {
        safeProfilePictureUrl = validateDataThumbnailOrUrl(profilePictureUrl);
      } catch (err: any) {
        res.status(400).json({ error: err?.message || 'Uploaded image exceeds maximum allowed size.' });
        return;
      }
      if (!safeProfilePictureUrl) {
        res.status(400).json({ error: 'Profile picture must be a valid https:// URL or safe image.' });
        return;
      }
    }

    if (typeof req.body?.username === 'string' && req.body.username.trim()) {
      const check = validateUsername(req.body.username);
      if (!check.valid) {
        res.status(400).json({ error: check.error });
        return;
      }
      if (!dbEngine.isUsernameAvailable(check.normalized, user.id)) {
        res.status(409).json({ error: 'This username is already taken.' });
        return;
      }
      user.username = check.normalized;
    }

    user.fullName = fullName;
    user.bio = bio;
    user.phone = phone;
    user.college = college;
    user.courseOfStudy = courseOfStudy;
    user.yearOfStudy = yearOfStudy;
    user.profilePictureUrl = safeProfilePictureUrl;
    user.profileCompleted = true;
    user.updatedAt = new Date().toISOString();
    user.lastActiveAt = user.updatedAt;

    await dbEngine.saveAsync();
    res.json({ user: dbEngine.toSafeUser(user) });
  });

  router.put('/student/change-password', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (newPassword.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters long.' });
      return;
    }

    if (!user.googleSub && !verifyPassword(currentPassword, user.passwordHash)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    if (user.googleSub && currentPassword && !verifyPassword(currentPassword, user.passwordHash)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    user.passwordHash = hashPassword(newPassword);
    user.updatedAt = new Date().toISOString();
    dbEngine.logActivity({
      actorUserId: user.id,
      actorEmail: user.email,
      actorRole: user.roleName,
      action: 'PASSWORD_CHANGED',
      entityType: 'USER',
      entityId: user.id,
      details: `Updated account password for ${user.email}`,
    });
    await dbEngine.saveAsync();
    res.json({ success: true, message: 'Password updated successfully.' });
  });

  // ==========================================================================
  // 3. SPECIALIST WORKSPACE ROUTES (Approved Specialists & Admins)
  // ==========================================================================

  router.get('/specialist/dashboard', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const state = dbEngine.getState();
    const isAdmin = user.roleName === 'ADMIN' || user.roleName === 'SUPER_ADMIN';

    if (!user.isSpecialist && !isAdmin) {
      const appRecord = state.specialist_applications.find(
        (a) => a.userId === user.id || a.email.toLowerCase() === user.email.toLowerCase()
      ) || null;
      res.status(403).json({
        error: 'Specialist approval is required to access the Specialist workspace.',
        application: appRecord,
      });
      return;
    }

    const contributions = state.specialist_contributions
      .filter((c) => c.specialistUserId === user.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const publishedTerms = state.financial_terms
      .filter((t) => t.createdByUserId === user.id && t.status === 'PUBLISHED')
      .map(hydrateTerm);

    res.json({
      profile: {
        fullName: user.fullName,
        email: user.email,
        college: user.college || '',
        courseOfStudy: user.courseOfStudy || '',
        specialistBio: user.specialistBio || user.bio || '',
        specialistApprovedAt: user.specialistApprovedAt || null,
      },
      summary: {
        totalSubmissions: contributions.length,
        approvedCount: contributions.filter((c) => c.status === 'APPROVED').length,
        pendingCount: contributions.filter((c) => c.status === 'PENDING').length,
        rejectedCount: contributions.filter((c) => c.status === 'REJECTED').length,
        publishedTermCount: publishedTerms.length,
      },
      contributions,
      publishedTerms,
      subjects: [...state.subjects].sort((a, b) => a.displayOrder - b.displayOrder),
      categories: [...state.term_categories].sort((a, b) => a.displayOrder - b.displayOrder),
    });
  });

  router.post('/specialist/contributions', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const state = dbEngine.getState();
    const isAdmin = user.roleName === 'ADMIN' || user.roleName === 'SUPER_ADMIN';

    if (!user.isSpecialist && !isAdmin) {
      res.status(403).json({ error: 'Only approved CoinEdu Specialists can submit financial terms.' });
      return;
    }

    const termName = sanitizeText(req.body?.termName, 160);
    const officialDefinition = sanitizeText(req.body?.officialDefinition, 1000);
    const detailedExplanation = sanitizeText(req.body?.detailedExplanation, 5000);
    const videoUrl = sanitizeText(req.body?.videoUrl || '', 400);
    const categoryId = sanitizeText(req.body?.categoryId, 80);
    const subjectIds = Array.isArray(req.body?.subjectIds)
      ? req.body.subjectIds.map((s: unknown) => sanitizeText(s, 80)).filter(Boolean)
      : [];
    const aliases = Array.isArray(req.body?.aliases)
      ? req.body.aliases.map((a: unknown) => sanitizeText(a, 100)).filter(Boolean)
      : typeof req.body?.aliases === 'string'
        ? req.body.aliases.split(',').map((s: string) => sanitizeText(s, 100)).filter(Boolean)
        : [];
    const practicalExamples = Array.isArray(req.body?.practicalExamples)
      ? req.body.practicalExamples.map((e: unknown) => sanitizeText(e, 600)).filter(Boolean)
      : typeof req.body?.practicalExamples === 'string'
        ? req.body.practicalExamples.split('\n').map((s: string) => sanitizeText(s, 600)).filter(Boolean)
        : [];

    if (!termName || termName.length < 2) {
      res.status(400).json({ error: 'Please provide a financial term name.' });
      return;
    }
    if (!officialDefinition || officialDefinition.length < 15) {
      res.status(400).json({ error: 'Please provide a clear official definition (at least 15 characters).' });
      return;
    }
    if (!detailedExplanation || detailedExplanation.length < 30) {
      res.status(400).json({ error: 'Please provide a detailed explanation (at least 30 characters).' });
      return;
    }
    if (videoUrl && !validateSafeUrl(videoUrl)) {
      res.status(400).json({ error: 'Suggested video link must be a valid http(s) URL.' });
      return;
    }

    const duplicate = state.financial_terms.find(
      (t) => t.term.toLowerCase() === termName.toLowerCase()
    );
    if (duplicate) {
      res.status(409).json({
        error: `A financial term named "${duplicate.term}" already exists in the CoinEdu Dictionary.`,
      });
      return;
    }

    const contribution: SpecialistContribution = {
      id: dbEngine.generateId('spcon'),
      specialistUserId: user.id,
      specialistName: user.fullName || user.email,
      termName,
      aliases,
      officialDefinition,
      detailedExplanation,
      practicalExamples,
      videoUrl,
      categoryId: categoryId || state.term_categories[0]?.id || '',
      subjectIds: subjectIds.length > 0 ? subjectIds : [state.subjects[0]?.id].filter(Boolean),
      status: 'PENDING',
      publishedTermId: null,
      reviewNote: '',
      reviewedByUserId: null,
      createdAt: new Date().toISOString(),
      reviewedAt: null,
    };

    state.specialist_contributions.unshift(contribution);
    dbEngine.logActivity({
      actorUserId: user.id,
      actorEmail: user.email,
      actorRole: user.roleName,
      action: 'SPECIALIST_TERM_SUBMITTED',
      entityType: 'SPECIALIST_CONTRIBUTION',
      entityId: contribution.id,
      details: `Submitted new financial term "${termName}" for administrator approval`,
    });
    await dbEngine.saveAsync();

    res.status(201).json({
      contribution,
      message: 'Your financial term submission has been sent to administrators for review.',
    });
  });

  router.put('/specialist/profile', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    if (!user.isSpecialist && user.roleName !== 'ADMIN' && user.roleName !== 'SUPER_ADMIN') {
      res.status(403).json({ error: 'Specialist status required.' });
      return;
    }
    user.specialistBio = sanitizeText(req.body?.specialistBio ?? '', 800);
    user.updatedAt = new Date().toISOString();
    await dbEngine.saveAsync();
    res.json({ user: dbEngine.toSafeUser(user) });
  });

  // ==========================================================================
  // 4. ADMIN PORTAL ROUTES (Strict RBAC protected)
  // ==========================================================================

  router.get('/admin/coinedu-overview', requireAuth, requireGranularAdmin(), (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const daysParam = req.query.days ? Number(req.query.days) : 0;
    const cutoffMs = daysParam > 0 ? Date.now() - daysParam * 24 * 60 * 60 * 1000 : 0;
    const isWithinWindow = (iso?: string) => {
      if (!cutoffMs) return true;
      if (!iso) return false;
      return new Date(iso).getTime() >= cutoffMs;
    };

    const students = state.users.filter((u) => u.roleName === 'STUDENT');
    const specialists = state.users.filter((u) => Boolean(u.isSpecialist));
    const publishedTerms = state.financial_terms.filter((t) => t.status === 'PUBLISHED');
    const pendingContributions = state.specialist_contributions.filter((c) => c.status === 'PENDING');
    const pendingApplications = state.specialist_applications.filter((a) => a.status === 'PENDING');

    const nowMs = Date.now();
    const dayAgo = nowMs - 24 * 60 * 60 * 1000;
    const monthAgo = nowMs - 30 * 24 * 60 * 60 * 1000;

    const dailyActiveStudents = students.filter(
      (s) => new Date(s.lastActiveAt || s.updatedAt).getTime() >= dayAgo
    ).length;
    const monthlyActiveStudents = students.filter(
      (s) => new Date(s.lastActiveAt || s.updatedAt).getTime() >= monthAgo
    ).length;

    const filteredAttempts = state.test_attempts.filter((a) => isWithinWindow(a.completedAt));
    const filteredSearches = state.term_search_history.filter((s) => isWithinWindow(s.searchedAt));

    // Most searched terms
    const searchCountsByTerm = new Map<string, number>();
    for (const s of filteredSearches) {
      searchCountsByTerm.set(s.termId, (searchCountsByTerm.get(s.termId) || 0) + 1);
    }
    const mostSearchedTerms = state.financial_terms
      .filter((t) => t.status === 'PUBLISHED')
      .map((t) => ({
        id: t.id,
        term: t.term,
        slug: t.slug,
        searches: daysParam > 0 ? (searchCountsByTerm.get(t.id) || 0) : t.searchCount,
        views: t.viewCount,
        saves: t.saveCount,
      }))
      .sort((a, b) => b.searches - a.searches)
      .slice(0, 8);

    // Most popular categories
    const mostPopularCategories = state.term_categories.map((cat) => {
      const catTerms = publishedTerms.filter((t) => t.categoryId === cat.id);
      const activity = catTerms.reduce((acc, t) => acc + t.searchCount + t.viewCount, 0);
      return {
        id: cat.id,
        name: cat.name,
        termCount: catTerms.length,
        activity,
      };
    }).sort((a, b) => b.activity - a.activity);

    // Most viewed videos
    const mostViewedVideos = publishedTerms
      .filter((t) => Boolean(t.videoUrl) || t.videoViewCount > 0)
      .map((t) => ({
        id: t.id,
        term: t.term,
        videoUrl: t.videoUrl,
        videoViews: t.videoViewCount || 0,
      }))
      .sort((a, b) => b.videoViews - a.videoViews)
      .slice(0, 6);

    // Test participation & success rates by format
    const formats: AssessmentFormat[] = ['MCQ', 'QNA', 'TRUE_FALSE', 'FILL_BLANK', 'CASE_STUDY'];
    const testAnalyticsByFormat = formats.map((fmt) => {
      const list = filteredAttempts.filter((a) => a.format === fmt);
      const avg = list.length > 0
        ? Math.round((list.reduce((s, a) => s + a.scorePercentage, 0) / list.length) * 10) / 10
        : 0;
      return {
        format: fmt,
        attempts: list.length,
        averageScore: avg,
      };
    });

    // Specialist leaderboard
    const specialistPerformance = specialists.map((sp) => {
      const cons = state.specialist_contributions.filter((c) => c.specialistUserId === sp.id);
      return {
        userId: sp.id,
        fullName: sp.fullName,
        email: sp.email,
        college: sp.college || '',
        courseOfStudy: sp.courseOfStudy || '',
        approvedAt: sp.specialistApprovedAt || null,
        totalSubmissions: cons.length,
        approvedCount: cons.filter((c) => c.status === 'APPROVED').length,
        pendingCount: cons.filter((c) => c.status === 'PENDING').length,
        rejectedCount: cons.filter((c) => c.status === 'REJECTED').length,
      };
    });

    // Hydrated student stats
    const studentSummaries = students.map((st) => {
      const stats = calculateStudentStatistics({
        userId: st.id,
        terms: state.financial_terms,
        searchHistory: state.term_search_history,
        testAttempts: state.test_attempts,
        savedTerms: state.saved_terms,
        settings: state.platform_settings,
      });
      return {
        ...dbEngine.toSafeUser(st),
        stats: {
          knownTerms: stats.knownTerms,
          searchedTerms: stats.searchedTerms,
          termsMastered: stats.termsMastered,
          totalTestsCompleted: stats.totalTestsCompleted,
          averageTestScore: stats.averageTestScore,
          savedTermsCount: stats.savedTermsCount,
        },
        recentSearches: state.term_search_history
          .filter((e) => e.userId === st.id)
          .slice(0, 8)
          .map((e) => ({
            id: e.id,
            rawQuery: e.rawQuery,
            termName: state.financial_terms.find((t) => t.id === e.termId)?.term || e.rawQuery,
            searchedAt: e.searchedAt,
          })),
      };
    });

    res.json({
      kpis: {
        totalRegisteredStudents: students.length,
        dailyActiveStudents,
        monthlyActiveStudents,
        totalDictionaryTerms: publishedTerms.length,
        totalAllTerms: state.financial_terms.length,
        testsCompleted: state.test_attempts.length,
        totalQuestions: state.assessment_questions.length,
        totalSpecialists: specialists.length,
        pendingTermSubmissions: pendingContributions.length,
        pendingSpecialistApplications: pendingApplications.length,
        newContactSubmissions: state.contact_submissions.filter((c) => c.status === 'NEW').length,
      },
      analytics: {
        mostSearchedTerms,
        mostPopularCategories,
        mostViewedVideos,
        testAnalyticsByFormat,
        specialistPerformance,
        totalSearchesInWindow: filteredSearches.length,
        totalAttemptsInWindow: filteredAttempts.length,
        avgTestScoreInWindow:
          filteredAttempts.length > 0
            ? Math.round(
                (filteredAttempts.reduce((s, a) => s + a.scorePercentage, 0) / filteredAttempts.length) * 10
              ) / 10
            : 0,
      },
      terms: state.financial_terms.map(hydrateTerm),
      subjects: [...state.subjects].sort((a, b) => a.displayOrder - b.displayOrder),
      categories: [...state.term_categories].sort((a, b) => a.displayOrder - b.displayOrder),
      questions: state.assessment_questions,
      students: studentSummaries,
      specialists: specialistPerformance,
      specialistApplications: state.specialist_applications,
      specialistContributions: state.specialist_contributions,
      achievements: state.achievements,
      admins: state.users
        .filter((u) => u.roleName === 'ADMIN' || u.roleName === 'SUPER_ADMIN')
        .map((u) => dbEngine.toSafeUser(u)),
      activityLogs: state.activity_logs.slice(0, 100),
      contactSubmissions: state.contact_submissions,
      settings: state.platform_settings,
    });
  });

  // ---- DICTIONARY MANAGEMENT CRUD ----
  router.post('/admin/dictionary/terms', requireAuth, requireGranularAdmin('canManageDictionary'), async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const actor = req.authUser!;
    const term = sanitizeText(req.body?.term, 180);
    const officialDefinition = sanitizeText(req.body?.officialDefinition, 1200);
    const detailedExplanation = sanitizeText(req.body?.detailedExplanation, 6000);
    const videoUrl = sanitizeText(req.body?.videoUrl || '', 500);
    const categoryId = sanitizeText(req.body?.categoryId, 80);
    const status = (req.body?.status || 'PUBLISHED') as FinancialTerm['status'];
    const subjectIds = Array.isArray(req.body?.subjectIds)
      ? req.body.subjectIds.map((s: unknown) => sanitizeText(s, 80)).filter(Boolean)
      : [];
    const relatedTermIds = Array.isArray(req.body?.relatedTermIds)
      ? req.body.relatedTermIds.map((s: unknown) => sanitizeText(s, 80)).filter(Boolean)
      : [];
    const aliases = Array.isArray(req.body?.aliases)
      ? req.body.aliases.map((a: unknown) => sanitizeText(a, 100)).filter(Boolean)
      : typeof req.body?.aliases === 'string'
        ? req.body.aliases.split(',').map((s: string) => sanitizeText(s, 100)).filter(Boolean)
        : [];
    const practicalExamples = Array.isArray(req.body?.practicalExamples)
      ? req.body.practicalExamples.map((e: unknown) => sanitizeText(e, 800)).filter(Boolean)
      : typeof req.body?.practicalExamples === 'string'
        ? req.body.practicalExamples.split('\n').map((s: string) => sanitizeText(s, 800)).filter(Boolean)
        : [];

    if (!term || !officialDefinition) {
      res.status(400).json({ error: 'Term Name and Official Definition are required.' });
      return;
    }
    if (videoUrl && !validateSafeUrl(videoUrl)) {
      res.status(400).json({ error: 'Video URL must be a valid http(s) URL.' });
      return;
    }

    const slug = slugifyTerm(term);
    if (
      state.financial_terms.some(
        (t) => t.term.toLowerCase() === term.toLowerCase() || t.slug === slug
      )
    ) {
      res.status(409).json({ error: 'A financial term with this name or slug already exists.' });
      return;
    }

    const now = new Date().toISOString();
    const created: FinancialTerm = {
      id: dbEngine.generateId('term'),
      slug,
      term,
      aliases,
      officialDefinition,
      detailedExplanation: detailedExplanation || officialDefinition,
      videoUrl,
      practicalExamples,
      categoryId: categoryId || state.term_categories[0]?.id || '',
      subjectIds,
      relatedTermIds,
      status: ['PUBLISHED', 'DRAFT', 'PENDING', 'REJECTED'].includes(status) ? status : 'PUBLISHED',
      viewCount: 0,
      searchCount: 0,
      saveCount: 0,
      videoViewCount: 0,
      createdByUserId: actor.id,
      createdByName: actor.fullName || actor.email,
      createdAt: now,
      updatedAt: now,
    };

    state.financial_terms.unshift(created);
    dbEngine.logActivity({
      actorUserId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.roleName,
      action: 'TERM_CREATED',
      entityType: 'FINANCIAL_TERM',
      entityId: created.id,
      details: `Added financial term "${created.term}" (${created.status})`,
    });
    await dbEngine.saveAsync();
    res.status(201).json({ term: hydrateTerm(created) });
  });

  router.put('/admin/dictionary/terms/:id', requireAuth, requireGranularAdmin('canManageDictionary'), async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const actor = req.authUser!;
    const existing = state.financial_terms.find((t) => t.id === req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Financial term not found.' });
      return;
    }

    if (typeof req.body?.term === 'string' && req.body.term.trim()) {
      const nextName = sanitizeText(req.body.term, 180);
      const nextSlug = slugifyTerm(nextName);
      if (
        state.financial_terms.some(
          (t) => t.id !== existing.id && (t.term.toLowerCase() === nextName.toLowerCase() || t.slug === nextSlug)
        )
      ) {
        res.status(409).json({ error: 'Another term already uses this name.' });
        return;
      }
      existing.term = nextName;
      existing.slug = nextSlug;
    }
    if (typeof req.body?.officialDefinition === 'string') {
      existing.officialDefinition = sanitizeText(req.body.officialDefinition, 1200);
    }
    if (typeof req.body?.detailedExplanation === 'string') {
      existing.detailedExplanation = sanitizeText(req.body.detailedExplanation, 6000);
    }
    if (typeof req.body?.videoUrl === 'string') {
      const url = sanitizeText(req.body.videoUrl, 500);
      if (url && !validateSafeUrl(url)) {
        res.status(400).json({ error: 'Video URL must be a valid http(s) URL.' });
        return;
      }
      existing.videoUrl = url;
    }
    if (typeof req.body?.categoryId === 'string') {
      existing.categoryId = sanitizeText(req.body.categoryId, 80);
    }
    if (Array.isArray(req.body?.subjectIds)) {
      existing.subjectIds = req.body.subjectIds.map((s: unknown) => sanitizeText(s, 80)).filter(Boolean);
    }
    if (Array.isArray(req.body?.relatedTermIds)) {
      existing.relatedTermIds = req.body.relatedTermIds
        .map((s: unknown) => sanitizeText(s, 80))
        .filter((id: string) => id && id !== existing.id);
    }
    if (Array.isArray(req.body?.aliases)) {
      existing.aliases = req.body.aliases.map((a: unknown) => sanitizeText(a, 100)).filter(Boolean);
    } else if (typeof req.body?.aliases === 'string') {
      existing.aliases = req.body.aliases.split(',').map((s: string) => sanitizeText(s, 100)).filter(Boolean);
    }
    if (Array.isArray(req.body?.practicalExamples)) {
      existing.practicalExamples = req.body.practicalExamples.map((e: unknown) => sanitizeText(e, 800)).filter(Boolean);
    } else if (typeof req.body?.practicalExamples === 'string') {
      existing.practicalExamples = req.body.practicalExamples.split('\n').map((s: string) => sanitizeText(s, 800)).filter(Boolean);
    }
    if (typeof req.body?.status === 'string' && ['PUBLISHED', 'DRAFT', 'PENDING', 'REJECTED'].includes(req.body.status)) {
      existing.status = req.body.status as FinancialTerm['status'];
    }
    existing.updatedAt = new Date().toISOString();

    dbEngine.logActivity({
      actorUserId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.roleName,
      action: 'TERM_UPDATED',
      entityType: 'FINANCIAL_TERM',
      entityId: existing.id,
      details: `Updated financial term "${existing.term}" (${existing.status})`,
    });
    await dbEngine.saveAsync();
    res.json({ term: hydrateTerm(existing) });
  });

  router.delete('/admin/dictionary/terms/:id', requireAuth, requireGranularAdmin('canManageDictionary'), async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const actor = req.authUser!;
    const idx = state.financial_terms.findIndex((t) => t.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Financial term not found.' });
      return;
    }
    const [removed] = state.financial_terms.splice(idx, 1);
    state.saved_terms = state.saved_terms.filter((s) => s.termId !== removed.id);
    state.recently_viewed_terms = state.recently_viewed_terms.filter((rv) => rv.termId !== removed.id);
    state.term_mastery_records = state.term_mastery_records.filter((m) => m.termId !== removed.id);

    dbEngine.logActivity({
      actorUserId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.roleName,
      action: 'TERM_DELETED',
      entityType: 'FINANCIAL_TERM',
      entityId: removed.id,
      details: `Deleted financial term "${removed.term}"`,
    });
    await dbEngine.saveAsync();
    res.json({ success: true });
  });

  // Categories & Subjects CRUD
  router.post('/admin/dictionary/categories', requireAuth, requireGranularAdmin('canManageDictionary'), async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const name = sanitizeText(req.body?.name, 140);
    const description = sanitizeText(req.body?.description || '', 500);
    if (!name) {
      res.status(400).json({ error: 'Category name is required.' });
      return;
    }
    const cat = {
      id: dbEngine.generateId('tcat'),
      slug: slugifyTerm(name),
      name,
      description,
      displayOrder: state.term_categories.length + 1,
      createdAt: new Date().toISOString(),
    };
    state.term_categories.push(cat);
    await dbEngine.saveAsync();
    res.status(201).json({ category: cat });
  });

  router.delete('/admin/dictionary/categories/:id', requireAuth, requireGranularAdmin('canManageDictionary'), async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    state.term_categories = state.term_categories.filter((c) => c.id !== req.params.id);
    await dbEngine.saveAsync();
    res.json({ success: true });
  });

  router.post('/admin/dictionary/subjects', requireAuth, requireGranularAdmin('canManageDictionary'), async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const name = sanitizeText(req.body?.name, 140);
    const description = sanitizeText(req.body?.description || '', 500);
    if (!name) {
      res.status(400).json({ error: 'Subject name is required.' });
      return;
    }
    const subject = {
      id: dbEngine.generateId('subj'),
      slug: slugifyTerm(name),
      name,
      description,
      displayOrder: state.subjects.length + 1,
      createdAt: new Date().toISOString(),
    };
    state.subjects.push(subject);
    await dbEngine.saveAsync();
    res.status(201).json({ subject });
  });

  router.delete('/admin/dictionary/subjects/:id', requireAuth, requireGranularAdmin('canManageDictionary'), async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    state.subjects = state.subjects.filter((s) => s.id !== req.params.id);
    await dbEngine.saveAsync();
    res.json({ success: true });
  });

  // ---- TEST QUESTIONS MANAGEMENT CRUD ----
  router.post('/admin/tests/questions', requireAuth, requireGranularAdmin('canManageQuizzes'), async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const actor = req.authUser!;
    const format = (req.body?.format || 'MCQ') as AssessmentFormat;
    const prompt = sanitizeText(req.body?.prompt, 1200);
    if (!prompt) {
      res.status(400).json({ error: 'Question prompt is required.' });
      return;
    }

    const now = new Date().toISOString();
    const q: AssessmentQuestion = {
      id: dbEngine.generateId('aq'),
      format: ['MCQ', 'QNA', 'TRUE_FALSE', 'FILL_BLANK', 'CASE_STUDY'].includes(format) ? format : 'MCQ',
      prompt,
      scenarioText: sanitizeText(req.body?.scenarioText || '', 3000),
      options: Array.isArray(req.body?.options)
        ? req.body.options.map((o: any, idx: number) => ({
            id: sanitizeText(o.id, 40) || `opt_${idx + 1}`,
            text: sanitizeText(o.text, 500),
            isCorrect: Boolean(o.isCorrect),
          }))
        : [],
      allowMultiple: Boolean(req.body?.allowMultiple),
      acceptedAnswers: Array.isArray(req.body?.acceptedAnswers)
        ? req.body.acceptedAnswers.map((a: unknown) => sanitizeText(a, 200)).filter(Boolean)
        : typeof req.body?.acceptedAnswers === 'string'
          ? req.body.acceptedAnswers.split(',').map((s: string) => sanitizeText(s, 200)).filter(Boolean)
          : [],
      referenceAnswer: sanitizeText(req.body?.referenceAnswer || '', 2500),
      keyConcepts: Array.isArray(req.body?.keyConcepts)
        ? req.body.keyConcepts.map((k: unknown) => sanitizeText(k, 80)).filter(Boolean)
        : typeof req.body?.keyConcepts === 'string'
          ? req.body.keyConcepts.split(',').map((s: string) => sanitizeText(s, 80)).filter(Boolean)
          : [],
      caseSubQuestions: Array.isArray(req.body?.caseSubQuestions) ? req.body.caseSubQuestions : [],
      explanation: sanitizeText(req.body?.explanation || '', 2000),
      difficulty: (['EASY', 'MEDIUM', 'HARD'].includes(req.body?.difficulty)
        ? req.body.difficulty
        : 'MEDIUM') as QuestionDifficulty,
      subjectId: sanitizeText(req.body?.subjectId || state.subjects[0]?.id || '', 80),
      categoryId: sanitizeText(req.body?.categoryId || state.term_categories[0]?.id || '', 80),
      termIds: Array.isArray(req.body?.termIds)
        ? req.body.termIds.map((t: unknown) => sanitizeText(t, 80)).filter(Boolean)
        : [],
      status: req.body?.status === 'DRAFT' ? 'DRAFT' : 'ACTIVE',
      createdAt: now,
      updatedAt: now,
    };

    state.assessment_questions.unshift(q);
    dbEngine.logActivity({
      actorUserId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.roleName,
      action: 'QUESTION_CREATED',
      entityType: 'ASSESSMENT_QUESTION',
      entityId: q.id,
      details: `Created ${q.format} question (${q.difficulty})`,
    });
    await dbEngine.saveAsync();
    res.status(201).json({ question: q });
  });

  router.put('/admin/tests/questions/:id', requireAuth, requireGranularAdmin('canManageQuizzes'), async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const actor = req.authUser!;
    const existing = state.assessment_questions.find((q) => q.id === req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Question not found.' });
      return;
    }

    if (typeof req.body?.prompt === 'string') existing.prompt = sanitizeText(req.body.prompt, 1200);
    if (typeof req.body?.scenarioText === 'string') existing.scenarioText = sanitizeText(req.body.scenarioText, 3000);
    if (Array.isArray(req.body?.options)) existing.options = req.body.options;
    if (typeof req.body?.allowMultiple === 'boolean') existing.allowMultiple = req.body.allowMultiple;
    if (Array.isArray(req.body?.acceptedAnswers)) {
      existing.acceptedAnswers = req.body.acceptedAnswers.map((a: unknown) => sanitizeText(a, 200)).filter(Boolean);
    } else if (typeof req.body?.acceptedAnswers === 'string') {
      existing.acceptedAnswers = req.body.acceptedAnswers.split(',').map((s: string) => sanitizeText(s, 200)).filter(Boolean);
    }
    if (typeof req.body?.referenceAnswer === 'string') existing.referenceAnswer = sanitizeText(req.body.referenceAnswer, 2500);
    if (Array.isArray(req.body?.keyConcepts)) {
      existing.keyConcepts = req.body.keyConcepts.map((k: unknown) => sanitizeText(k, 80)).filter(Boolean);
    } else if (typeof req.body?.keyConcepts === 'string') {
      existing.keyConcepts = req.body.keyConcepts.split(',').map((s: string) => sanitizeText(s, 80)).filter(Boolean);
    }
    if (Array.isArray(req.body?.caseSubQuestions)) existing.caseSubQuestions = req.body.caseSubQuestions;
    if (typeof req.body?.explanation === 'string') existing.explanation = sanitizeText(req.body.explanation, 2000);
    if (['EASY', 'MEDIUM', 'HARD'].includes(req.body?.difficulty)) existing.difficulty = req.body.difficulty;
    if (typeof req.body?.subjectId === 'string') existing.subjectId = sanitizeText(req.body.subjectId, 80);
    if (typeof req.body?.categoryId === 'string') existing.categoryId = sanitizeText(req.body.categoryId, 80);
    if (Array.isArray(req.body?.termIds)) {
      existing.termIds = req.body.termIds.map((t: unknown) => sanitizeText(t, 80)).filter(Boolean);
    }
    if (req.body?.status === 'ACTIVE' || req.body?.status === 'DRAFT') existing.status = req.body.status;
    existing.updatedAt = new Date().toISOString();

    dbEngine.logActivity({
      actorUserId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.roleName,
      action: 'QUESTION_UPDATED',
      entityType: 'ASSESSMENT_QUESTION',
      entityId: existing.id,
      details: `Updated ${existing.format} question`,
    });
    await dbEngine.saveAsync();
    res.json({ question: existing });
  });

  router.delete('/admin/tests/questions/:id', requireAuth, requireGranularAdmin('canManageQuizzes'), async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const actor = req.authUser!;
    const idx = state.assessment_questions.findIndex((q) => q.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Question not found.' });
      return;
    }
    const [removed] = state.assessment_questions.splice(idx, 1);
    dbEngine.logActivity({
      actorUserId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.roleName,
      action: 'QUESTION_DELETED',
      entityType: 'ASSESSMENT_QUESTION',
      entityId: removed.id,
      details: `Deleted ${removed.format} question`,
    });
    await dbEngine.saveAsync();
    res.json({ success: true });
  });

  // ---- SPECIALIST MANAGEMENT ----
  router.post('/admin/specialists/applications/:id/decision', requireAuth, requireGranularAdmin('canManageSpecialists'), async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const actor = req.authUser!;
    const decision = req.body?.decision === 'APPROVED' ? 'APPROVED' : 'REJECTED';
    const reviewNote = sanitizeText(req.body?.reviewNote || '', 600);

    const appItem = state.specialist_applications.find((a) => a.id === req.params.id);
    if (!appItem) {
      res.status(404).json({ error: 'Specialist application not found.' });
      return;
    }

    const now = new Date().toISOString();
    appItem.status = decision;
    appItem.reviewNote = reviewNote;
    appItem.reviewedByUserId = actor.id;
    appItem.reviewedAt = now;

    if (decision === 'APPROVED') {
      const targetUser = state.users.find(
        (u) => (appItem.userId && u.id === appItem.userId) || u.email.toLowerCase() === appItem.email.toLowerCase()
      );
      if (targetUser) {
        targetUser.isSpecialist = true;
        targetUser.specialistApprovedAt = now;
        targetUser.updatedAt = now;
        appItem.userId = targetUser.id;
      }
    }

    dbEngine.logActivity({
      actorUserId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.roleName,
      action: `SPECIALIST_APPLICATION_${decision}`,
      entityType: 'SPECIALIST_APPLICATION',
      entityId: appItem.id,
      details: `${decision} specialist application for ${appItem.fullName} (${appItem.email})`,
    });
    await dbEngine.saveAsync();
    res.json({ application: appItem });
  });

  router.post('/admin/specialists/users/:userId/status', requireAuth, requireGranularAdmin('canManageSpecialists'), async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const actor = req.authUser!;
    const target = state.users.find((u) => u.id === req.params.userId);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const enable = Boolean(req.body?.isSpecialist);
    const now = new Date().toISOString();
    target.isSpecialist = enable;
    target.specialistApprovedAt = enable ? now : null;
    target.updatedAt = now;

    dbEngine.logActivity({
      actorUserId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.roleName,
      action: enable ? 'SPECIALIST_GRANTED' : 'SPECIALIST_REVOKED',
      entityType: 'USER',
      entityId: target.id,
      details: `${enable ? 'Granted' : 'Removed'} CoinEdu Specialist status for ${target.email}`,
    });
    await dbEngine.saveAsync();
    res.json({ user: dbEngine.toSafeUser(target) });
  });

  router.post('/admin/specialists/contributions/:id/decision', requireAuth, requireGranularAdmin('canManageSpecialists'), async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const actor = req.authUser!;
    const decision = req.body?.decision === 'APPROVED' ? 'APPROVED' : 'REJECTED';
    const reviewNote = sanitizeText(req.body?.reviewNote || '', 600);

    const contrib = state.specialist_contributions.find((c) => c.id === req.params.id);
    if (!contrib) {
      res.status(404).json({ error: 'Contribution not found.' });
      return;
    }

    const now = new Date().toISOString();
    contrib.status = decision;
    contrib.reviewNote = reviewNote;
    contrib.reviewedByUserId = actor.id;
    contrib.reviewedAt = now;

    let publishedTerm: FinancialTerm | null = null;
    if (decision === 'APPROVED') {
      const slug = slugifyTerm(contrib.termName);
      const duplicate = state.financial_terms.find(
        (t) => t.slug === slug || t.term.toLowerCase() === contrib.termName.toLowerCase()
      );
      if (duplicate) {
        res.status(409).json({
          error: `Cannot publish: "${duplicate.term}" already exists in the dictionary.`,
        });
        return;
      }

      publishedTerm = {
        id: dbEngine.generateId('term'),
        slug,
        term: contrib.termName,
        aliases: contrib.aliases || [],
        officialDefinition: contrib.officialDefinition,
        detailedExplanation: contrib.detailedExplanation,
        videoUrl: contrib.videoUrl || '',
        practicalExamples: contrib.practicalExamples || [],
        categoryId: contrib.categoryId,
        subjectIds: contrib.subjectIds || [],
        relatedTermIds: [],
        status: 'PUBLISHED',
        viewCount: 0,
        searchCount: 0,
        saveCount: 0,
        videoViewCount: 0,
        createdByUserId: contrib.specialistUserId,
        createdByName: contrib.specialistName,
        createdAt: now,
        updatedAt: now,
      };
      state.financial_terms.unshift(publishedTerm);
      contrib.publishedTermId = publishedTerm.id;
      syncStudentMasteryAndAchievements(contrib.specialistUserId);
    }

    dbEngine.logActivity({
      actorUserId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.roleName,
      action: `CONTRIBUTION_${decision}`,
      entityType: 'SPECIALIST_CONTRIBUTION',
      entityId: contrib.id,
      details: `${decision} specialist term "${contrib.termName}" by ${contrib.specialistName}`,
    });
    await dbEngine.saveAsync();
    res.json({ contribution: contrib, publishedTerm: publishedTerm ? hydrateTerm(publishedTerm) : null });
  });

  // ---- ACHIEVEMENTS MANAGEMENT CRUD ----
  router.post('/admin/achievements', requireAuth, requireGranularAdmin('canManageAchievements'), async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const actor = req.authUser!;
    const title = sanitizeText(req.body?.title, 140);
    const description = sanitizeText(req.body?.description, 500);
    const metricKey = (req.body?.metricKey || 'SEARCHED_UNIQUE_TERMS') as AchievementMetricKey;
    const threshold = Math.max(1, Number(req.body?.threshold) || 1);
    const badgeIcon = sanitizeText(req.body?.badgeIcon || 'award', 40);

    if (!title || !description) {
      res.status(400).json({ error: 'Achievement title and description are required.' });
      return;
    }

    const ach: AchievementDefinition = {
      id: dbEngine.generateId('ach'),
      code: slugifyTerm(title).toUpperCase().replace(/-/g, '_'),
      title,
      description,
      badgeIcon,
      metricKey,
      threshold,
      isActive: req.body?.isActive !== false,
      createdAt: new Date().toISOString(),
    };
    state.achievements.push(ach);
    dbEngine.logActivity({
      actorUserId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.roleName,
      action: 'ACHIEVEMENT_CREATED',
      entityType: 'ACHIEVEMENT',
      entityId: ach.id,
      details: `Created achievement "${ach.title}" (${ach.metricKey} >= ${ach.threshold})`,
    });
    await dbEngine.saveAsync();
    res.status(201).json({ achievement: ach });
  });

  router.put('/admin/achievements/:id', requireAuth, requireGranularAdmin('canManageAchievements'), async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const existing = state.achievements.find((a) => a.id === req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Achievement not found.' });
      return;
    }
    if (typeof req.body?.title === 'string') existing.title = sanitizeText(req.body.title, 140);
    if (typeof req.body?.description === 'string') existing.description = sanitizeText(req.body.description, 500);
    if (typeof req.body?.badgeIcon === 'string') existing.badgeIcon = sanitizeText(req.body.badgeIcon, 40);
    if (typeof req.body?.metricKey === 'string') existing.metricKey = req.body.metricKey as AchievementMetricKey;
    if (req.body?.threshold !== undefined) existing.threshold = Math.max(1, Number(req.body.threshold) || 1);
    if (typeof req.body?.isActive === 'boolean') existing.isActive = req.body.isActive;
    await dbEngine.saveAsync();
    res.json({ achievement: existing });
  });

  router.delete('/admin/achievements/:id', requireAuth, requireGranularAdmin('canManageAchievements'), async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    state.achievements = state.achievements.filter((a) => a.id !== req.params.id);
    state.student_achievements = state.student_achievements.filter((sa) => sa.achievementId !== req.params.id);
    await dbEngine.saveAsync();
    res.json({ success: true });
  });

  // ---- PLATFORM SETTINGS ----
  router.put('/admin/settings', requireAuth, requireGranularAdmin('canManageSettings'), async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const actor = req.authUser!;
    const s = state.platform_settings;

    if (typeof req.body?.siteName === 'string' && req.body.siteName.trim()) {
      s.siteName = sanitizeText(req.body.siteName, 100);
      state.branding.brandName = s.siteName;
    }
    if (typeof req.body?.supportEmail === 'string' && req.body.supportEmail.trim()) {
      s.supportEmail = sanitizeText(req.body.supportEmail, 160);
      state.branding.primarySupportEmail = s.supportEmail;
    }
    if (typeof req.body?.supportPhone === 'string') {
      s.supportPhone = sanitizeText(req.body.supportPhone, 40);
    }
    if (req.body?.masteryPercentageThreshold !== undefined) {
      s.masteryPercentageThreshold = Math.max(10, Math.min(100, Number(req.body.masteryPercentageThreshold) || 80));
    }
    if (req.body?.minSearchFrequencyForMastery !== undefined) {
      s.minSearchFrequencyForMastery = Math.max(1, Math.min(50, Number(req.body.minSearchFrequencyForMastery) || 2));
    }
    if (typeof req.body?.allowStudentRegistration === 'boolean') {
      s.allowStudentRegistration = req.body.allowStudentRegistration;
    }
    if (typeof req.body?.allowSpecialistApplications === 'boolean') {
      s.allowSpecialistApplications = req.body.allowSpecialistApplications;
    }
    if (typeof req.body?.videoAutoEmbed === 'boolean') {
      s.videoAutoEmbed = req.body.videoAutoEmbed;
    }
    if (req.body?.defaultTestQuestionCount !== undefined) {
      s.defaultTestQuestionCount = Math.max(1, Math.min(50, Number(req.body.defaultTestQuestionCount) || 5));
    }
    if (req.body?.qnaMinKeywordMatchPercent !== undefined) {
      s.qnaMinKeywordMatchPercent = Math.max(20, Math.min(100, Number(req.body.qnaMinKeywordMatchPercent) || 50));
    }
    s.updatedAt = new Date().toISOString();

    dbEngine.logActivity({
      actorUserId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.roleName,
      action: 'PLATFORM_SETTINGS_UPDATED',
      entityType: 'SETTINGS',
      entityId: 'primary',
      details: `Updated settings (Mastery: ${s.masteryPercentageThreshold}% & ${s.minSearchFrequencyForMastery} searches)`,
    });
    await dbEngine.saveAsync();
    res.json({ settings: s });
  });

  // ---- CONTACT SUBMISSIONS REVIEW ----
  router.patch('/admin/contacts/:id', requireAuth, requireGranularAdmin(), async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const item = state.contact_submissions.find((c) => c.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Contact submission not found.' });
      return;
    }
    if (['NEW', 'REVIEWED', 'RESOLVED'].includes(req.body?.status)) {
      item.status = req.body.status;
    }
    await dbEngine.saveAsync();
    res.json({ submission: item });
  });

  // ---- EXTENDED GRANULAR ADMIN PERMISSIONS UPDATE ----
  router.put('/admin/coinedu-permissions/:adminId', requireAuth, requireGranularAdmin('canManageAdmins'), async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const actor = req.authUser!;
    const target = state.users.find((u) => u.id === req.params.adminId);
    if (!target || (target.roleName !== 'ADMIN' && target.roleName !== 'SUPER_ADMIN')) {
      res.status(404).json({ error: 'Administrator not found.' });
      return;
    }
    if (target.roleName === 'SUPER_ADMIN' && actor.roleName !== 'SUPER_ADMIN') {
      res.status(403).json({ error: 'Only a Super Admin can modify another Super Admin.' });
      return;
    }

    const now = new Date().toISOString();
    let perm = state.administrator_permissions.find((p) => p.userId === target.id);
    if (!perm) {
      perm = {
        id: dbEngine.generateId('perm'),
        userId: target.id,
        canManageCourses: false,
        canManageQuizzes: false,
        canManageStudents: false,
        canManageAdmins: false,
        canManageResources: false,
        canManageDictionary: false,
        canManageSpecialists: false,
        canManageAchievements: false,
        canManageSettings: false,
        updatedAt: now,
      };
      state.administrator_permissions.push(perm);
    }

    const boolKeys: AdminPermKey[] = [
      'canManageCourses',
      'canManageQuizzes',
      'canManageStudents',
      'canManageAdmins',
      'canManageResources',
      'canManageDictionary',
      'canManageSpecialists',
      'canManageAchievements',
      'canManageSettings',
    ];
    for (const k of boolKeys) {
      if (typeof req.body?.[k] === 'boolean') {
        (perm as any)[k] = req.body[k];
      }
    }
    perm.updatedAt = now;

    dbEngine.logActivity({
      actorUserId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.roleName,
      action: 'ADMIN_PERMISSIONS_UPDATED',
      entityType: 'USER',
      entityId: target.id,
      details: `Updated granular permissions for administrator ${target.email}`,
    });
    await dbEngine.saveAsync();
    res.json({ user: dbEngine.toSafeUser(target) });
  });

  return router;
}
