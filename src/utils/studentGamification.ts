export interface DailyChallengeItem {
  id: string;
  topic: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  coinReward: number;
}

export interface FinancialPlayChallenge {
  id: string;
  title: string;
  category: string;
  difficulty: 'Starter' | 'Builder' | 'Pro';
  durationLabel: string;
  coinReward: number;
  scenario: string;
  question: string;
  options: {
    label: string;
    detail: string;
  }[];
  correctIndex: number;
  takeaway: string;
}

export interface StudentGamificationRecord {
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null; // YYYY-MM-DD
  completedDailyDates: string[]; // YYYY-MM-DD
  completedChallengeIds: string[];
  bonusCoins: number;
}

export interface StudentLevelInfo {
  level: number;
  title: string;
  currentCoins: number;
  nextLevelCoins: number;
  progressPercent: number;
}

export interface StudentAchievement {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  iconKey: 'flame' | 'coins' | 'trophy' | 'shield' | 'book' | 'target' | 'sparkles' | 'award';
}

export interface GamificationMetricsInput {
  completedLessonsCount: number;
  completedCoursesCount: number;
  enrolledCoursesCount: number;
  passedQuizzesCount: number;
  totalQuizAttempts: number;
  bestQuizScore: number;
}

const STORAGE_PREFIX = 'coinedu_student_gamification_v1_';

export const DAILY_CHALLENGES: DailyChallengeItem[] = [
  {
    id: 'dc_upi_pin',
    topic: 'Digital Payment Safety',
    prompt:
      'Someone buys your old textbook online and sends a UPI "Collect Request" asking you to enter your UPI PIN to receive ₹650. What should you do?',
    options: [
      'Enter your UPI PIN to receive the money faster',
      'Decline immediately — you never enter a UPI PIN to receive money',
      'Share your PIN only after checking their profile photo',
      'Accept the request and ask for a refund if it fails',
    ],
    correctIndex: 1,
    explanation:
      'In UPI, your PIN is ONLY needed to send money out of your account. Entering a PIN on a collect request debits your account.',
    coinReward: 25,
  },
  {
    id: 'dc_503020',
    topic: 'Smart Budgeting',
    prompt:
      'You earn ₹10,000 from a part-time college internship. Following the 50/30/20 rule, how much is set aside for savings and investing?',
    options: ['₹5,000', '₹3,000', '₹2,000', '₹1,000'],
    correctIndex: 2,
    explanation:
      'The 50/30/20 framework allocates 50% to needs, 30% to wants, and 20% (₹2,000 of ₹10,000) to savings and investments.',
    coinReward: 25,
  },
  {
    id: 'dc_compounding_start',
    topic: 'Power of Compounding',
    prompt:
      'Why does starting a ₹1,000 monthly SIP at age 18 usually beat starting a ₹2,000 monthly SIP at age 30?',
    options: [
      'Banks pay higher fixed interest rates to teenagers',
      'Extra years let returns earn returns exponentially',
      'Smaller SIPs avoid all market ups and downs',
      'Inflation only affects people after age 30',
    ],
    correctIndex: 1,
    explanation:
      'Time is the strongest multiplier in compounding. Even smaller amounts invested early grow dramatically over extra decades.',
    coinReward: 25,
  },
  {
    id: 'dc_credit_minimum',
    topic: 'Credit Health',
    prompt:
      'If you only pay the "Minimum Amount Due" on a credit card bill every month, what actually happens?',
    options: [
      'The rest of the bill is waived automatically',
      'Your credit score hits 900 immediately',
      'High interest (often 36%–42% p.a.) is charged on the remaining balance',
      'You receive cashback on the unpaid balance',
    ],
    correctIndex: 2,
    explanation:
      'Paying only the minimum avoids a late fee, but the unpaid balance accrues very steep interest every single day until cleared.',
    coinReward: 25,
  },
  {
    id: 'dc_inflation_cash',
    topic: 'Inflation Reality',
    prompt:
      'If annual inflation is 6% and your cash sits in a drawer earning 0%, what happens to your purchasing power over 5 years?',
    options: [
      'It stays identical because the ₹ note value did not change',
      'It grows by 6% every year',
      'It silently shrinks because everyday prices rise',
      'It doubles automatically',
    ],
    correctIndex: 2,
    explanation:
      'Inflation reduces what each rupee can buy. Keeping long-term savings idle in cash loses real purchasing power every year.',
    coinReward: 25,
  },
  {
    id: 'dc_emergency_fund',
    topic: 'Emergency Buffer',
    prompt:
      'Where should an emergency fund ideally be kept so it is safe and quick to access?',
    options: [
      'Volatile small-cap stocks or meme coins',
      'A liquid savings account, sweep FD, or liquid fund',
      'A 5-year locked-in scheme with heavy exit penalties',
      'Lent to a friend promising double returns',
    ],
    correctIndex: 1,
    explanation:
      'Emergency money needs safety and instant liquidity — not high volatility or long lock-in periods.',
    coinReward: 25,
  },
  {
    id: 'dc_diversification',
    topic: 'Risk Management',
    prompt:
      'Putting all your savings into one hyped stock because a social media reel promised 10x returns violates which core principle?',
    options: ['Liquidity', 'Diversification', 'Tax deduction', 'Amortization'],
    correctIndex: 1,
    explanation:
      'Diversification spreads risk across multiple assets so one bad outcome never wipes out your entire portfolio.',
    coinReward: 25,
  },
];

export const FINANCIAL_PLAY_CHALLENGES: FinancialPlayChallenge[] = [
  {
    id: 'play_first_stipend',
    title: 'First Internship Stipend Split',
    category: 'Budgeting',
    difficulty: 'Starter',
    durationLabel: '2 min',
    coinReward: 35,
    scenario:
      'You just received your very first ₹15,000 internship stipend. Your monthly commute and lunch cost ₹5,500, and you have ₹0 in emergency savings.',
    question: 'What is the smartest first move before buying new headphones worth ₹6,000?',
    options: [
      {
        label: 'Pay yourself first: park ₹4,500 into an emergency buffer',
        detail: 'Cover ₹5,500 needs, save ₹4,500, and save for the headphones over 2 months.',
      },
      {
        label: 'Buy the ₹6,000 headphones on a 0% EMI immediately',
        detail: 'Commit future stipends even though the internship lasts only 3 months.',
      },
      {
        label: 'Put the full ₹15,000 into a high-risk intraday trade',
        detail: 'Try to double your stipend before the weekend.',
      },
    ],
    correctIndex: 0,
    takeaway:
      'Building a small liquid safety buffer first keeps you debt-free and gives you guilt-free room for wants right after.',
  },
  {
    id: 'play_scam_radar',
    title: 'Spot the "Guaranteed 40% Monthly" Pitch',
    category: 'Scam Awareness',
    difficulty: 'Starter',
    durationLabel: '2 min',
    coinReward: 35,
    scenario:
      'A Telegram group claims their "AI trading bot" delivers a guaranteed 40% return every month with zero risk—if you deposit ₹5,000 today before seats close.',
    question: 'Which red-flag combination proves this is a classic financial fraud?',
    options: [
      {
        label: 'Guaranteed extreme returns + zero risk + artificial urgency',
        detail: 'No legitimate regulated investment can guarantee 40% monthly returns.',
      },
      {
        label: 'The minimum investment is ₹5,000',
        detail: 'Small starting amounts alone are not a scam indicator.',
      },
      {
        label: 'They use a mobile messaging app',
        detail: 'Messaging apps can be used by legitimate communities too.',
      },
    ],
    correctIndex: 0,
    takeaway:
      'High guaranteed returns + zero risk + countdown pressure is the universal signature of Ponzi and advance-fee scams.',
  },
  {
    id: 'play_compound_race',
    title: 'The Early Compounder Test',
    category: 'Investing',
    difficulty: 'Builder',
    durationLabel: '3 min',
    coinReward: 40,
    scenario:
      'Aarav invests ₹2,000/month in an index fund SIP from age 19 to 29 (10 years, ₹2.4L total) and then stops adding money, letting it compound at 12% p.a. until age 49.',
    question: 'Why does Aarav build substantial wealth even after stopping contributions at 29?',
    options: [
      {
        label: 'His invested corpus keeps compounding untouched for 20 more years',
        detail: 'Growth compounds on both principal and accumulated returns every year.',
      },
      {
        label: 'Index funds automatically pay a 12% monthly cash bonus',
        detail: 'Equity returns fluctuate and are not fixed monthly payouts.',
      },
      {
        label: 'Stopping a SIP locks in zero market volatility forever',
        detail: 'Markets still fluctuate, though long horizons smooth volatility.',
      },
    ],
    correctIndex: 0,
    takeaway:
      'Starting early lets compounding do the heavy lifting—even modest student investments grow dramatically over decades.',
  },
  {
    id: 'play_emi_trap',
    title: 'Laptop Purchase: Save vs. High-Interest EMI',
    category: 'Smart Borrowing',
    difficulty: 'Builder',
    durationLabel: '3 min',
    coinReward: 40,
    scenario:
      'You need a ₹48,000 laptop for coding in 4 months. You already have ₹24,000 saved and can save ₹6,000/month. A store offers instant financing at 18% interest + ₹1,500 processing fee.',
    question: 'Which option minimizes your total cost without harming your studies?',
    options: [
      {
        label: 'Save ₹6,000/month for 4 months and buy outright for ₹48,000',
        detail: 'Zero interest, zero processing fee, and full ownership on day one.',
      },
      {
        label: 'Take the 18% EMI today so you keep ₹24,000 in cash for shopping',
        detail: 'You pay thousands extra in interest and fees.',
      },
      {
        label: 'Withdraw cash using a credit card ATM advance',
        detail: 'Cash advances charge instant fees plus ~40% annualized interest from day one.',
      },
    ],
    correctIndex: 0,
    takeaway:
      'When your timeline matches your savings rate, planned saving beats consumer debt every single time.',
  },
  {
    id: 'play_index_vs_hype',
    title: 'First ₹5,000 Portfolio Choice',
    category: 'Markets',
    difficulty: 'Pro',
    durationLabel: '3 min',
    coinReward: 45,
    scenario:
      'You have ₹5,000 you do not need for the next 7 years and want broad exposure to India’s top companies while learning how markets work.',
    question: 'Which approach best balances low cost, diversification, and simplicity for a beginner?',
    options: [
      {
        label: 'A low-cost broad market Index Fund (e.g., Nifty 50) via direct plan',
        detail: 'Instant diversification across 50 leading companies with a tiny expense ratio.',
      },
      {
        label: 'Buying weekly options contracts based on social media tips',
        detail: 'Most retail derivatives traders lose capital rapidly.',
      },
      {
        label: 'Putting all ₹5,000 into a single penny stock trading under ₹10',
        detail: 'Low share price does not mean a company is cheap or safe.',
      },
    ],
    correctIndex: 0,
    takeaway:
      'Broad, low-cost index funds give young investors instant diversification without requiring full-time stock picking.',
  },
  {
    id: 'play_net_worth',
    title: 'Assets vs. Liabilities Reality Check',
    category: 'Financial Literacy',
    difficulty: 'Pro',
    durationLabel: '2 min',
    coinReward: 45,
    scenario:
      'Riya has ₹30,000 in a savings account, ₹20,000 in mutual funds, and owes ₹15,000 on an education gadget EMI.',
    question: 'What is Riya’s true net worth right now?',
    options: [
      {
        label: '₹50,000',
        detail: 'Total assets only — this ignores the ₹15,000 EMI liability.',
      },
      {
        label: '₹35,000',
        detail: 'Total assets (₹50,000) minus total liabilities (₹15,000).',
      },
      {
        label: '₹65,000',
        detail: 'Adds liabilities to assets instead of subtracting what is owed.',
      },
      {
        label: '₹15,000',
        detail: 'This is only the liability amount, not Riya’s net worth.',
      },
    ],
    correctIndex: 1,
    takeaway:
      'Net Worth = Total Assets (₹30,000 + ₹20,000) − Total Liabilities (₹15,000) = ₹35,000.',
  },
];

export const LEVEL_TIERS: { level: number; title: string; minCoins: number }[] = [
  { level: 1, title: 'Money Starter', minCoins: 0 },
  { level: 2, title: 'Smart Saver', minCoins: 75 },
  { level: 3, title: 'Budget Builder', minCoins: 175 },
  { level: 4, title: 'Market Explorer', minCoins: 325 },
  { level: 5, title: 'Compounder', minCoins: 525 },
  { level: 6, title: 'Finance Strategist', minCoins: 800 },
  { level: 7, title: 'Wealth Architect', minCoins: 1200 },
];

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayDateKey(date: Date = new Date()): string {
  const prev = new Date(date.getTime());
  prev.setDate(prev.getDate() - 1);
  return getLocalDateKey(prev);
}

/**
 * Deterministic daily challenge selector based on calendar date (rotates smoothly every day).
 */
export function getDailyChallengeForDate(date: Date = new Date()): DailyChallengeItem {
  const dayNumber = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000
  );
  const idx = ((dayNumber % DAILY_CHALLENGES.length) + DAILY_CHALLENGES.length) % DAILY_CHALLENGES.length;
  return DAILY_CHALLENGES[idx];
}

export function createEmptyGamificationRecord(): StudentGamificationRecord {
  return {
    currentStreak: 0,
    longestStreak: 0,
    lastActiveDate: null,
    completedDailyDates: [],
    completedChallengeIds: [],
    bonusCoins: 0,
  };
}

export function loadStudentGamification(userId: string): StudentGamificationRecord {
  if (typeof window === 'undefined' || !userId) return createEmptyGamificationRecord();
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${userId}`);
    if (!raw) return createEmptyGamificationRecord();
    const parsed = JSON.parse(raw) as Partial<StudentGamificationRecord>;
    return {
      currentStreak: Number.isFinite(parsed.currentStreak) ? Math.max(0, Number(parsed.currentStreak)) : 0,
      longestStreak: Number.isFinite(parsed.longestStreak) ? Math.max(0, Number(parsed.longestStreak)) : 0,
      lastActiveDate: typeof parsed.lastActiveDate === 'string' ? parsed.lastActiveDate : null,
      completedDailyDates: Array.isArray(parsed.completedDailyDates)
        ? parsed.completedDailyDates.filter((d): d is string => typeof d === 'string')
        : [],
      completedChallengeIds: Array.isArray(parsed.completedChallengeIds)
        ? parsed.completedChallengeIds.filter((id): id is string => typeof id === 'string')
        : [],
      bonusCoins: Number.isFinite(parsed.bonusCoins) ? Math.max(0, Number(parsed.bonusCoins)) : 0,
    };
  } catch {
    return createEmptyGamificationRecord();
  }
}

export function saveStudentGamification(
  userId: string,
  record: StudentGamificationRecord
): StudentGamificationRecord {
  if (typeof window !== 'undefined' && userId) {
    try {
      window.localStorage.setItem(`${STORAGE_PREFIX}${userId}`, JSON.stringify(record));
    } catch {
      // Ignore storage quota restrictions
    }
  }
  return record;
}

/**
 * Computes effective streak for today without harsh punishment:
 * - Active today or yesterday preserves currentStreak
 * - Missed days reset display streak gently to 0 until next learning action
 */
export function getEffectiveStreak(
  record: StudentGamificationRecord,
  now: Date = new Date()
): number {
  if (!record.lastActiveDate || record.currentStreak <= 0) return 0;
  const today = getLocalDateKey(now);
  const yesterday = getYesterdayDateKey(now);
  if (record.lastActiveDate === today || record.lastActiveDate === yesterday) {
    return record.currentStreak;
  }
  return 0;
}

/**
 * Pure update for recording a learning activity on a given date (increments streak cleanly).
 */
export function recordLearningActivity(
  record: StudentGamificationRecord,
  now: Date = new Date()
): { next: StudentGamificationRecord; streakIncreased: boolean } {
  const today = getLocalDateKey(now);
  const yesterday = getYesterdayDateKey(now);

  if (record.lastActiveDate === today) {
    return { next: record, streakIncreased: false };
  }

  const nextStreak = record.lastActiveDate === yesterday ? record.currentStreak + 1 : 1;
  const next: StudentGamificationRecord = {
    ...record,
    currentStreak: nextStreak,
    longestStreak: Math.max(record.longestStreak, nextStreak),
    lastActiveDate: today,
  };
  return { next, streakIncreased: true };
}

export function completeDailyChallengeRecord(
  record: StudentGamificationRecord,
  coinReward: number,
  now: Date = new Date()
): { next: StudentGamificationRecord; newlyCompleted: boolean; streakIncreased: boolean } {
  const today = getLocalDateKey(now);
  if (record.completedDailyDates.includes(today)) {
    return { next: record, newlyCompleted: false, streakIncreased: false };
  }

  const activity = recordLearningActivity(record, now);
  const next: StudentGamificationRecord = {
    ...activity.next,
    completedDailyDates: [...activity.next.completedDailyDates, today],
    bonusCoins: activity.next.bonusCoins + Math.max(0, coinReward),
  };
  return { next, newlyCompleted: true, streakIncreased: activity.streakIncreased };
}

export function completePlayChallengeRecord(
  record: StudentGamificationRecord,
  challengeId: string,
  coinReward: number,
  now: Date = new Date()
): { next: StudentGamificationRecord; newlyCompleted: boolean; streakIncreased: boolean } {
  const activity = recordLearningActivity(record, now);
  if (record.completedChallengeIds.includes(challengeId)) {
    return { next: activity.next, newlyCompleted: false, streakIncreased: activity.streakIncreased };
  }

  const next: StudentGamificationRecord = {
    ...activity.next,
    completedChallengeIds: [...activity.next.completedChallengeIds, challengeId],
    bonusCoins: activity.next.bonusCoins + Math.max(0, coinReward),
  };
  return { next, newlyCompleted: true, streakIncreased: activity.streakIncreased };
}

export function computeTotalCoins(
  metrics: GamificationMetricsInput,
  record: StudentGamificationRecord
): number {
  const fromLessons = Math.max(0, metrics.completedLessonsCount) * 15;
  const fromCourses = Math.max(0, metrics.completedCoursesCount) * 100;
  const fromQuizzes = Math.max(0, metrics.passedQuizzesCount) * 40;
  return fromLessons + fromCourses + fromQuizzes + Math.max(0, record.bonusCoins);
}

export function computeLevelInfo(totalCoins: number): StudentLevelInfo {
  const coins = Math.max(0, totalCoins);
  let activeTier = LEVEL_TIERS[0];
  let nextTier = LEVEL_TIERS[1] || LEVEL_TIERS[0];

  for (let i = 0; i < LEVEL_TIERS.length; i++) {
    if (coins >= LEVEL_TIERS[i].minCoins) {
      activeTier = LEVEL_TIERS[i];
      nextTier = LEVEL_TIERS[i + 1] || LEVEL_TIERS[i];
    }
  }

  if (activeTier.level === nextTier.level) {
    return {
      level: activeTier.level,
      title: activeTier.title,
      currentCoins: coins,
      nextLevelCoins: activeTier.minCoins,
      progressPercent: 100,
    };
  }

  const span = Math.max(1, nextTier.minCoins - activeTier.minCoins);
  const progressPercent = Math.min(
    100,
    Math.max(0, Math.round(((coins - activeTier.minCoins) / span) * 100))
  );

  return {
    level: activeTier.level,
    title: activeTier.title,
    currentCoins: coins,
    nextLevelCoins: nextTier.minCoins,
    progressPercent,
  };
}

export function computeStudentAchievements(
  metrics: GamificationMetricsInput,
  record: StudentGamificationRecord
): StudentAchievement[] {
  const totalCoins = computeTotalCoins(metrics, record);
  return [
    {
      id: 'first_lesson',
      title: 'First Step',
      description: 'Complete your first structured financial lesson.',
      unlocked: metrics.completedLessonsCount >= 1,
      iconKey: 'book',
    },
    {
      id: 'daily_challenger',
      title: 'Daily Thinker',
      description: 'Complete a Daily Learning Challenge.',
      unlocked: record.completedDailyDates.length >= 1,
      iconKey: 'target',
    },
    {
      id: 'quiz_ace',
      title: 'Quiz Ace',
      description: 'Score 80% or higher on a course quiz.',
      unlocked: metrics.bestQuizScore >= 80,
      iconKey: 'award',
    },
    {
      id: 'streak_3',
      title: 'Momentum Builder',
      description: 'Reach a 3-day learning streak.',
      unlocked: record.longestStreak >= 3,
      iconKey: 'flame',
    },
    {
      id: 'scam_shield',
      title: 'Scam Shield',
      description: 'Beat the "Spot the Guaranteed Pitch" challenge in Play.',
      unlocked: record.completedChallengeIds.includes('play_scam_radar'),
      iconKey: 'shield',
    },
    {
      id: 'coin_collector',
      title: 'Coin Collector',
      description: 'Earn 100 or more CoinEdu Coins.',
      unlocked: totalCoins >= 100,
      iconKey: 'coins',
    },
    {
      id: 'challenge_master',
      title: 'Decision Maker',
      description: 'Complete 3 interactive financial challenges in Play.',
      unlocked: record.completedChallengeIds.length >= 3,
      iconKey: 'sparkles',
    },
    {
      id: 'course_finisher',
      title: 'Course Finisher',
      description: 'Finish 100% of lessons in any CoinEdu course.',
      unlocked: metrics.completedCoursesCount >= 1,
      iconKey: 'trophy',
    },
  ];
}
