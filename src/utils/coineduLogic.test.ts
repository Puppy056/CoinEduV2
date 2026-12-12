import test from 'node:test';
import assert from 'node:assert/strict';
import {
  searchFinancialTerms,
  calculateStudentStatistics,
  gradeAssessmentSubmission,
  evaluateStudentAchievements,
} from './coineduLogic';
import type {
  FinancialTerm,
  TermSearchEvent,
  TestAttemptRecord,
  AssessmentQuestion,
  AchievementDefinition,
  SavedTerm,
} from '../types/models';

const sampleTerms: FinancialTerm[] = [
  {
    id: 'term_wc',
    slug: 'working-capital',
    term: 'Working Capital',
    aliases: ['WC', 'Net Working Capital', 'NWC'],
    officialDefinition: 'Current assets minus current liabilities.',
    detailedExplanation: 'Measures short-term operational liquidity.',
    videoUrl: '',
    practicalExamples: ['Current assets 500,000 minus current liabilities 300,000 = 200,000.'],
    categoryId: 'tcat_statements',
    subjectIds: ['subj_accounting'],
    relatedTermIds: ['term_inf'],
    status: 'PUBLISHED',
    viewCount: 10,
    searchCount: 12,
    saveCount: 5,
    videoViewCount: 0,
    createdByUserId: null,
    createdByName: 'CoinEdu Editorial',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'term_inf',
    slug: 'inflation',
    term: 'Inflation',
    aliases: ['CPI rise', 'Price Inflation'],
    officialDefinition: 'General sustained rise in price levels reducing purchasing power.',
    detailedExplanation: 'Tracked via CPI and WPI.',
    videoUrl: '',
    practicalExamples: ['6% annual inflation erodes cash purchasing power.'],
    categoryId: 'tcat_macro',
    subjectIds: ['subj_macro'],
    relatedTermIds: [],
    status: 'PUBLISHED',
    viewCount: 20,
    searchCount: 25,
    saveCount: 8,
    videoViewCount: 0,
    createdByUserId: null,
    createdByName: 'CoinEdu Editorial',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'term_gdp',
    slug: 'gdp',
    term: 'GDP (Gross Domestic Product)',
    aliases: ['Gross Domestic Product', 'GDP'],
    officialDefinition: 'Total monetary value of final goods and services produced within a country.',
    detailedExplanation: 'Key macroeconomic output indicator.',
    videoUrl: '',
    practicalExamples: ['GDP = C + I + G + (X - M).'],
    categoryId: 'tcat_macro',
    subjectIds: ['subj_macro'],
    relatedTermIds: [],
    status: 'PUBLISHED',
    viewCount: 15,
    searchCount: 18,
    saveCount: 6,
    videoViewCount: 0,
    createdByUserId: null,
    createdByName: 'CoinEdu Editorial',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'term_pending',
    slug: 'pending-secret',
    term: 'Pending Term',
    aliases: ['PT'],
    officialDefinition: 'Unapproved specialist term.',
    detailedExplanation: 'Should never appear publicly.',
    videoUrl: '',
    practicalExamples: [],
    categoryId: 'tcat_macro',
    subjectIds: ['subj_macro'],
    relatedTermIds: [],
    status: 'PENDING',
    viewCount: 0,
    searchCount: 0,
    saveCount: 0,
    videoViewCount: 0,
    createdByUserId: 'usr_1',
    createdByName: 'Specialist',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
];

test('searchFinancialTerms resolves aliases to canonical terms and excludes unapproved terms', () => {
  const aliasMatches = searchFinancialTerms(sampleTerms, 'NWC');
  assert.equal(aliasMatches.length, 1);
  assert.equal(aliasMatches[0].term.id, 'term_wc');
  assert.equal(aliasMatches[0].matchedViaAlias, true);

  const partialMatches = searchFinancialTerms(sampleTerms, 'working');
  assert.equal(partialMatches[0].term.id, 'term_wc');
  assert.equal(partialMatches[0].matchedViaAlias, false);

  const pendingMatches = searchFinancialTerms(sampleTerms, 'Pending Term');
  assert.equal(pendingMatches.length, 0);
});

test('calculateStudentStatistics strictly separates Known Terms, Searched Terms, and Terms Mastered', () => {
  // Inflation searched 8 times, GDP searched 5 times, Working Capital searched 3 times
  const searchHistory: TermSearchEvent[] = [
    ...Array.from({ length: 8 }, (_, i) => ({
      id: `s_inf_${i}`,
      userId: 'u1',
      termId: 'term_inf',
      rawQuery: i % 2 === 0 ? 'inflation' : 'CPI rise',
      matchedViaAlias: i % 2 === 1,
      searchedAt: '2026-12-01T10:00:00.000Z',
    })),
    ...Array.from({ length: 5 }, (_, i) => ({
      id: `s_gdp_${i}`,
      userId: 'u1',
      termId: 'term_gdp',
      rawQuery: 'gdp',
      matchedViaAlias: false,
      searchedAt: '2026-12-02T10:00:00.000Z',
    })),
    ...Array.from({ length: 3 }, (_, i) => ({
      id: `s_wc_${i}`,
      userId: 'u1',
      termId: 'term_wc',
      rawQuery: 'working capital',
      matchedViaAlias: false,
      searchedAt: '2026-12-03T10:00:00.000Z',
    })),
  ];

  // No tests yet: Known = 16, Searched = 3, Mastered = 0 (searching alone NEVER grants mastery!)
  const statsBeforeTests = calculateStudentStatistics({
    userId: 'u1',
    terms: sampleTerms,
    searchHistory,
    testAttempts: [],
    savedTerms: [],
    settings: { masteryPercentageThreshold: 80, minSearchFrequencyForMastery: 2 },
  });

  assert.equal(statsBeforeTests.knownTerms, 16);
  assert.equal(statsBeforeTests.searchedTerms, 3);
  assert.equal(statsBeforeTests.termsMastered, 0);

  // Add multiple test attempts for term_inf (100% twice -> still counts ONLY ONCE!) and term_gdp (50% -> NOT mastered)
  const testAttempts: TestAttemptRecord[] = [
    {
      id: 'att_1',
      userId: 'u1',
      format: 'MCQ',
      subjectId: null,
      categoryId: null,
      difficulty: 'EASY',
      termIds: ['term_inf', 'term_gdp'],
      totalQuestions: 2,
      correctCount: 1,
      scorePercentage: 50,
      responses: [
        {
          questionId: 'q1',
          prompt: 'Q1',
          format: 'MCQ',
          termIds: ['term_inf'],
          userAnswer: 'A',
          correctAnswer: 'A',
          isCorrect: true,
          scoreAwarded: 1,
          maxScore: 1,
          explanation: 'Exp',
        },
        {
          questionId: 'q2',
          prompt: 'Q2',
          format: 'MCQ',
          termIds: ['term_gdp'],
          userAnswer: 'B',
          correctAnswer: 'A',
          isCorrect: false,
          scoreAwarded: 0,
          maxScore: 1,
          explanation: 'Exp',
        },
      ],
      completedAt: '2026-12-03T12:00:00.000Z',
    },
    {
      id: 'att_2',
      userId: 'u1',
      format: 'TRUE_FALSE',
      subjectId: null,
      categoryId: null,
      difficulty: 'EASY',
      termIds: ['term_inf'],
      totalQuestions: 1,
      correctCount: 1,
      scorePercentage: 100,
      responses: [
        {
          questionId: 'q3',
          prompt: 'Q3',
          format: 'TRUE_FALSE',
          termIds: ['term_inf'],
          userAnswer: 'True',
          correctAnswer: 'True',
          isCorrect: true,
          scoreAwarded: 1,
          maxScore: 1,
          explanation: 'Exp',
        },
      ],
      completedAt: '2026-12-04T12:00:00.000Z',
    },
  ];

  const statsAfterTests = calculateStudentStatistics({
    userId: 'u1',
    terms: sampleTerms,
    searchHistory,
    testAttempts,
    savedTerms: [],
    settings: { masteryPercentageThreshold: 80, minSearchFrequencyForMastery: 2 },
  });

  assert.equal(statsAfterTests.knownTerms, 16);
  assert.equal(statsAfterTests.searchedTerms, 3);
  assert.equal(statsAfterTests.termsMastered, 1); // Only term_inf mastered, counted once!
  assert.equal(statsAfterTests.perfectTestScores, 1);

  // Configurable admin threshold: raising minSearchFrequency to 10 removes mastery
  const strictStats = calculateStudentStatistics({
    userId: 'u1',
    terms: sampleTerms,
    searchHistory,
    testAttempts,
    savedTerms: [],
    settings: { masteryPercentageThreshold: 80, minSearchFrequencyForMastery: 10 },
  });
  assert.equal(strictStats.termsMastered, 0);
});

test('gradeAssessmentSubmission evaluates MCQ, TRUE_FALSE, FILL_BLANK, QNA, and CASE_STUDY accurately', () => {
  const questions: AssessmentQuestion[] = [
    {
      id: 'q_mcq',
      format: 'MCQ',
      prompt: 'Formula for Working Capital?',
      options: [
        { id: 'o1', text: 'Current Assets - Current Liabilities', isCorrect: true },
        { id: 'o2', text: 'Total Assets - Revenue', isCorrect: false },
      ],
      acceptedAnswers: [],
      referenceAnswer: '',
      keyConcepts: [],
      explanation: 'Working Capital = Current Assets - Current Liabilities.',
      difficulty: 'EASY',
      subjectId: 'subj_accounting',
      categoryId: 'tcat_statements',
      termIds: ['term_wc'],
      status: 'ACTIVE',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'q_tf',
      format: 'TRUE_FALSE',
      prompt: 'Inflation increases the purchasing power of cash.',
      options: [
        { id: 't', text: 'True', isCorrect: false },
        { id: 'f', text: 'False', isCorrect: true },
      ],
      acceptedAnswers: [],
      referenceAnswer: '',
      keyConcepts: [],
      explanation: 'Inflation decreases purchasing power.',
      difficulty: 'EASY',
      subjectId: 'subj_macro',
      categoryId: 'tcat_macro',
      termIds: ['term_inf'],
      status: 'ACTIVE',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'q_fill',
      format: 'FILL_BLANK',
      prompt: 'The sustained rise in general price levels is called _____.',
      options: [],
      acceptedAnswers: ['Inflation', 'Price Inflation'],
      referenceAnswer: 'Inflation',
      keyConcepts: [],
      explanation: 'Inflation measures rising prices.',
      difficulty: 'EASY',
      subjectId: 'subj_macro',
      categoryId: 'tcat_macro',
      termIds: ['term_inf'],
      status: 'ACTIVE',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'q_qna',
      format: 'QNA',
      prompt: 'Explain Working Capital in your own words.',
      options: [],
      acceptedAnswers: [],
      referenceAnswer: 'Working capital is current assets minus current liabilities.',
      keyConcepts: ['current assets', 'current liabilities'],
      explanation: 'Measures short-term liquidity.',
      difficulty: 'MEDIUM',
      subjectId: 'subj_accounting',
      categoryId: 'tcat_statements',
      termIds: ['term_wc'],
      status: 'ACTIVE',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'q_case',
      format: 'CASE_STUDY',
      prompt: 'Apex Retail Liquidity Case',
      scenarioText: 'Apex Retail holds ₹12L current assets and ₹8L current liabilities.',
      options: [],
      acceptedAnswers: [],
      referenceAnswer: '',
      keyConcepts: [],
      caseSubQuestions: [
        {
          id: 'cs_1',
          prompt: 'What is Apex Retail’s Working Capital?',
          type: 'MCQ',
          options: [
            { id: 'c1', text: '₹4L', isCorrect: true },
            { id: 'c2', text: '₹20L', isCorrect: false },
          ],
          explanation: '₹12L - ₹8L = ₹4L.',
        },
        {
          id: 'cs_2',
          prompt: 'Is the short-term liquidity position positive?',
          type: 'DESCRIPTIVE',
          referenceAnswer: 'Yes, positive working capital covers short-term liabilities.',
          keyConcepts: ['positive', 'short-term'],
          explanation: 'Positive working capital indicates healthy short-term solvency.',
        },
      ],
      explanation: 'Case combines calculation and interpretation.',
      difficulty: 'HARD',
      subjectId: 'subj_accounting',
      categoryId: 'tcat_statements',
      termIds: ['term_wc'],
      status: 'ACTIVE',
      createdAt: '',
      updatedAt: '',
    },
  ];

  const result = gradeAssessmentSubmission({
    questions,
    answers: {
      q_mcq: 'o1',
      q_tf: 'f',
      q_fill: '  inflation  ',
      q_qna: 'Working capital equals current assets minus current liabilities for daily operations.',
      q_case: {
        cs_1: 'c1',
        cs_2: 'Yes, Apex has positive working capital to meet short-term obligations.',
      },
    },
  });

  assert.equal(result.totalQuestions, 5);
  assert.equal(result.correctCount, 5);
  assert.equal(result.scorePercentage, 100);
});

test('evaluateStudentAchievements awards badges strictly based on real metrics', () => {
  const achievements: AchievementDefinition[] = [
    {
      id: 'ach_1',
      code: 'FIRST_SEARCH',
      title: 'First Term Searched',
      description: 'Search your first term',
      badgeIcon: 'search',
      metricKey: 'SEARCHED_UNIQUE_TERMS',
      threshold: 1,
      isActive: true,
      createdAt: '',
    },
    {
      id: 'ach_2',
      code: 'FIRST_SAVE',
      title: 'First Term Saved',
      description: 'Save your first term',
      badgeIcon: 'bookmark',
      metricKey: 'SAVED_TERMS',
      threshold: 1,
      isActive: true,
      createdAt: '',
    },
  ];

  const savedTerms: SavedTerm[] = [
    {
      id: 'st_1',
      userId: 'u1',
      termId: 'term_wc',
      personalMeaning: 'My own note',
      folderTag: 'Accounting',
      savedAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
  ];

  const stats = calculateStudentStatistics({
    userId: 'u1',
    terms: sampleTerms,
    searchHistory: [],
    testAttempts: [],
    savedTerms,
    settings: { masteryPercentageThreshold: 80, minSearchFrequencyForMastery: 2 },
  });

  const evaluated = evaluateStudentAchievements({
    achievements,
    stats,
    contributions: [],
    userId: 'u1',
  });

  const searchBadge = evaluated.find((e) => e.achievement.code === 'FIRST_SEARCH')!;
  const saveBadge = evaluated.find((e) => e.achievement.code === 'FIRST_SAVE')!;
  assert.equal(searchBadge.isEarned, false);
  assert.equal(saveBadge.isEarned, true);
});
