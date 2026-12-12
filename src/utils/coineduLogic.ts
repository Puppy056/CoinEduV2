import type {
  FinancialTerm,
  TermSearchEvent,
  TestAttemptRecord,
  AssessmentQuestion,
  TestResponseItem,
  AchievementDefinition,
  SavedTerm,
  SpecialistContribution,
  PlatformSettings,
} from '../types/models';

export interface TermSearchMatch {
  term: FinancialTerm;
  score: number;
  matchedViaAlias: boolean;
  matchedAlias?: string;
}

export function normalizeSearchText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function slugifyTerm(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Fast, deterministic canonical search across financial term names, aliases, and definitions.
 * Exact matches rank highest, followed by exact alias matches, prefix matches, partial matches,
 * and definition matches. Always resolves aliases back to the canonical FinancialTerm.
 */
export function searchFinancialTerms(
  terms: FinancialTerm[],
  rawQuery: string,
  options?: {
    onlyPublished?: boolean;
    categoryId?: string;
    subjectId?: string;
    letter?: string;
    limit?: number;
  }
): TermSearchMatch[] {
  const onlyPublished = options?.onlyPublished !== false;
  const normalizedQuery = normalizeSearchText(rawQuery);
  const filtered = terms.filter((t) => {
    if (onlyPublished && t.status !== 'PUBLISHED') return false;
    if (options?.categoryId && options.categoryId !== 'ALL' && t.categoryId !== options.categoryId) {
      return false;
    }
    if (
      options?.subjectId &&
      options.subjectId !== 'ALL' &&
      !(t.subjectIds || []).includes(options.subjectId)
    ) {
      return false;
    }
    if (options?.letter && options.letter !== 'ALL') {
      const first = t.term.trim().charAt(0).toUpperCase();
      if (first !== options.letter.toUpperCase()) return false;
    }
    return true;
  });

  if (!normalizedQuery) {
    const sorted = [...filtered].sort((a, b) => a.term.localeCompare(b.term));
    const limited = options?.limit ? sorted.slice(0, options.limit) : sorted;
    return limited.map((term) => ({ term, score: 1, matchedViaAlias: false }));
  }

  const matches: TermSearchMatch[] = [];
  for (const term of filtered) {
    const normName = normalizeSearchText(term.term);
    const aliases = Array.isArray(term.aliases) ? term.aliases : [];
    const normDef = normalizeSearchText(term.officialDefinition);

    let score = 0;
    let matchedViaAlias = false;
    let matchedAlias: string | undefined;

    if (normName === normalizedQuery) {
      score = 100;
    } else {
      const exactAlias = aliases.find((a) => normalizeSearchText(a) === normalizedQuery);
      if (exactAlias) {
        score = 95;
        matchedViaAlias = true;
        matchedAlias = exactAlias;
      } else if (normName.startsWith(normalizedQuery)) {
        score = 85;
      } else {
        const prefixAlias = aliases.find((a) => normalizeSearchText(a).startsWith(normalizedQuery));
        if (prefixAlias) {
          score = 80;
          matchedViaAlias = true;
          matchedAlias = prefixAlias;
        } else if (normName.includes(normalizedQuery)) {
          score = 70;
        } else {
          const partialAlias = aliases.find((a) => normalizeSearchText(a).includes(normalizedQuery));
          if (partialAlias) {
            score = 65;
            matchedViaAlias = true;
            matchedAlias = partialAlias;
          } else if (normDef.includes(normalizedQuery)) {
            score = 40;
          }
        }
      }
    }

    if (score > 0) {
      matches.push({ term, score, matchedViaAlias, matchedAlias });
    }
  }

  matches.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if ((b.term.searchCount || 0) !== (a.term.searchCount || 0)) {
      return (b.term.searchCount || 0) - (a.term.searchCount || 0);
    }
    return a.term.term.localeCompare(b.term.term);
  });

  return options?.limit ? matches.slice(0, options.limit) : matches;
}

export interface StudentTermMasteryBreakdown {
  termId: string;
  termName: string;
  slug: string;
  searchCount: number;
  testQuestionsAttempted: number;
  testScoreEarned: number;
  testScorePossible: number;
  testAccuracyPercentage: number;
  isMastered: boolean;
  searchesNeeded: number;
  accuracyNeeded: number;
}

export interface StudentStatisticsSummary {
  knownTerms: number; // Total search count across all terms (repeated searches increment)
  searchedTerms: number; // Unique canonical terms searched (repeated searches do NOT increment)
  termsMastered: number; // Unique terms meeting BOTH minSearchFrequency AND masteryPercentageThreshold
  masteryPercentageThreshold: number;
  minSearchFrequencyForMastery: number;
  totalTestsCompleted: number;
  averageTestScore: number;
  perfectTestScores: number;
  savedTermsCount: number;
  personalNotesCount: number;
  activeStudyDays: number;
  termBreakdown: StudentTermMasteryBreakdown[];
}

/**
 * Pure, database-backed Student Statistics & Mastery Calculator:
 * 1. Known Terms = Total searches submitted by the student (repeated searches count).
 * 2. Searched Terms = Count of unique canonical financial terms searched.
 * 3. Terms Mastered = Count of unique terms where:
 *    - searchCount >= settings.minSearchFrequencyForMastery (default 2)
 *    - testQuestionsAttempted >= 1 AND testAccuracyPercentage >= settings.masteryPercentageThreshold (default 80)
 *    Each canonical term is counted at most once regardless of how many tests are taken.
 */
export function calculateStudentStatistics(params: {
  userId: string;
  terms: FinancialTerm[];
  searchHistory: TermSearchEvent[];
  testAttempts: TestAttemptRecord[];
  savedTerms: SavedTerm[];
  settings: Pick<PlatformSettings, 'masteryPercentageThreshold' | 'minSearchFrequencyForMastery'>;
}): StudentStatisticsSummary {
  const { userId, terms, searchHistory, testAttempts, savedTerms, settings } = params;
  const minSearches = Math.max(1, Number(settings.minSearchFrequencyForMastery) || 2);
  const masteryThreshold = Math.max(1, Math.min(100, Number(settings.masteryPercentageThreshold) || 80));

  const userSearches = searchHistory.filter((e) => e.userId === userId);
  const userTests = testAttempts.filter((a) => a.userId === userId);
  const userSaved = savedTerms.filter((s) => s.userId === userId);

  const termMap = new Map<string, FinancialTerm>();
  for (const t of terms) {
    termMap.set(t.id, t);
  }

  // Count searches per canonical termId
  const searchCountByTerm = new Map<string, number>();
  const studyDaySet = new Set<string>();

  for (const ev of userSearches) {
    if (!termMap.has(ev.termId)) continue;
    searchCountByTerm.set(ev.termId, (searchCountByTerm.get(ev.termId) || 0) + 1);
    if (ev.searchedAt) studyDaySet.add(ev.searchedAt.slice(0, 10));
  }

  // Aggregate graded test performance per linked canonical termId
  const testPerfByTerm = new Map<
    string,
    { attempted: number; earned: number; possible: number }
  >();

  let totalScorePct = 0;
  let perfectTestScores = 0;

  for (const attempt of userTests) {
    totalScorePct += attempt.scorePercentage;
    if (attempt.scorePercentage >= 100) perfectTestScores += 1;
    if (attempt.completedAt) studyDaySet.add(attempt.completedAt.slice(0, 10));

    for (const resp of attempt.responses || []) {
      const linkedTermIds = Array.isArray(resp.termIds) ? resp.termIds : [];
      for (const termId of linkedTermIds) {
        if (!termMap.has(termId)) continue;
        const prev = testPerfByTerm.get(termId) || { attempted: 0, earned: 0, possible: 0 };
        prev.attempted += 1;
        prev.earned += Number(resp.scoreAwarded) || 0;
        prev.possible += Number(resp.maxScore) || 1;
        testPerfByTerm.set(termId, prev);
      }
    }
  }

  for (const saved of userSaved) {
    if (saved.savedAt) studyDaySet.add(saved.savedAt.slice(0, 10));
  }

  // Union of all terms the student has searched or been tested on
  const touchedTermIds = new Set<string>([
    ...searchCountByTerm.keys(),
    ...testPerfByTerm.keys(),
  ]);

  const termBreakdown: StudentTermMasteryBreakdown[] = [];
  let termsMastered = 0;

  for (const termId of touchedTermIds) {
    const term = termMap.get(termId);
    if (!term) continue;
    const sc = searchCountByTerm.get(termId) || 0;
    const perf = testPerfByTerm.get(termId) || { attempted: 0, earned: 0, possible: 0 };
    const accuracy =
      perf.possible > 0 ? Math.round((perf.earned / perf.possible) * 1000) / 10 : 0;

    const isMastered =
      sc >= minSearches && perf.attempted >= 1 && accuracy >= masteryThreshold;

    if (isMastered) {
      termsMastered += 1;
    }

    termBreakdown.push({
      termId,
      termName: term.term,
      slug: term.slug,
      searchCount: sc,
      testQuestionsAttempted: perf.attempted,
      testScoreEarned: perf.earned,
      testScorePossible: perf.possible,
      testAccuracyPercentage: accuracy,
      isMastered,
      searchesNeeded: Math.max(0, minSearches - sc),
      accuracyNeeded: perf.attempted === 0 ? masteryThreshold : Math.max(0, Math.round((masteryThreshold - accuracy) * 10) / 10),
    });
  }

  termBreakdown.sort((a, b) => {
    if (a.isMastered !== b.isMastered) return a.isMastered ? -1 : 1;
    if (b.searchCount !== a.searchCount) return b.searchCount - a.searchCount;
    return a.termName.localeCompare(b.termName);
  });

  const knownTerms = Array.from(searchCountByTerm.values()).reduce((sum, n) => sum + n, 0);
  const searchedTerms = searchCountByTerm.size;
  const personalNotesCount = userSaved.filter((s) => s.personalMeaning.trim().length > 0).length;

  return {
    knownTerms,
    searchedTerms,
    termsMastered,
    masteryPercentageThreshold: masteryThreshold,
    minSearchFrequencyForMastery: minSearches,
    totalTestsCompleted: userTests.length,
    averageTestScore:
      userTests.length > 0 ? Math.round((totalScorePct / userTests.length) * 10) / 10 : 0,
    perfectTestScores,
    savedTermsCount: userSaved.length,
    personalNotesCount,
    activeStudyDays: studyDaySet.size,
    termBreakdown,
  };
}

/**
 * Deterministic multi-format assessment evaluator supporting:
 * - MCQ (single or multi-select)
 * - TRUE_FALSE
 * - FILL_BLANK (acceptedAnswers case-insensitive trimmed validation)
 * - QNA (keyword-concept rubric + self-assessment support, never fabricates scores)
 * - CASE_STUDY (composite sub-questions mixing MCQ and Descriptive)
 */
export function gradeAssessmentSubmission(params: {
  questions: AssessmentQuestion[];
  answers: Record<string, string | string[] | Record<string, string>>;
  qnaMinKeywordMatchPercent?: number;
}): {
  responses: TestResponseItem[];
  totalQuestions: number;
  correctCount: number;
  scorePercentage: number;
} {
  const { questions, answers } = params;
  const qnaThreshold = Math.max(20, Math.min(100, Number(params.qnaMinKeywordMatchPercent) || 50));

  const responses: TestResponseItem[] = [];
  let totalScoreAwarded = 0;
  let totalMaxScore = 0;
  let correctCount = 0;

  for (const q of questions) {
    const rawUserAnswer = answers[q.id];

    if (q.format === 'MCQ' || q.format === 'TRUE_FALSE') {
      const correctOptionIds = q.options.filter((o) => o.isCorrect).map((o) => o.id).sort();
      const correctText = q.options
        .filter((o) => o.isCorrect)
        .map((o) => o.text)
        .join(', ');

      let selectedIds: string[] = [];
      if (Array.isArray(rawUserAnswer)) {
        selectedIds = rawUserAnswer.map(String).sort();
      } else if (typeof rawUserAnswer === 'string' && rawUserAnswer.trim()) {
        selectedIds = [rawUserAnswer.trim()];
      }

      const isCorrect =
        correctOptionIds.length > 0 &&
        selectedIds.length === correctOptionIds.length &&
        selectedIds.every((id, i) => id === correctOptionIds[i]);

      const selectedLabels = q.options
        .filter((o) => selectedIds.includes(o.id))
        .map((o) => o.text)
        .join(', ');

      const scoreAwarded = isCorrect ? 1 : 0;
      totalScoreAwarded += scoreAwarded;
      totalMaxScore += 1;
      if (isCorrect) correctCount += 1;

      responses.push({
        questionId: q.id,
        prompt: q.prompt,
        format: q.format,
        termIds: q.termIds || [],
        userAnswer: selectedLabels || 'No answer selected',
        correctAnswer: correctText,
        isCorrect,
        scoreAwarded,
        maxScore: 1,
        explanation: q.explanation,
      });
    } else if (q.format === 'FILL_BLANK') {
      const typed = typeof rawUserAnswer === 'string' ? rawUserAnswer.trim() : '';
      const normTyped = normalizeSearchText(typed);
      const accepted = (q.acceptedAnswers || []).filter(Boolean);
      const isCorrect =
        normTyped.length > 0 &&
        accepted.some((acc) => normalizeSearchText(acc) === normTyped);

      const scoreAwarded = isCorrect ? 1 : 0;
      totalScoreAwarded += scoreAwarded;
      totalMaxScore += 1;
      if (isCorrect) correctCount += 1;

      responses.push({
        questionId: q.id,
        prompt: q.prompt,
        format: q.format,
        termIds: q.termIds || [],
        userAnswer: typed || '(blank)',
        correctAnswer: accepted[0] || q.referenceAnswer,
        isCorrect,
        scoreAwarded,
        maxScore: 1,
        explanation: q.explanation,
      });
    } else if (q.format === 'QNA') {
      const written = typeof rawUserAnswer === 'string' ? rawUserAnswer.trim() : '';
      const normWritten = normalizeSearchText(written);
      const concepts = (q.keyConcepts || []).filter(Boolean);

      let isCorrect = false;
      let scoreAwarded = 0;

      if (normWritten.length >= 12) {
        if (concepts.length > 0) {
          const matched = concepts.filter((c) => normWritten.includes(normalizeSearchText(c))).length;
          const pct = (matched / concepts.length) * 100;
          scoreAwarded = Math.round((matched / concepts.length) * 100) / 100;
          isCorrect = pct >= qnaThreshold;
          if (isCorrect && scoreAwarded < 1) {
            scoreAwarded = Math.max(scoreAwarded, 0.8);
          }
        } else {
          isCorrect = normWritten.length >= 25;
          scoreAwarded = isCorrect ? 1 : 0;
        }
      }

      totalScoreAwarded += scoreAwarded;
      totalMaxScore += 1;
      if (isCorrect) correctCount += 1;

      responses.push({
        questionId: q.id,
        prompt: q.prompt,
        format: q.format,
        termIds: q.termIds || [],
        userAnswer: written || '(no response written)',
        correctAnswer: q.referenceAnswer,
        isCorrect,
        scoreAwarded,
        maxScore: 1,
        explanation: q.explanation,
      });
    } else if (q.format === 'CASE_STUDY') {
      const subMap =
        rawUserAnswer && typeof rawUserAnswer === 'object' && !Array.isArray(rawUserAnswer)
          ? (rawUserAnswer as Record<string, string>)
          : {};
      const subs = q.caseSubQuestions || [];
      const subResults: NonNullable<TestResponseItem['subResults']> = [];
      let subCorrect = 0;

      for (const sub of subs) {
        const subAns = (subMap[sub.id] || '').trim();
        if (sub.type === 'MCQ') {
          const correctOpt = (sub.options || []).find((o) => o.isCorrect);
          const selectedOpt = (sub.options || []).find((o) => o.id === subAns);
          const ok = Boolean(correctOpt && subAns === correctOpt.id);
          if (ok) subCorrect += 1;
          subResults.push({
            subQuestionId: sub.id,
            prompt: sub.prompt,
            userAnswer: selectedOpt ? selectedOpt.text : 'No answer selected',
            correctAnswer: correctOpt ? correctOpt.text : '',
            isCorrect: ok,
            explanation: sub.explanation,
          });
        } else {
          const normSub = normalizeSearchText(subAns);
          const concepts = (sub.keyConcepts || []).filter(Boolean);
          let ok = false;
          if (normSub.length >= 12) {
            if (concepts.length > 0) {
              const matched = concepts.filter((c) => normSub.includes(normalizeSearchText(c))).length;
              ok = (matched / concepts.length) * 100 >= qnaThreshold;
            } else {
              ok = normSub.length >= 20;
            }
          }
          if (ok) subCorrect += 1;
          subResults.push({
            subQuestionId: sub.id,
            prompt: sub.prompt,
            userAnswer: subAns || '(no response written)',
            correctAnswer: sub.referenceAnswer || '',
            isCorrect: ok,
            explanation: sub.explanation,
          });
        }
      }

      const maxScore = Math.max(1, subs.length);
      const isCorrect = subs.length > 0 && subCorrect / subs.length >= 0.6;
      totalScoreAwarded += subCorrect;
      totalMaxScore += maxScore;
      if (isCorrect) correctCount += 1;

      responses.push({
        questionId: q.id,
        prompt: q.prompt,
        format: q.format,
        termIds: q.termIds || [],
        userAnswer: subMap,
        correctAnswer: `${subCorrect}/${subs.length} case study sub-questions correct`,
        isCorrect,
        scoreAwarded: subCorrect,
        maxScore,
        explanation: q.explanation,
        subResults,
      });
    }
  }

  const scorePercentage =
    totalMaxScore > 0 ? Math.round((totalScoreAwarded / totalMaxScore) * 1000) / 10 : 0;

  return {
    responses,
    totalQuestions: questions.length,
    correctCount,
    scorePercentage,
  };
}

export interface EvaluatedAchievement {
  achievement: AchievementDefinition;
  currentValue: number;
  isEarned: boolean;
  progressPercent: number;
}

/**
 * Evaluates all active achievements strictly from real student metrics.
 */
export function evaluateStudentAchievements(params: {
  achievements: AchievementDefinition[];
  stats: StudentStatisticsSummary;
  contributions: SpecialistContribution[];
  userId: string;
}): EvaluatedAchievement[] {
  const { achievements, stats, contributions, userId } = params;
  const approvedContributions = contributions.filter(
    (c) => c.specialistUserId === userId && c.status === 'APPROVED'
  ).length;

  const getMetricValue = (key: AchievementDefinition['metricKey']): number => {
    switch (key) {
      case 'KNOWN_TERMS_SEARCHES':
        return stats.knownTerms;
      case 'SEARCHED_UNIQUE_TERMS':
        return stats.searchedTerms;
      case 'SAVED_TERMS':
        return stats.savedTermsCount;
      case 'PERSONAL_NOTES':
        return stats.personalNotesCount;
      case 'TESTS_COMPLETED':
        return stats.totalTestsCompleted;
      case 'TERMS_MASTERED':
        return stats.termsMastered;
      case 'PERFECT_TEST_SCORE':
        return stats.perfectTestScores;
      case 'ACTIVE_STUDY_DAYS':
        return stats.activeStudyDays;
      case 'APPROVED_CONTRIBUTIONS':
        return approvedContributions;
      default:
        return 0;
    }
  };

  return achievements
    .filter((a) => a.isActive)
    .map((achievement) => {
      const currentValue = getMetricValue(achievement.metricKey);
      const threshold = Math.max(1, achievement.threshold);
      const isEarned = currentValue >= threshold;
      const progressPercent = Math.min(100, Math.round((currentValue / threshold) * 100));
      return {
        achievement,
        currentValue,
        isEarned,
        progressPercent,
      };
    });
}
