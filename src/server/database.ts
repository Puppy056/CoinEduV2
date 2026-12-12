import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pgAdapter } from './pgAdapter.ts';
import { setTokenRevocationPersistence } from './security.ts';
import { createInitialDictionarySeed } from './dictionarySeed.ts';
import type {
  UserRole,
  UserRecord,
  AdministratorPermission,
  CourseCategory,
  Course,
  Chapter,
  LearningContent,
  CourseEnrolment,
  Quiz,
  QuizQuestion,
  QuizAnswer,
  QuizAttempt,
  Flashcard,
  StudentProgress,
  SavedCourse,
  SavedResource,
  EducationalResource,
  GlossaryTerm,
  LearningEvent,
  ActivityLog,
  PlatformBrandingConfig,
  SafeUser,
  CommunityPost,
  CommunityReport,
  FlashcardMasteryRecord,
  RevokedTokenRecord,
  PasswordResetTokenRecord,
  PasswordResetRequestRecord,
  Subject,
  TermCategory,
  FinancialTerm,
  SavedTerm,
  TermSearchEvent,
  RecentlyViewedTerm,
  AssessmentQuestion,
  TestAttemptRecord,
  TermMasteryRecord,
  AchievementDefinition,
  StudentAchievementRecord,
  SpecialistApplication,
  SpecialistContribution,
  ContactSubmission,
  PlatformSettings,
} from '../types/models.ts';

export interface RelationalDatabaseState {
  branding: PlatformBrandingConfig;
  user_roles: UserRole[];
  users: UserRecord[];
  administrator_permissions: AdministratorPermission[];
  course_categories: CourseCategory[];
  courses: Course[];
  chapters: Chapter[];
  learning_content: LearningContent[];
  course_enrolments: CourseEnrolment[];
  quizzes: Quiz[];
  quiz_questions: Omit<QuizQuestion, 'answers'>[];
  quiz_answers: QuizAnswer[];
  quiz_attempts: QuizAttempt[];
  flashcards: Flashcard[];
  student_progress: StudentProgress[];
  saved_courses: SavedCourse[];
  saved_resources: SavedResource[];
  educational_resources: EducationalResource[];
  glossary_terms: GlossaryTerm[];
  learning_events: LearningEvent[];
  activity_logs: ActivityLog[];
  community_posts: CommunityPost[];
  community_reports: CommunityReport[];
  flashcard_mastery: FlashcardMasteryRecord[];
  revoked_tokens: RevokedTokenRecord[];
  password_reset_tokens: PasswordResetTokenRecord[];
  password_reset_requests: PasswordResetRequestRecord[];
  // CoinEdu Financial Dictionary, Notes, Assessments, Mastery, Specialist & Settings
  subjects: Subject[];
  term_categories: TermCategory[];
  financial_terms: FinancialTerm[];
  saved_terms: SavedTerm[];
  term_search_history: TermSearchEvent[];
  recently_viewed_terms: RecentlyViewedTerm[];
  assessment_questions: AssessmentQuestion[];
  test_attempts: TestAttemptRecord[];
  term_mastery_records: TermMasteryRecord[];
  achievements: AchievementDefinition[];
  student_achievements: StudentAchievementRecord[];
  specialist_applications: SpecialistApplication[];
  specialist_contributions: SpecialistContribution[];
  contact_submissions: ContactSubmission[];
  platform_settings: PlatformSettings;
}

const DATA_DIR = process.env.COINEDU_TEST_DATA_DIR
  ? path.resolve(process.env.COINEDU_TEST_DATA_DIR)
  : path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'coinedu-relational-store.json');
const LEGACY_SAMPLE_VIDEO_URL =
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4';

function createInitialSeedState(): RelationalDatabaseState {
  const now = new Date().toISOString();

  const user_roles: UserRole[] = [
    { id: 'role_student', name: 'STUDENT', description: 'Enrolled learner with access to courses, quizzes, flashcards, and progress tracking.' },
    { id: 'role_admin', name: 'ADMIN', description: 'Platform administrator with configurable permissions for courses, quizzes, and students.' },
    { id: 'role_super_admin', name: 'SUPER_ADMIN', description: 'Primary platform administrator with full system and permission governance.' },
  ];

  const course_categories: CourseCategory[] = [
    {
      id: 'cat_personal_finance',
      slug: 'personal-finance',
      name: 'Personal Finance',
      description: 'Foundational principles of managing household income, budgeting, banking, credit scores, and debt management.',
      displayOrder: 1,
      topics: [
        'Introduction to money management',
        'Budgeting',
        'Saving money',
        'Emergency funds',
        'Banking basics',
        'Interest rates',
        'Loans and borrowing',
        'Credit scores',
        'Debt management',
      ],
      createdAt: now,
    },
    {
      id: 'cat_investing_fundamentals',
      slug: 'investing-fundamentals',
      name: 'Investing Fundamentals',
      description: 'Core asset classes, equities, bonds, mutual funds, SIPs, ETFs, compounding math, risk-return trade-offs, and portfolio diversification.',
      displayOrder: 2,
      topics: [
        'Introduction to investing',
        'Stocks and shares',
        'Bonds',
        'Mutual funds',
        'SIPs',
        'ETFs',
        'Risk and returns',
        'Compounding',
        'Diversification',
        'Investment planning',
      ],
      createdAt: now,
    },
    {
      id: 'cat_business_economics',
      slug: 'business-and-economics',
      name: 'Business and Economics',
      description: 'Accounting fundamentals, reading financial statements, profit & loss, balance sheets, cash flow analysis, microeconomics, and macroeconomics.',
      displayOrder: 3,
      topics: [
        'Business fundamentals',
        'Accounting basics',
        'Financial statements',
        'Profit and loss',
        'Balance sheets',
        'Cash flow',
        'Microeconomics',
        'Macroeconomics',
        'Business finance',
      ],
      createdAt: now,
    },
    {
      id: 'cat_financial_markets',
      slug: 'financial-markets',
      name: 'Financial Markets',
      description: 'Structure of primary and secondary capital markets, institutional participants, benchmark indices, market risks, and execution mechanics.',
      displayOrder: 4,
      topics: [
        'Introduction to financial markets',
        'Primary and secondary markets',
        'Market participants',
        'Market indices',
        'Market risks',
        'Trading fundamentals',
      ],
      createdAt: now,
    },
    {
      id: 'cat_financial_literacy',
      slug: 'financial-literacy',
      name: 'Financial Literacy',
      description: 'Long-term financial planning, direct and indirect taxation fundamentals, inflation purchasing power, and financial fraud prevention.',
      displayOrder: 5,
      topics: [
        'Financial planning',
        'Taxes and taxation fundamentals',
        'Inflation',
        'Financial scams and fraud awareness',
        'Responsible financial decisions',
      ],
      createdAt: now,
    },
  ];

  const courses: Course[] = [
    {
      id: 'course_personal_finance',
      categoryId: 'cat_personal_finance',
      slug: 'personal-finance',
      title: 'Personal Finance',
      summary: 'Structured learning path covering money management, budgeting frameworks, emergency reserves, banking mechanics, credit health, and debt repayment.',
      description:
        'This course covers the complete Personal Finance curriculum: introduction to money management, household budgeting systems, saving discipline, building emergency funds, banking accounts, interest rate structures, borrowing responsibly, credit bureau scoring, and structured debt management.',
      level: 'Foundational',
      thumbnailUrl: '',
      isPublished: true,
      isArchived: false,
      isFree: true,
      priceInr: 0,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'course_investing_fundamentals',
      categoryId: 'cat_investing_fundamentals',
      slug: 'investing-fundamentals',
      title: 'Investing Fundamentals',
      summary: 'Understand asset classes, stocks, bonds, mutual funds, SIPs, ETFs, compounding mathematics, risk-adjusted returns, and diversification.',
      description:
        'A rigorous introduction to capital allocation and investing fundamentals. Learn how equity shares, fixed-income bonds, mutual funds, Systematic Investment Plans (SIPs), and Exchange-Traded Funds (ETFs) work, alongside compounding math and diversification principles.',
      level: 'Foundational',
      thumbnailUrl: '',
      isPublished: true,
      isArchived: false,
      isFree: true,
      priceInr: 0,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'course_business_economics',
      categoryId: 'cat_business_economics',
      slug: 'business-and-economics',
      title: 'Business and Economics',
      summary: 'Master accounting basics, the three core financial statements (P&L, Balance Sheet, Cash Flow), and micro/macroeconomic principles.',
      description:
        'Explore how businesses create value and measure financial health. Covers accounting principles, income statements (profit and loss), balance sheets, cash flow statements, supply and demand in microeconomics, and fiscal/monetary dynamics in macroeconomics.',
      level: 'Intermediate',
      thumbnailUrl: '',
      isPublished: true,
      isArchived: false,
      isFree: true,
      priceInr: 0,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'course_financial_markets',
      categoryId: 'cat_financial_markets',
      slug: 'financial-markets',
      title: 'Financial Markets',
      summary: 'Explore primary and secondary markets, market participants, benchmark indices, liquidity and volatility risks, and market mechanics.',
      description:
        'Understand how capital markets operate from initial issuance in primary markets to price discovery in secondary exchanges. Covers retail and institutional participants, index construction, market risk categories, and order mechanics.',
      level: 'Intermediate',
      thumbnailUrl: '',
      isPublished: true,
      isArchived: false,
      isFree: true,
      priceInr: 0,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'course_financial_literacy',
      categoryId: 'cat_financial_literacy',
      slug: 'financial-literacy',
      title: 'Financial Literacy',
      summary: 'Essential knowledge on taxation fundamentals, purchasing power erosion from inflation, financial scam detection, and responsible decisions.',
      description:
        'Equip yourself with practical financial literacy skills: goal-based financial planning, income tax fundamentals, measuring real versus nominal returns after inflation, identifying Ponzi schemes and phishing frauds, and making sound financial choices.',
      level: 'Foundational',
      thumbnailUrl: '',
      isPublished: true,
      isArchived: false,
      isFree: true,
      priceInr: 0,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const chapters: Chapter[] = [
    // Course 1: Personal Finance
    {
      id: 'chap_pf_1',
      courseId: 'course_personal_finance',
      title: 'Chapter 1: Money Management, Budgeting & Emergency Funds',
      summary: 'Cash flow awareness, budgeting ratios, saving habits, and liquid emergency reserves.',
      displayOrder: 1,
      createdAt: now,
    },
    {
      id: 'chap_pf_2',
      courseId: 'course_personal_finance',
      title: 'Chapter 2: Banking Basics, Interest Rates & Borrowing',
      summary: 'Deposit accounts, simple vs compound interest rates, loans, credit scores, and debt repayment.',
      displayOrder: 2,
      createdAt: now,
    },
    // Course 2: Investing Fundamentals
    {
      id: 'chap_inv_1',
      courseId: 'course_investing_fundamentals',
      title: 'Chapter 1: Core Asset Classes — Stocks, Bonds, Mutual Funds, SIPs & ETFs',
      summary: 'How equities, fixed-income instruments, pooled funds, and systematic plans operate.',
      displayOrder: 1,
      createdAt: now,
    },
    {
      id: 'chap_inv_2',
      courseId: 'course_investing_fundamentals',
      title: 'Chapter 2: Risk, Returns, Compounding & Diversification',
      summary: 'Mathematical compounding, volatility vs permanent loss, and portfolio allocation.',
      displayOrder: 2,
      createdAt: now,
    },
    // Course 3: Business and Economics
    {
      id: 'chap_biz_1',
      courseId: 'course_business_economics',
      title: 'Chapter 1: Accounting Basics & The Three Financial Statements',
      summary: 'Reading Profit & Loss statements, Balance Sheets, and Cash Flow statements.',
      displayOrder: 1,
      createdAt: now,
    },
    {
      id: 'chap_biz_2',
      courseId: 'course_business_economics',
      title: 'Chapter 2: Microeconomics, Macroeconomics & Business Finance',
      summary: 'Supply and demand equilibrium, GDP, interest rate policy, and working capital.',
      displayOrder: 2,
      createdAt: now,
    },
    // Course 4: Financial Markets
    {
      id: 'chap_mkt_1',
      courseId: 'course_financial_markets',
      title: 'Chapter 1: Primary & Secondary Markets, Participants & Indices',
      summary: 'Capital issuance, secondary exchange trading, clearing houses, and index weighting.',
      displayOrder: 1,
      createdAt: now,
    },
    {
      id: 'chap_mkt_2',
      courseId: 'course_financial_markets',
      title: 'Chapter 2: Market Risks & Trading Fundamentals',
      summary: 'Systemic vs unsystemic risk, liquidity, bid-ask spreads, and order types.',
      displayOrder: 2,
      createdAt: now,
    },
    // Course 5: Financial Literacy
    {
      id: 'chap_lit_1',
      courseId: 'course_financial_literacy',
      title: 'Chapter 1: Financial Planning, Taxes & Inflation',
      summary: 'Tax slabs and deductions, nominal vs real purchasing power, and life-stage planning.',
      displayOrder: 1,
      createdAt: now,
    },
    {
      id: 'chap_lit_2',
      courseId: 'course_financial_literacy',
      title: 'Chapter 2: Financial Scams, Fraud Awareness & Responsible Decisions',
      summary: 'Recognizing phishing, unregulated schemes, guaranteed-return traps, and risk safeguards.',
      displayOrder: 2,
      createdAt: now,
    },
  ];

  const learning_content: LearningContent[] = [
    // Personal Finance Chapter 1
    {
      id: 'cnt_pf_1',
      chapterId: 'chap_pf_1',
      courseId: 'course_personal_finance',
      title: 'Introduction to Money Management & Budgeting Frameworks',
      contentType: 'WRITTEN',
      bodyText: `### Cash Flow Fundamentals\nMoney management begins with measuring net cash flow: **Net Cash Flow = Total After-Tax Income − Total Outflows**.\n\n### The 50 / 30 / 20 Budgeting Framework\nA structured household budget divides net disposable income into three distinct buckets:\n1. **50% Essential Needs**: Housing, utilities, groceries, transportation, minimum loan payments, and mandatory insurance.\n2. **30% Flexible Wants**: Dining out, entertainment, travel, and non-essential upgrades.\n3. **20% Savings & Debt Acceleration**: Emergency fund contributions, long-term retirement/investment accounts, and principal prepayments on high-cost debt.\n\n### Zero-Based Budgeting\nIn zero-based budgeting, every rupee of income is assigned a specific role before the month begins so that \`Income − Outflows − Savings = 0\`. This prevents unmonitored lifestyle creep.`,
      mediaUrl: '',
      resourceNotes: 'Use the Percentage Calculator and Savings Goal Calculator in Financial Tools to model your monthly allocation.',
      durationMinutes: 12,
      displayOrder: 1,
      createdAt: now,
    },
    {
      id: 'cnt_pf_2',
      chapterId: 'chap_pf_1',
      courseId: 'course_personal_finance',
      title: 'Building an Emergency Fund & Saving Discipline',
      contentType: 'VIDEO',
      bodyText: `### Why Emergency Funds Prevent Debt Spirals\nAn emergency fund is a dedicated liquid reserve designed exclusively for unexpected disruptions—such as medical emergencies, sudden job loss, or urgent home repairs.\n\n### Sizing Your Reserve\n- **Baseline Target**: 3 to 6 months of essential living expenses (not total income, but mandatory monthly survival costs).\n- **Variable Income / Self-Employed Target**: 6 to 12 months of essential expenses.\n\n### Where to Hold Emergency Reserves\nEmergency funds must prioritize **capital preservation and liquidity** over return maximization. Suitable instruments include high-liquidity savings accounts, sweep-in fixed deposits, or overnight liquid funds.`,
      mediaUrl: '',
      resourceNotes: 'Optional video slot — administrators can attach a hosted lesson video URL from the Admin Portal.',
      durationMinutes: 10,
      displayOrder: 2,
      createdAt: now,
    },
    {
      id: 'cnt_pf_3',
      chapterId: 'chap_pf_1',
      courseId: 'course_personal_finance',
      title: 'Monthly Household Budget Worksheet (PDF Reference)',
      contentType: 'PDF',
      bodyText: `### Reference Document: Monthly Cash Flow & Emergency Reserve Checklist\n\n| Expense Category | Target Share | Monthly Actual (₹) | Priority Level |\n| :--- | :--- | :--- | :--- |\n| Housing & Utilities | 25% - 30% | Track fixed bills | Essential |\n| Groceries & Healthcare | 15% - 20% | Track receipts | Essential |\n| Emergency Reserve & SIPs | 20%+ | Automate on payday | High Priority |\n| Discretionary Lifestyle | ≤ 30% | Cap via weekly budget | Flexible |\n\n**Action Rule**: Automate savings transfers on the day income arrives ("Pay Yourself First") rather than saving only what remains at month-end.`,
      mediaUrl: '',
      resourceNotes: 'Downloadable / printable structured budget matrix.',
      durationMinutes: 8,
      displayOrder: 3,
      createdAt: now,
    },
    // Personal Finance Chapter 2
    {
      id: 'cnt_pf_4',
      chapterId: 'chap_pf_2',
      courseId: 'course_personal_finance',
      title: 'Banking Basics, Interest Rates, Loans, Credit Scores & Debt Management',
      contentType: 'PRESENTATION',
      bodyText: `### Slide 1: Banking Account Types\n- **Savings Account**: Earns modest interest while providing instant liquidity for daily transactions.\n- **Current Account**: Designed for businesses with high transaction volume.\n- **Fixed Deposit (FD) & Recurring Deposit (RD)**: Term deposits offering fixed interest rates over a defined lock-in tenure.\n\n### Slide 2: Understanding Credit Scores\nCredit bureaus evaluate repayment reliability on a typical scale of 300 to 900:\n- **Payment History (35%)**: Paying credit card bills and EMIs on time in full.\n- **Credit Utilization Ratio (30%)**: Keeping revolving credit usage below 30% of total sanctioned limit.\n- **Credit History Length & Mix (35%)**: Track record of secured and unsecured credit.\n\n### Slide 3: Debt Repayment Strategies\n- **Debt Avalanche Method**: Direct extra funds toward the debt with the **highest annual interest rate** first (mathematically minimizes total interest paid).\n- **Debt Snowball Method**: Pay off the **smallest balance** first to build behavioral momentum while paying minimums on all others.`,
      mediaUrl: '',
      resourceNotes: 'Compare loan costs using the EMI Calculator in the Financial Tools section.',
      durationMinutes: 15,
      displayOrder: 1,
      createdAt: now,
    },

    // Investing Fundamentals Chapter 1
    {
      id: 'cnt_inv_1',
      chapterId: 'chap_inv_1',
      courseId: 'course_investing_fundamentals',
      title: 'Stocks, Bonds, Mutual Funds, SIPs & ETFs Explained',
      contentType: 'WRITTEN',
      bodyText: `### 1. Stocks and Shares (Equities)\nBuying a share represents fractional ownership in a company. Shareholders participate in corporate earnings growth and dividends, bearing business and market volatility risk.\n\n### 2. Bonds (Fixed Income)\nBonds are debt instruments issued by governments or corporations. The issuer promises periodic coupon interest payments and repayment of face value at maturity.\n\n### 3. Mutual Funds & Systematic Investment Plans (SIPs)\nA mutual fund pools capital from investors to purchase a diversified portfolio of equities, bonds, or money-market instruments managed by a regulated Asset Management Company (AMC).\n- **SIP (Systematic Investment Plan)**: Investing a fixed amount at regular intervals (e.g., monthly), which averages purchase costs across market cycles (rupee-cost averaging).\n\n### 4. Exchange-Traded Funds (ETFs)\nETFs track an underlying index (such as Nifty 50 or Sensex) and trade continuously on stock exchanges like regular shares, typically featuring low expense ratios.`,
      mediaUrl: '',
      resourceNotes: 'Test monthly contribution scenarios in the SIP Calculator.',
      durationMinutes: 15,
      displayOrder: 1,
      createdAt: now,
    },
    // Investing Fundamentals Chapter 2
    {
      id: 'cnt_inv_2',
      chapterId: 'chap_inv_2',
      courseId: 'course_investing_fundamentals',
      title: 'Risk and Returns, Compounding & Portfolio Diversification',
      contentType: 'WRITTEN',
      bodyText: `### The Mathematics of Compounding\nCompounding occurs when investment earnings are reinvested to generate their own future earnings:\n\`A = P × (1 + r/n)^(n × t)\`\nOver multi-decade horizons, time in the market outweighs minor differences in entry timing.\n\n### Risk vs. Return Trade-Off\nHigher potential returns require accepting higher uncertainty or volatility. No legitimate investment offers high returns with zero risk.\n\n### Diversification & Asset Allocation\nDiversification spreads capital across uncorrelated asset classes (equities, sovereign bonds, cash equivalents) so that a downturn in one sector does not permanently impair the entire portfolio.`,
      mediaUrl: '',
      resourceNotes: 'Explore the Compound Interest and Investment Return (CAGR) calculators.',
      durationMinutes: 14,
      displayOrder: 1,
      createdAt: now,
    },

    // Business and Economics Chapter 1
    {
      id: 'cnt_biz_1',
      chapterId: 'chap_biz_1',
      courseId: 'course_business_economics',
      title: 'Accounting Basics: Profit & Loss, Balance Sheets & Cash Flow',
      contentType: 'WRITTEN',
      bodyText: `### The Fundamental Accounting Equation\n\`Assets = Liabilities + Shareholders' Equity\`\nEvery business transaction maintains this balance through double-entry bookkeeping.\n\n### The Three Core Financial Statements\n1. **Income Statement (Profit and Loss / P&L)**: Measures operational performance over a reporting period (\`Revenue − Expenses = Net Profit\`).\n2. **Balance Sheet**: A snapshot at a specific date listing what the enterprise owns (**Assets**), what it owes (**Liabilities**), and residual net worth (**Equity**).\n3. **Cash Flow Statement**: Tracks actual cash inflows and outflows across three activities: **Operating**, **Investing**, and **Financing**. Profitable firms can still fail if operating cash flow runs dry.`,
      mediaUrl: '',
      resourceNotes: 'Use the Profit & Loss Calculator to analyze unit margins and breakeven thresholds.',
      durationMinutes: 16,
      displayOrder: 1,
      createdAt: now,
    },
    {
      id: 'cnt_biz_2',
      chapterId: 'chap_biz_2',
      courseId: 'course_business_economics',
      title: 'Microeconomics, Macroeconomics & Business Finance',
      contentType: 'PRESENTATION',
      bodyText: `### Microeconomics\nStudies individual consumers and firms: price elasticity of demand, marginal cost vs marginal revenue, and market competition structures.\n\n### Macroeconomics\nAnalyzes economy-wide aggregates: Gross Domestic Product (GDP), inflation indices (CPI/WPI), unemployment rates, fiscal policy (taxation & government spending), and central bank monetary policy (repo rates & liquidity).\n\n### Business Finance\nFocuses on working capital management (inventory, receivables, payables), cost of capital, and capital budgeting decisions.`,
      mediaUrl: '',
      resourceNotes: 'Structured presentation deck on economic indicators.',
      durationMinutes: 14,
      displayOrder: 1,
      createdAt: now,
    },

    // Financial Markets Chapter 1 & 2
    {
      id: 'cnt_mkt_1',
      chapterId: 'chap_mkt_1',
      courseId: 'course_financial_markets',
      title: 'Primary vs Secondary Markets, Participants & Indices',
      contentType: 'WRITTEN',
      bodyText: `### Primary vs. Secondary Markets\n- **Primary Market**: Where corporations and governments issue new securities directly to investors to raise fresh capital (e.g., Initial Public Offerings / IPOs, sovereign bond auctions).\n- **Secondary Market**: Regulated exchanges where existing securities are traded among investors, providing continuous price discovery and liquidity.\n\n### Market Indices\nBenchmark indices (such as Nifty 50 or BSE Sensex) track a free-float market-capitalization-weighted basket of leading companies to reflect broad market performance.`,
      mediaUrl: '',
      resourceNotes: 'Foundational guide to market structure and clearing.',
      durationMinutes: 13,
      displayOrder: 1,
      createdAt: now,
    },
    {
      id: 'cnt_mkt_2',
      chapterId: 'chap_mkt_2',
      courseId: 'course_financial_markets',
      title: 'Market Risks & Trading Fundamentals',
      contentType: 'WRITTEN',
      bodyText: `### Core Categories of Market Risk\n- **Systematic (Market) Risk**: Economy-wide risks (interest rate shifts, recessions, geopolitical shocks) that affect all securities and cannot be eliminated purely by stock picking.\n- **Unsystematic (Specific) Risk**: Company- or industry-specific risk that can be mitigated through diversification.\n- **Liquidity Risk**: The risk of not being able to buy or sell an asset quickly without significant price concessions.\n\n### Order Execution Mechanics\n- **Market Order**: Executes immediately at the best available current bid/ask price.\n- **Limit Order**: Executes only at a specified price or better, protecting against slippage in thin markets.`,
      mediaUrl: '',
      resourceNotes: 'Essential risk management checklist before participating in markets.',
      durationMinutes: 12,
      displayOrder: 1,
      createdAt: now,
    },

    // Financial Literacy Chapter 1 & 2
    {
      id: 'cnt_lit_1',
      chapterId: 'chap_lit_1',
      courseId: 'course_financial_literacy',
      title: 'Financial Planning, Taxation Fundamentals & Inflation',
      contentType: 'WRITTEN',
      bodyText: `### Real vs. Nominal Returns After Inflation and Tax\nWhen evaluating savings or investments, always distinguish between **nominal return** (the stated percentage) and **real after-tax return** (what remains in purchasing power after taxes and inflation).\n\n\`Approximate Real Return ≈ Post-Tax Return − Inflation Rate\`\n\n### Taxation Fundamentals\n- **Direct Taxes**: Levied directly on income or capital gains (e.g., personal income tax slabs, short-term and long-term capital gains tax).\n- **Indirect Taxes**: Levied on goods and services at consumption (e.g., GST).`,
      mediaUrl: '',
      resourceNotes: 'Model purchasing power erosion in the Inflation Calculator.',
      durationMinutes: 14,
      displayOrder: 1,
      createdAt: now,
    },
    {
      id: 'cnt_lit_2',
      chapterId: 'chap_lit_2',
      courseId: 'course_financial_literacy',
      title: 'Financial Scams, Fraud Awareness & Responsible Decisions',
      contentType: 'RESOURCE',
      bodyText: `### Red Flags of Financial Fraud\n1. **"Guaranteed High Returns with Zero Risk"**: In regulated financial markets, return is structurally linked to risk. Promises of guaranteed 3%–5% monthly returns are classic Ponzi or pyramid scheme signatures.\n2. **Urgency & Secrecy Pressure**: Fraudsters create artificial countdowns or ask for OTPs, PINs, remote screen-sharing access, or upfront "release fees".\n3. **Unregistered Advisory Entities**: Always verify that financial intermediaries and collective investment schemes are registered with official statutory regulators (such as RBI, SEBI, IRDAI, or PFRDA).\n\n### Digital Banking Safety Checklist\n- Never share UPI PINs, CVVs, or SMS OTPs—no bank official ever requires an OTP to credit money to your account.\n- Verify domain spelling carefully before entering login credentials.`,
      mediaUrl: '',
      resourceNotes: 'Consumer protection & fraud prevention reference guide.',
      durationMinutes: 11,
      displayOrder: 1,
      createdAt: now,
    },
  ];

  const quizzes: Quiz[] = [
    {
      id: 'quiz_personal_finance',
      courseId: 'course_personal_finance',
      chapterId: 'chap_pf_1',
      title: 'Personal Finance Assessment',
      description: 'Evaluate your understanding of budgeting, emergency funds, credit scores, and debt repayment methods.',
      passingPercentage: 60,
      createdAt: now,
      questions: [],
    },
    {
      id: 'quiz_investing_fundamentals',
      courseId: 'course_investing_fundamentals',
      chapterId: 'chap_inv_1',
      title: 'Investing Fundamentals Assessment',
      description: 'Test your knowledge of stocks, bonds, SIPs, compounding, and diversification.',
      passingPercentage: 60,
      createdAt: now,
      questions: [],
    },
    {
      id: 'quiz_business_economics',
      courseId: 'course_business_economics',
      chapterId: 'chap_biz_1',
      title: 'Business & Financial Statements Assessment',
      description: 'Verify your grasp of the accounting equation, P&L, Balance Sheet, Cash Flow, and economics.',
      passingPercentage: 60,
      createdAt: now,
      questions: [],
    },
    {
      id: 'quiz_financial_markets',
      courseId: 'course_financial_markets',
      chapterId: 'chap_mkt_1',
      title: 'Financial Markets Assessment',
      description: 'Assess your knowledge of primary vs secondary markets, indices, and market risks.',
      passingPercentage: 60,
      createdAt: now,
      questions: [],
    },
    {
      id: 'quiz_financial_literacy',
      courseId: 'course_financial_literacy',
      chapterId: 'chap_lit_1',
      title: 'Financial Literacy & Fraud Awareness Assessment',
      description: 'Test your understanding of inflation purchasing power, taxation basics, and scam detection.',
      passingPercentage: 60,
      createdAt: now,
      questions: [],
    },
  ];

  const quiz_questions: Omit<QuizQuestion, 'answers'>[] = [
    {
      id: 'qq_pf_1',
      quizId: 'quiz_personal_finance',
      questionText: 'What is the primary purpose of an emergency fund?',
      explanation: 'An emergency fund is held in safe, liquid accounts to cover 3–6 months of essential living expenses during unforeseen events without resorting to high-interest debt.',
      marks: 5,
      displayOrder: 1,
    },
    {
      id: 'qq_pf_2',
      quizId: 'quiz_personal_finance',
      questionText: 'In the Debt Avalanche repayment strategy, which loan is prioritized for extra payments first?',
      explanation: 'The Debt Avalanche method targets the debt with the highest annual interest rate first, minimizing total interest cost over time.',
      marks: 5,
      displayOrder: 2,
    },
    {
      id: 'qq_inv_1',
      quizId: 'quiz_investing_fundamentals',
      questionText: 'How does a Systematic Investment Plan (SIP) help manage market volatility?',
      explanation: 'By investing a fixed sum at regular intervals, an investor buys more units when prices are low and fewer units when prices are high (rupee-cost averaging).',
      marks: 5,
      displayOrder: 1,
    },
    {
      id: 'qq_inv_2',
      quizId: 'quiz_investing_fundamentals',
      questionText: 'Why do investors diversify across uncorrelated asset classes?',
      explanation: 'Diversification reduces unsystematic and single-asset concentration risk so that a decline in one asset class does not wipe out the entire portfolio.',
      marks: 5,
      displayOrder: 2,
    },
    {
      id: 'qq_biz_1',
      quizId: 'quiz_business_economics',
      questionText: 'Which financial statement provides a snapshot of a company’s Assets, Liabilities, and Equity at a specific point in time?',
      explanation: 'The Balance Sheet reports Assets = Liabilities + Shareholders’ Equity at a specific date.',
      marks: 5,
      displayOrder: 1,
    },
    {
      id: 'qq_mkt_1',
      quizId: 'quiz_financial_markets',
      questionText: 'What distinguishes a Primary Market from a Secondary Market?',
      explanation: 'New securities are issued to raise capital in the Primary Market (such as an IPO), whereas existing securities are traded among investors in the Secondary Market.',
      marks: 5,
      displayOrder: 1,
    },
    {
      id: 'qq_lit_1',
      quizId: 'quiz_financial_literacy',
      questionText: 'Which warning sign strongly indicates a fraudulent investment scheme?',
      explanation: 'Promises of high, guaranteed returns with zero risk violate fundamental financial economics and are a hallmark of Ponzi schemes.',
      marks: 5,
      displayOrder: 1,
    },
  ];

  const quiz_answers: QuizAnswer[] = [
    // qq_pf_1
    { id: 'qa_pf_1a', questionId: 'qq_pf_1', answerText: 'To cover unexpected essential living or medical expenses without taking high-cost debt', isCorrect: true, displayOrder: 1 },
    { id: 'qa_pf_1b', questionId: 'qq_pf_1', answerText: 'To speculate on short-term stock market swings', isCorrect: false, displayOrder: 2 },
    { id: 'qa_pf_1c', questionId: 'qq_pf_1', answerText: 'To lock funds in illiquid 10-year real estate contracts', isCorrect: false, displayOrder: 3 },
    // qq_pf_2
    { id: 'qa_pf_2a', questionId: 'qq_pf_2', answerText: 'The debt carrying the highest annual interest rate', isCorrect: true, displayOrder: 1 },
    { id: 'qa_pf_2b', questionId: 'qq_pf_2', answerText: 'The loan with the longest remaining tenure regardless of interest rate', isCorrect: false, displayOrder: 2 },
    { id: 'qa_pf_2c', questionId: 'qq_pf_2', answerText: 'The newest loan opened most recently', isCorrect: false, displayOrder: 3 },
    // qq_inv_1
    { id: 'qa_inv_1a', questionId: 'qq_inv_1', answerText: 'Through rupee-cost averaging across market cycles via periodic fixed investments', isCorrect: true, displayOrder: 1 },
    { id: 'qa_inv_1b', questionId: 'qq_inv_1', answerText: 'By guaranteeing a fixed 20% return regardless of market prices', isCorrect: false, displayOrder: 2 },
    { id: 'qa_inv_1c', questionId: 'qq_inv_1', answerText: 'By eliminating all equity market fluctuations', isCorrect: false, displayOrder: 3 },
    // qq_inv_2
    { id: 'qa_inv_2a', questionId: 'qq_inv_2', answerText: 'To reduce concentration risk and smooth portfolio volatility across economic conditions', isCorrect: true, displayOrder: 1 },
    { id: 'qa_inv_2b', questionId: 'qq_inv_2', answerText: 'To pay maximum transaction brokerage fees', isCorrect: false, displayOrder: 2 },
    { id: 'qa_inv_2c', questionId: 'qq_inv_2', answerText: 'To avoid filing income tax returns', isCorrect: false, displayOrder: 3 },
    // qq_biz_1
    { id: 'qa_biz_1a', questionId: 'qq_biz_1', answerText: 'The Balance Sheet', isCorrect: true, displayOrder: 1 },
    { id: 'qa_biz_1b', questionId: 'qq_biz_1', answerText: 'The Marketing Budget', isCorrect: false, displayOrder: 2 },
    { id: 'qa_biz_1c', questionId: 'qq_biz_1', answerText: 'The Purchase Requisition Slip', isCorrect: false, displayOrder: 3 },
    // qq_mkt_1
    { id: 'qa_mkt_1a', questionId: 'qq_mkt_1', answerText: 'Primary markets issue new securities to raise capital; secondary markets trade existing securities', isCorrect: true, displayOrder: 1 },
    { id: 'qa_mkt_1b', questionId: 'qq_mkt_1', answerText: 'Primary markets are only open on weekends', isCorrect: false, displayOrder: 2 },
    { id: 'qa_mkt_1c', questionId: 'qq_mkt_1', answerText: 'Secondary markets only trade physical commodities', isCorrect: false, displayOrder: 3 },
    // qq_lit_1
    { id: 'qa_lit_1a', questionId: 'qq_lit_1', answerText: 'Claims of guaranteed unusually high returns with zero risk and urgency pressure', isCorrect: true, displayOrder: 1 },
    { id: 'qa_lit_1b', questionId: 'qq_lit_1', answerText: 'Clear disclosure of market risk and regulatory registration numbers', isCorrect: false, displayOrder: 2 },
    { id: 'qa_lit_1c', questionId: 'qq_lit_1', answerText: 'Audited annual financial statements published on stock exchanges', isCorrect: false, displayOrder: 3 },
  ];

  const flashcards: Flashcard[] = [
    {
      id: 'fc_pf_1',
      courseId: 'course_personal_finance',
      frontQuestion: 'What is the 50/30/20 Budgeting Rule?',
      backAnswer: 'An income allocation guide: 50% for essential needs, 30% for flexible wants, and at least 20% for savings, emergency reserves, and debt reduction.',
      topicTag: 'Budgeting',
      displayOrder: 1,
      createdAt: now,
    },
    {
      id: 'fc_pf_2',
      courseId: 'course_personal_finance',
      frontQuestion: 'What is Credit Utilization Ratio?',
      backAnswer: 'The percentage of your total available revolving credit limit currently in use. Keeping it below 30% supports a healthy credit score.',
      topicTag: 'Credit Scores',
      displayOrder: 2,
      createdAt: now,
    },
    {
      id: 'fc_inv_1',
      courseId: 'course_investing_fundamentals',
      frontQuestion: 'What is Compounding in investing?',
      backAnswer: 'The process where returns earned on principal are reinvested to generate additional returns over time: A = P(1 + r/n)^(nt).',
      topicTag: 'Compounding',
      displayOrder: 1,
      createdAt: now,
    },
    {
      id: 'fc_inv_2',
      courseId: 'course_investing_fundamentals',
      frontQuestion: 'What is the difference between a Stock and a Bond?',
      backAnswer: 'A stock represents fractional equity ownership in a business; a bond is a fixed-income loan to an issuer that pays periodic interest and returns principal at maturity.',
      topicTag: 'Asset Classes',
      displayOrder: 2,
      createdAt: now,
    },
    {
      id: 'fc_biz_1',
      courseId: 'course_business_economics',
      frontQuestion: 'State the Fundamental Accounting Equation.',
      backAnswer: 'Assets = Liabilities + Shareholders’ Equity.',
      topicTag: 'Accounting',
      displayOrder: 1,
      createdAt: now,
    },
    {
      id: 'fc_mkt_1',
      courseId: 'course_financial_markets',
      frontQuestion: 'What is a Limit Order?',
      backAnswer: 'An order to buy or sell a security at a specific price or better, protecting the investor from unexpected price slippage.',
      topicTag: 'Trading Fundamentals',
      displayOrder: 1,
      createdAt: now,
    },
    {
      id: 'fc_lit_1',
      courseId: 'course_financial_literacy',
      frontQuestion: 'How does Inflation affect purchasing power?',
      backAnswer: 'Inflation increases the general price level of goods and services over time, reducing the quantity a fixed unit of currency can buy.',
      topicTag: 'Inflation',
      displayOrder: 1,
      createdAt: now,
    },
  ];

  const educational_resources: EducationalResource[] = [
    {
      id: 'res_1',
      categoryId: 'cat_personal_finance',
      title: 'How to Build a 6-Month Emergency Fund Step by Step',
      type: 'GUIDE',
      summary: 'A practical framework for calculating essential household expenses, choosing liquid instruments, and automating monthly transfers.',
      contentBody: `An emergency fund is the foundation of personal financial resilience. Before investing in volatile market assets, every household needs a buffer that protects against sudden income interruption or unexpected medical expenses.\n\n1. **Calculate Core Monthly Survival Costs**: Sum only non-negotiable outflows (rent/EMI, utilities, basic groceries, insurance premiums, school fees).\n2. **Multiply by 6**: This establishes your baseline target.\n3. **Separate from Daily Spending**: Keep the reserve in a dedicated high-liquidity account so it is not accidentally spent on discretionary purchases.`,
      readingTimeMinutes: 5,
      isPublished: true,
      createdAt: now,
    },
    {
      id: 'res_2',
      categoryId: 'cat_investing_fundamentals',
      title: 'Understanding Compounding, CAGR, and the Rule of 72',
      type: 'ARTICLE',
      summary: 'Learn how compound annual growth rate (CAGR) measures multi-year investment growth and how to estimate doubling times.',
      contentBody: `The **Rule of 72** is a quick mental math approximation: divide 72 by the annual compound return percentage to estimate how many years it takes for an investment to double in nominal value (or divide 72 by the inflation rate to see how quickly purchasing power halves).\n\nFor exact multi-year comparisons, **CAGR (Compound Annual Growth Rate)** expresses the smoothed annualized rate of growth between an initial value and final value:\n\`CAGR = (Final Value / Initial Value)^(1 / Years) − 1\`.`,
      readingTimeMinutes: 6,
      isPublished: true,
      createdAt: now,
    },
    {
      id: 'res_3',
      categoryId: 'cat_business_economics',
      title: 'Reading a Balance Sheet and Profit & Loss Statement Together',
      type: 'GUIDE',
      summary: 'Why revenue growth alone is insufficient without examining operating cash flow, working capital, and debt-to-equity ratios.',
      contentBody: `When evaluating a business, reading the Income Statement (Profit & Loss) in isolation can be misleading. A company may report accounting profits while experiencing severe cash shortages if customers delay paying invoices (rising accounts receivable).\n\nAlways cross-check:\n- **Net Profit Margin** on the P&L Statement\n- **Operating Cash Flow** on the Cash Flow Statement\n- **Debt-to-Equity & Current Ratio** on the Balance Sheet`,
      readingTimeMinutes: 7,
      isPublished: true,
      createdAt: now,
    },
    {
      id: 'res_4',
      categoryId: 'cat_financial_literacy',
      title: 'Identifying Financial Scams, Ponzi Schemes, and Phishing Attacks',
      type: 'WORKSHEET',
      summary: 'Verification checklist for evaluating financial offers, protecting banking credentials, and recognizing social engineering traps.',
      contentBody: `Before transferring money to any investment product or financial service, run this 4-point verification checklist:\n\n1. **Regulatory Registration**: Is the entity verifiable on the official portal of RBI, SEBI, IRDAI, or PFRDA?\n2. **Risk-Return Realism**: Does it promise "assured/guaranteed returns" substantially above sovereign bond yields?\n3. **Recruitment Incentive**: Does the return depend on recruiting new members rather than genuine economic activity?\n4. **Credential Safety**: Have you verified that no OTP, UPI PIN, or remote screen-sharing software is being requested?`,
      readingTimeMinutes: 4,
      isPublished: true,
      createdAt: now,
    },
  ];

  const glossary_terms: GlossaryTerm[] = [
    {
      id: 'gl_1',
      term: 'Asset Allocation',
      category: 'Investing Fundamentals',
      definition: 'The strategy of dividing an investment portfolio among different asset categories such as equities, fixed-income bonds, and cash equivalents to balance risk and reward according to goals and time horizon.',
      example: 'Maintaining a 60% equity and 40% fixed-income bond mix for a 10-year financial goal.',
    },
    {
      id: 'gl_2',
      term: 'Balance Sheet',
      category: 'Business and Economics',
      definition: 'A core financial statement reporting a company’s assets, liabilities, and shareholders’ equity at a specific point in time, governed by Assets = Liabilities + Equity.',
      example: 'Reviewing a firm’s cash reserves against its short-term debt obligations at fiscal year-end.',
    },
    {
      id: 'gl_3',
      term: 'CAGR (Compound Annual Growth Rate)',
      category: 'Investing Fundamentals',
      definition: 'The constant annualized rate of return that would be required for an investment to grow from its beginning balance to its ending balance over a given time period, assuming profits were reinvested.',
      example: 'An investment growing from ₹1,00,000 to ₹2,00,000 over 5 years has a CAGR of 14.87%.',
    },
    {
      id: 'gl_4',
      term: 'Credit Score',
      category: 'Personal Finance',
      definition: 'A three-digit numerical summary (typically 300–900) of an individual’s creditworthiness calculated by credit bureaus based on repayment history, credit utilization, and credit tenure.',
      example: 'Maintaining timely EMI and credit card payments to keep a credit score above 750.',
    },
    {
      id: 'gl_5',
      term: 'Diversification',
      category: 'Investing Fundamentals',
      definition: 'A risk management technique that mixes a wide variety of investments within a portfolio so that exposure to any single asset or risk is limited.',
      example: 'Holding shares across multiple sectors alongside sovereign bonds rather than putting 100% into one company.',
    },
    {
      id: 'gl_6',
      term: 'EMI (Equated Monthly Installment)',
      category: 'Personal Finance',
      definition: 'A fixed monthly payment made by a borrower to a lender on a specified date each calendar month, comprising both principal repayment and interest charges.',
      example: 'Paying a fixed monthly installment over 60 months to amortize an education or home loan.',
    },
    {
      id: 'gl_7',
      term: 'ETF (Exchange-Traded Fund)',
      category: 'Financial Markets',
      definition: 'A pooled investment security that tracks an underlying index, sector, or commodity and can be bought or sold on a stock exchange throughout the trading day like a regular share.',
      example: 'Purchasing a Nifty 50 ETF on the secondary exchange during market hours.',
    },
    {
      id: 'gl_8',
      term: 'Inflation',
      category: 'Financial Literacy',
      definition: 'The sustained rate at which the general level of prices for goods and services rises, resulting in a decline in the purchasing power of currency over time.',
      example: 'At 6% annual inflation, a basket of goods costing ₹10,000 today will cost ₹17,908 in 10 years.',
    },
    {
      id: 'gl_9',
      term: 'Liquidity',
      category: 'Financial Markets',
      definition: 'The ease and speed with which an asset can be converted into ready cash without affecting its market price.',
      example: 'Bank savings deposits and overnight money-market funds have high liquidity compared to physical real estate.',
    },
    {
      id: 'gl_10',
      term: 'Primary vs. Secondary Market',
      category: 'Financial Markets',
      definition: 'The primary market is where securities are created and issued for the first time (such as an IPO); the secondary market is where those securities are subsequently traded among investors.',
      example: 'A company raises capital via an IPO in the primary market, after which its shares trade daily on the stock exchange.',
    },
    {
      id: 'gl_11',
      term: 'SIP (Systematic Investment Plan)',
      category: 'Investing Fundamentals',
      definition: 'A disciplined method of investing a fixed amount regularly (typically monthly) into a mutual fund scheme, benefiting from rupee-cost averaging and long-term compounding.',
      example: 'Investing ₹5,000 on the 5th of every month into a diversified index mutual fund.',
    },
    {
      id: 'gl_12',
      term: 'Working Capital',
      category: 'Business and Economics',
      definition: 'The difference between a company’s current assets (cash, accounts receivable, inventory) and its current liabilities (accounts payable, short-term debt), measuring short-term operational liquidity.',
      example: 'Positive working capital ensures a business can pay suppliers and payroll on schedule.',
    },
  ];

  const dictSeed = createInitialDictionarySeed(now);

  return {
    branding: {
      brandName: 'CoinEdu',
      domain: 'coinedu.in',
      positioning: 'Financial Dictionary & Learning Platform',
      primarySupportEmail: 'support@coinedu.in',
      liveClassesConfigured: false,
      cryptoPhaseEnabled: false,
    },
    user_roles,
    users: [], // Zero fake student accounts; administrators are bootstrapped via secure server-side setup
    administrator_permissions: [],
    course_categories,
    courses,
    chapters,
    learning_content,
    course_enrolments: [],
    quizzes,
    quiz_questions,
    quiz_answers,
    quiz_attempts: [],
    flashcards,
    student_progress: [],
    saved_courses: [],
    saved_resources: [],
    educational_resources,
    glossary_terms,
    learning_events: [], // Configurable by admin; no invented schedules
    activity_logs: [],
    community_posts: [],
    community_reports: [],
    flashcard_mastery: [],
    revoked_tokens: [],
    password_reset_tokens: [],
    password_reset_requests: [],
    subjects: dictSeed.subjects,
    term_categories: dictSeed.term_categories,
    financial_terms: dictSeed.financial_terms,
    saved_terms: [],
    term_search_history: [],
    recently_viewed_terms: [],
    assessment_questions: dictSeed.assessment_questions,
    test_attempts: [],
    term_mastery_records: [],
    achievements: dictSeed.achievements,
    student_achievements: [],
    specialist_applications: [],
    specialist_contributions: [],
    contact_submissions: [],
    platform_settings: dictSeed.platform_settings,
  };
}

class RelationalDatabaseEngine {
  private state: RelationalDatabaseState;

  constructor() {
    this.state = this.loadOrSeed();
    setTokenRevocationPersistence({
      isRevoked: (signature) => this.isTokenSignatureRevoked(signature),
      revoke: (signature, expiresAtIso) => this.recordRevokedToken(signature, expiresAtIso),
    });
  }

  private normalizeState(parsed: RelationalDatabaseState): RelationalDatabaseState {
    if (!Array.isArray(parsed.community_posts)) {
      parsed.community_posts = [];
    }
    if (!Array.isArray(parsed.community_reports)) {
      parsed.community_reports = [];
    }
    if (!Array.isArray(parsed.flashcard_mastery)) {
      parsed.flashcard_mastery = [];
    }
    if (!Array.isArray(parsed.revoked_tokens)) {
      parsed.revoked_tokens = [];
    }
    if (!Array.isArray(parsed.password_reset_tokens)) {
      parsed.password_reset_tokens = [];
    }
    if (!Array.isArray(parsed.password_reset_requests)) {
      parsed.password_reset_requests = [];
    }
    if (!Array.isArray(parsed.educational_resources)) {
      parsed.educational_resources = [];
    }
    if (!Array.isArray(parsed.glossary_terms)) {
      parsed.glossary_terms = [];
    }
    if (!Array.isArray(parsed.learning_events)) {
      parsed.learning_events = [];
    }
    // Non-destructively remove only the legacy Google sample video URL placeholder
    if (Array.isArray(parsed.learning_content)) {
      parsed.learning_content = parsed.learning_content.map((item) =>
        item.mediaUrl === LEGACY_SAMPLE_VIDEO_URL ? { ...item, mediaUrl: '' } : item
      );
    }
    // Prune expired revoked tokens on load
    const nowMs = Date.now();
    parsed.revoked_tokens = parsed.revoked_tokens.filter(
      (rt) => new Date(rt.expiresAt).getTime() > nowMs
    );
    parsed.community_posts = parsed.community_posts.map((post) => ({
      ...post,
      authorUsername: post.authorUsername ?? null,
      targetUsername: post.targetUsername ?? null,
      reportsCount: typeof post.reportsCount === 'number' ? post.reportsCount : 0,
      replies: Array.isArray(post.replies)
        ? post.replies.map((r) => ({
            ...r,
            authorUsername: r.authorUsername ?? null,
          }))
        : [],
    }));
    const dictFallback = createInitialDictionarySeed(new Date().toISOString());
    if (!Array.isArray(parsed.subjects) || parsed.subjects.length === 0) {
      parsed.subjects = dictFallback.subjects;
    }
    if (!Array.isArray(parsed.term_categories) || parsed.term_categories.length === 0) {
      parsed.term_categories = dictFallback.term_categories;
    }
    if (!Array.isArray(parsed.financial_terms) || parsed.financial_terms.length === 0) {
      parsed.financial_terms = dictFallback.financial_terms;
    }
    if (!Array.isArray(parsed.saved_terms)) {
      parsed.saved_terms = [];
    }
    if (!Array.isArray(parsed.term_search_history)) {
      parsed.term_search_history = [];
    }
    if (!Array.isArray(parsed.recently_viewed_terms)) {
      parsed.recently_viewed_terms = [];
    }
    if (!Array.isArray(parsed.assessment_questions) || parsed.assessment_questions.length === 0) {
      parsed.assessment_questions = dictFallback.assessment_questions;
    }
    if (!Array.isArray(parsed.test_attempts)) {
      parsed.test_attempts = [];
    }
    if (!Array.isArray(parsed.term_mastery_records)) {
      parsed.term_mastery_records = [];
    }
    if (!Array.isArray(parsed.achievements) || parsed.achievements.length === 0) {
      parsed.achievements = dictFallback.achievements;
    }
    if (!Array.isArray(parsed.student_achievements)) {
      parsed.student_achievements = [];
    }
    if (!Array.isArray(parsed.specialist_applications)) {
      parsed.specialist_applications = [];
    }
    if (!Array.isArray(parsed.specialist_contributions)) {
      parsed.specialist_contributions = [];
    }
    if (!Array.isArray(parsed.contact_submissions)) {
      parsed.contact_submissions = [];
    }
    if (!parsed.platform_settings || typeof parsed.platform_settings !== 'object') {
      parsed.platform_settings = dictFallback.platform_settings;
    }
    return parsed;
  }

  private shouldPersistLocalFile(): boolean {
    if (process.env.COINEDU_TEST_DATA_DIR) {
      return true;
    }
    if (process.env.NODE_ENV === 'production') {
      return false;
    }
    if (process.env.PERSIST_LOCAL_JSON === 'true') {
      return true;
    }
    return fs.existsSync(DB_FILE);
  }

  private loadOrSeed(): RelationalDatabaseState {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf8');
        const parsed = JSON.parse(raw) as RelationalDatabaseState;
        if (parsed && Array.isArray(parsed.course_categories) && Array.isArray(parsed.courses)) {
          return this.normalizeState(parsed);
        }
      }
    } catch (err) {
      console.error('Database load warning, initializing clean relational store:', err);
    }
    const seeded = createInitialSeedState();
    if (this.shouldPersistLocalFile()) {
      this.persistLocal(seeded);
    }
    return seeded;
  }

  public async initialize(): Promise<void> {
    const pgState = await pgAdapter.initialize(this.state);
    if (pgState && Array.isArray(pgState.course_categories) && Array.isArray(pgState.courses)) {
      this.state = this.normalizeState(pgState);
      if (this.shouldPersistLocalFile()) {
        this.persistLocal(this.state);
      }
    }
  }

  public async syncFromPostgresIfStale(): Promise<void> {
    if (!pgAdapter.isEnabled()) return;
    const newer = await pgAdapter.fetchLatestIfNewer();
    if (newer && Array.isArray(newer.course_categories) && Array.isArray(newer.courses)) {
      this.state = this.normalizeState(newer);
    }
  }

  public async getDatabaseHealth(): Promise<{
    provider: 'postgresql' | 'local-fallback';
    connected: boolean;
    configured: boolean;
  }> {
    return pgAdapter.healthCheck();
  }

  public async shutdown(): Promise<void> {
    await pgAdapter.flushAndClose();
  }

  private persistLocal(nextState = this.state): void {
    if (!this.shouldPersistLocalFile()) {
      return;
    }
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const tempFile = `${DB_FILE}.tmp`;
      fs.writeFileSync(tempFile, JSON.stringify(nextState, null, 2), 'utf8');
      fs.renameSync(tempFile, DB_FILE);
    } catch (err) {
      if (!pgAdapter.isEnabled()) {
        console.error('Failed to persist local relational store:', err);
      }
    }
  }

  private persist(nextState = this.state): void {
    this.persistLocal(nextState);
    pgAdapter.enqueuePersist(nextState);
  }

  public getState(): RelationalDatabaseState {
    return this.state;
  }

  public save(): void {
    this.persist();
  }

  /**
   * Persists changes locally (in dev) and awaits the PostgreSQL transaction commit
   * before resolving, preventing lost writes on Passenger restarts.
   */
  public async saveAsync(): Promise<void> {
    this.persistLocal(this.state);
    if (pgAdapter.isEnabled()) {
      await pgAdapter.persistNow(this.state);
    }
  }

  public recordRevokedToken(signature: string, expiresAtIso: string): void {
    const nowMs = Date.now();
    this.state.revoked_tokens = (this.state.revoked_tokens || []).filter(
      (rt) => new Date(rt.expiresAt).getTime() > nowMs && rt.signature !== signature
    );
    this.state.revoked_tokens.push({ signature, expiresAt: expiresAtIso });
  }

  public isTokenSignatureRevoked(signature: string): boolean {
    const nowMs = Date.now();
    return (this.state.revoked_tokens || []).some(
      (rt) => rt.signature === signature && new Date(rt.expiresAt).getTime() > nowMs
    );
  }

  public generateId(prefix: string): string {
    return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
  }

  public isUsernameAvailable(normalizedUsername: string, excludeUserId?: string): boolean {
    const target = normalizedUsername.trim().toLowerCase();
    if (!target) return false;
    return !this.state.users.some(
      (u) =>
        u.id !== excludeUserId &&
        typeof u.username === 'string' &&
        u.username.trim().toLowerCase() === target
    );
  }

  public toSafeUser(user: UserRecord): SafeUser {
    const permissions = this.state.administrator_permissions.find((p) => p.userId === user.id);
    const hasName = Boolean(user.fullName && user.fullName.trim().length >= 2);
    const hasUsername = Boolean(user.username && user.username.trim().length >= 3);
    const profileCompleted =
      user.roleName === 'ADMIN' || user.roleName === 'SUPER_ADMIN'
        ? hasName && user.profileCompleted !== false
        : hasName && hasUsername && user.profileCompleted !== false;

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      username: user.username ?? null,
      profileCompleted,
      hasGoogleLinked: Boolean(user.googleSub),
      roleId: user.roleId,
      roleName: user.roleName,
      isActive: user.isActive,
      bio: user.bio,
      profilePictureUrl: user.profilePictureUrl || '',
      phone: user.phone || '',
      college: user.college || '',
      courseOfStudy: user.courseOfStudy || '',
      yearOfStudy: user.yearOfStudy || '',
      isSpecialist: Boolean(user.isSpecialist),
      specialistApprovedAt: user.specialistApprovedAt ?? null,
      specialistBio: user.specialistBio || '',
      lastActiveAt: user.lastActiveAt || user.updatedAt,
      createdAt: user.createdAt,
      permissions,
    };
  }

  public hasAnyAdministrator(): boolean {
    return this.state.users.some((u) => u.roleName === 'ADMIN' || u.roleName === 'SUPER_ADMIN');
  }

  public hasAnySuperAdmin(): boolean {
    return this.state.users.some((u) => u.roleName === 'SUPER_ADMIN' && u.isActive);
  }

  public getAdminPermissions(userId: string): AdministratorPermission | undefined {
    return this.state.administrator_permissions.find((p) => p.userId === userId);
  }

  public deleteQuizCascade(quizId: string): Quiz | null {
    const existing = this.state.quizzes.find((q) => q.id === quizId) || null;
    if (!existing) return null;
    const questionIds = new Set(
      this.state.quiz_questions.filter((q) => q.quizId === quizId).map((q) => q.id)
    );
    this.state.quizzes = this.state.quizzes.filter((q) => q.id !== quizId);
    this.state.quiz_questions = this.state.quiz_questions.filter((q) => q.quizId !== quizId);
    this.state.quiz_answers = this.state.quiz_answers.filter((a) => !questionIds.has(a.questionId));
    this.state.quiz_attempts = this.state.quiz_attempts.filter((a) => a.quizId !== quizId);
    return existing;
  }

  public deleteChapterCascade(chapterId: string): Chapter | null {
    const existing = this.state.chapters.find((ch) => ch.id === chapterId) || null;
    if (!existing) return null;
    const removedContentIds = new Set(
      this.state.learning_content.filter((c) => c.chapterId === chapterId).map((c) => c.id)
    );
    this.state.chapters = this.state.chapters.filter((ch) => ch.id !== chapterId);
    this.state.learning_content = this.state.learning_content.filter((c) => c.chapterId !== chapterId);
    this.state.student_progress = this.state.student_progress.filter(
      (p) => !removedContentIds.has(p.contentId)
    );
    this.state.quizzes = this.state.quizzes.map((q) =>
      q.chapterId === chapterId ? { ...q, chapterId: null } : q
    );
    return existing;
  }

  public deleteCourseCascade(courseId: string): Course | null {
    const existing = this.state.courses.find((c) => c.id === courseId) || null;
    if (!existing) return null;
    const quizIds = this.state.quizzes.filter((q) => q.courseId === courseId).map((q) => q.id);
    for (const qId of quizIds) {
      this.deleteQuizCascade(qId);
    }
    const flashcardIds = new Set(
      this.state.flashcards.filter((f) => f.courseId === courseId).map((f) => f.id)
    );
    this.state.courses = this.state.courses.filter((c) => c.id !== courseId);
    this.state.chapters = this.state.chapters.filter((ch) => ch.courseId !== courseId);
    this.state.learning_content = this.state.learning_content.filter((lc) => lc.courseId !== courseId);
    this.state.course_enrolments = this.state.course_enrolments.filter((e) => e.courseId !== courseId);
    this.state.flashcards = this.state.flashcards.filter((f) => f.courseId !== courseId);
    this.state.flashcard_mastery = (this.state.flashcard_mastery || []).filter(
      (fm) => fm.courseId !== courseId && !flashcardIds.has(fm.flashcardId)
    );
    this.state.student_progress = this.state.student_progress.filter((p) => p.courseId !== courseId);
    this.state.saved_courses = this.state.saved_courses.filter((sc) => sc.courseId !== courseId);
    this.state.community_posts = (this.state.community_posts || []).map((post) =>
      post.courseId === courseId ? { ...post, courseId: null, courseTitle: null } : post
    );
    return existing;
  }

  public logActivity(params: {
    actorUserId: string | null;
    actorEmail: string;
    actorRole: string;
    action: string;
    entityType: string;
    entityId: string;
    details: string;
  }): ActivityLog {
    const entry: ActivityLog = {
      id: this.generateId('log'),
      actorUserId: params.actorUserId,
      actorEmail: params.actorEmail,
      actorRole: params.actorRole,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      details: params.details,
      createdAt: new Date().toISOString(),
    };
    this.state.activity_logs.unshift(entry);
    if (this.state.activity_logs.length > 500) {
      this.state.activity_logs = this.state.activity_logs.slice(0, 500);
    }
    return entry;
  }

  public getHydratedQuizzesForCourse(courseId: string, includeCorrectAnswers: boolean): Quiz[] {
    const courseQuizzes = this.state.quizzes.filter((q) => q.courseId === courseId);
    return courseQuizzes.map((quiz) => {
      const questions = this.state.quiz_questions
        .filter((qq) => qq.quizId === quiz.id)
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((qq) => {
          const answers = this.state.quiz_answers
            .filter((qa) => qa.questionId === qq.id)
            .sort((a, b) => a.displayOrder - b.displayOrder)
            .map((qa) => ({
              ...qa,
              isCorrect: includeCorrectAnswers ? qa.isCorrect : false,
            }));
          return {
            ...qq,
            answers,
          };
        });
      return {
        ...quiz,
        questions,
      };
    });
  }
}

export const dbEngine = new RelationalDatabaseEngine();
