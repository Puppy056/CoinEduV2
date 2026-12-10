export interface PublicTopic {
  id: string;
  title: string;
  shortDescription: string;
  exampleConcept: string;
  keywords: string[];
  accent: 'cyan' | 'amber' | 'emerald' | 'indigo' | 'violet' | 'sky';
}

export interface PublicChallengeOption {
  label: string;
  text: string;
}

export interface PublicChallenge {
  id: string;
  topicId: string;
  topicLabel: string;
  durationLabel: string;
  title: string;
  scenario: string;
  options: PublicChallengeOption[];
  correctIndex: number;
  explanation: string;
  takeaway: string;
  rewardPreview: string;
}

export interface PublicChallengeEvaluation {
  valid: boolean;
  isCorrect: boolean;
  correctIndex: number;
  selectedIndex: number;
  explanation: string;
  takeaway: string;
  rewardPreview: string;
}

export const PUBLIC_TOPICS: PublicTopic[] = [
  {
    id: 'money-banking',
    title: 'Money & Banking',
    shortDescription: 'How accounts, UPI, interest rates, and inflation shape everyday money.',
    exampleConcept: 'Real vs. nominal savings',
    keywords: ['money', 'bank', 'banking', 'personal finance', 'budget', 'upi', 'inflation', 'savings', 'literacy'],
    accent: 'cyan',
  },
  {
    id: 'business-accounting',
    title: 'Business & Accounting',
    shortDescription: 'Revenue, profit margins, cash flow, and how real companies work.',
    exampleConcept: 'Profit vs. cash flow',
    keywords: ['business', 'accounting', 'revenue', 'margin', 'startup', 'balance sheet', 'entrepreneur', 'commerce'],
    accent: 'indigo',
  },
  {
    id: 'loans-interest',
    title: 'Loans & Interest',
    shortDescription: 'Understand EMIs, credit scores, and how to spot hidden borrowing costs.',
    exampleConcept: 'How EMI interest is front-loaded',
    keywords: ['loan', 'loans', 'interest', 'emi', 'credit', 'debt', 'borrow', 'card'],
    accent: 'amber',
  },
  {
    id: 'taxes-government',
    title: 'Taxes & Government Finance',
    shortDescription: 'Income tax slabs, GST, and how public budgets influence prices.',
    exampleConcept: 'Why GST shows up on bills',
    keywords: ['tax', 'taxes', 'gst', 'government', 'economics', 'economy', 'policy', 'fiscal', 'budget'],
    accent: 'emerald',
  },
  {
    id: 'saving-investing',
    title: 'Saving & Investing',
    shortDescription: 'Emergency funds, SIPs, compounding, and balancing risk with reward.',
    exampleConcept: 'Time in the market vs. timing',
    keywords: ['saving', 'investing', 'investment', 'sip', 'compound', 'mutual fund', 'wealth', 'portfolio', 'crypto', 'blockchain', 'bitcoin'],
    accent: 'sky',
  },
  {
    id: 'financial-markets',
    title: 'Financial Markets',
    shortDescription: 'How stock exchanges, index funds, bonds, and digital assets move.',
    exampleConcept: 'How stock prices are set',
    keywords: ['market', 'markets', 'stock', 'stocks', 'equity', 'bond', 'index', 'trading', 'exchange', 'digital asset'],
    accent: 'violet',
  },
];

export const PUBLIC_CHALLENGES: PublicChallenge[] = [
  {
    id: 'beat-the-bank',
    topicId: 'money-banking',
    topicLabel: 'Money & Banking',
    durationLabel: '30 sec',
    title: 'Can you beat the bank?',
    scenario:
      'You keep ₹10,000 in a regular savings account earning 3% interest a year. Meanwhile, everyday prices (inflation) rise by 6% over the same year. After 12 months, what really happened to your money?',
    options: [
      { label: 'A', text: 'You are ₹300 richer in real purchasing power.' },
      { label: 'B', text: 'Your balance grew to ₹10,300, but it buys less than ₹10,000 did last year.' },
      { label: 'C', text: 'Inflation only affects physical cash, not money inside a bank.' },
    ],
    correctIndex: 1,
    explanation:
      'Your screen shows ₹10,300, but a basket of goods that cost ₹10,000 last year now costs ₹10,600. Because inflation (6%) outpaced bank interest (3%), your real purchasing power fell by roughly 3%.',
    takeaway: 'Real return = Interest earned (3%) − Inflation (6%) = −3% per year.',
    rewardPreview: '+25 Coins inside Student Portal',
  },
  {
    id: 'no-cost-emi',
    topicId: 'loans-interest',
    topicLabel: 'Loans & Interest',
    durationLabel: '30 sec',
    title: 'Is "No-Cost EMI" actually free?',
    scenario:
      'A ₹60,000 laptop offers a 6-month "0% No-Cost EMI" plan—or a ₹3,600 instant discount if you pay upfront. Which choice actually costs less?',
    options: [
      { label: 'A', text: 'Both cost the exact same because the EMI says 0%.' },
      { label: 'B', text: 'Paying upfront is cheaper—the "interest" is usually hidden inside the lost discount plus GST.' },
      { label: 'C', text: 'EMI is cheaper because banks waive all taxes on student gadgets.' },
    ],
    correctIndex: 1,
    explanation:
      'Most "No-Cost EMIs" remove the upfront discount to pay the bank’s interest behind the scenes—and you still pay 18% GST on the interest component plus any processing fee.',
    takeaway: 'Always compare total EMI outflow (including GST & fees) against the discounted cash price.',
    rewardPreview: '+25 Coins inside Student Portal',
  },
  {
    id: 'early-compounding',
    topicId: 'saving-investing',
    topicLabel: 'Saving & Investing',
    durationLabel: '30 sec',
    title: 'Who finishes ahead at age 35?',
    scenario:
      'Aarav invests ₹2,000/month starting at age 18 (17 years). Meera invests ₹4,000/month—double the amount—starting at age 27 (8 years). Both earn 12% yearly. Who ends up with more at 35?',
    options: [
      { label: 'A', text: 'Meera, because she invests twice as much every month.' },
      { label: 'B', text: 'They finish at almost the exact same total.' },
      { label: 'C', text: 'Aarav finishes well ahead—more than double Meera’s final corpus.' },
    ],
    correctIndex: 2,
    explanation:
      'Aarav puts in ₹4.08 lakh total and compounds it to ~₹13.2 lakh. Meera puts in ₹3.84 lakh—almost the same cash—yet ends near ~₹6.4 lakh because she missed 9 years of compounding.',
    takeaway: 'Starting small early beats trying to catch up with bigger deposits later.',
    rewardPreview: '+25 Coins inside Student Portal',
  },
];

export function evaluatePublicChallenge(
  challengeId: string,
  selectedIndex: number
): PublicChallengeEvaluation {
  const challenge = PUBLIC_CHALLENGES.find((item) => item.id === challengeId);
  if (!challenge || selectedIndex < 0 || selectedIndex >= challenge.options.length) {
    return {
      valid: false,
      isCorrect: false,
      correctIndex: -1,
      selectedIndex,
      explanation: '',
      takeaway: '',
      rewardPreview: '',
    };
  }

  return {
    valid: true,
    isCorrect: selectedIndex === challenge.correctIndex,
    correctIndex: challenge.correctIndex,
    selectedIndex,
    explanation: challenge.explanation,
    takeaway: challenge.takeaway,
    rewardPreview: challenge.rewardPreview,
  };
}

export function matchCourseToTopic(
  course: { title?: string; category?: string; description?: string },
  topicId: string
): boolean {
  if (!topicId || topicId === 'all') return true;
  const topic = PUBLIC_TOPICS.find((t) => t.id === topicId);
  if (!topic) return true;

  const haystack = `${course.title || ''} ${course.category || ''} ${course.description || ''}`.toLowerCase();
  return topic.keywords.some((kw) => haystack.includes(kw));
}

export interface MiniSipResult {
  invested: number;
  estimatedValue: number;
  gains: number;
}

export function calculateMiniSip(
  monthlyAmount: number,
  annualRatePercent: number,
  years: number
): MiniSipResult {
  const safeMonthly = Math.max(100, Math.min(100000, Number.isFinite(monthlyAmount) ? monthlyAmount : 1000));
  const safeYears = Math.max(1, Math.min(40, Number.isFinite(years) ? years : 10));
  const safeRate = Math.max(0, Math.min(30, Number.isFinite(annualRatePercent) ? annualRatePercent : 12));

  const months = Math.round(safeYears * 12);
  const invested = Math.round(safeMonthly * months);

  if (safeRate === 0) {
    return { invested, estimatedValue: invested, gains: 0 };
  }

  const r = safeRate / 12 / 100;
  const fv = safeMonthly * (((Math.pow(1 + r, months) - 1) / r) * (1 + r));
  const estimatedValue = Math.round(fv);
  return {
    invested,
    estimatedValue,
    gains: Math.max(0, estimatedValue - invested),
  };
}
