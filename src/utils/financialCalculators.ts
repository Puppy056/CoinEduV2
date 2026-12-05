/**
 * Mathematically rigorous financial calculators and learning assessment formulas for CoinEdu.
 * Note: All investment and return figures are educational estimates based on constant rate assumptions,
 * not guaranteed future results.
 */

export interface PercentageResult {
  percentOfValue: number;
  whatPercentIsAOfB: number;
  percentageChange: number;
}

export function calculatePercentage(part: number, whole: number, percent: number): PercentageResult {
  const safeWhole = whole === 0 ? 1 : whole;
  const safePart = part === 0 ? 1 : part;
  const percentOfValue = Number(((percent / 100) * whole).toFixed(2));
  const whatPercentIsAOfB = Number(((part / safeWhole) * 100).toFixed(2));
  const percentageChange = Number((((whole - part) / Math.abs(safePart)) * 100).toFixed(2));
  return {
    percentOfValue,
    whatPercentIsAOfB,
    percentageChange,
  };
}

export interface ProfitLossResult {
  costPrice: number;
  sellingPrice: number;
  quantity: number;
  totalCost: number;
  totalRevenue: number;
  netAmount: number;
  percentage: number;
  status: 'PROFIT' | 'LOSS' | 'BREAKEVEN';
}

export function calculateProfitLoss(costPrice: number, sellingPrice: number, quantity = 1): ProfitLossResult {
  const q = Math.max(1, quantity);
  const totalCost = Number((costPrice * q).toFixed(2));
  const totalRevenue = Number((sellingPrice * q).toFixed(2));
  const netAmount = Number((totalRevenue - totalCost).toFixed(2));
  const percentage = totalCost > 0 ? Number(((Math.abs(netAmount) / totalCost) * 100).toFixed(2)) : 0;
  const status = netAmount > 0 ? 'PROFIT' : netAmount < 0 ? 'LOSS' : 'BREAKEVEN';
  return {
    costPrice,
    sellingPrice,
    quantity: q,
    totalCost,
    totalRevenue,
    netAmount,
    percentage,
    status,
  };
}

export interface InterestYearlyPoint {
  year: number;
  principal: number;
  interest: number;
  totalAmount: number;
}

export interface SimpleInterestResult {
  principal: number;
  interestEarned: number;
  totalAmount: number;
  schedule: InterestYearlyPoint[];
}

export function calculateSimpleInterest(
  principal: number,
  annualRatePercent: number,
  years: number
): SimpleInterestResult {
  const p = Math.max(0, principal);
  const r = Math.max(0, annualRatePercent);
  const t = Math.max(0, years);
  const interestEarned = Number(((p * r * t) / 100).toFixed(2));
  const totalAmount = Number((p + interestEarned).toFixed(2));
  const schedule: InterestYearlyPoint[] = [];
  const wholeYears = Math.max(1, Math.ceil(t));
  for (let yr = 1; yr <= wholeYears; yr++) {
    const effectiveY = Math.min(yr, t);
    const interest = Number(((p * r * effectiveY) / 100).toFixed(2));
    schedule.push({
      year: yr,
      principal: p,
      interest,
      totalAmount: Number((p + interest).toFixed(2)),
    });
  }
  return {
    principal: p,
    interestEarned,
    totalAmount,
    schedule,
  };
}

export interface CompoundInterestResult {
  principal: number;
  interestEarned: number;
  totalAmount: number;
  effectiveAnnualYield: number;
  schedule: InterestYearlyPoint[];
}

export function calculateCompoundInterest(
  principal: number,
  annualRatePercent: number,
  years: number,
  compoundingFrequency = 12
): CompoundInterestResult {
  const p = Math.max(0, principal);
  const r = Math.max(0, annualRatePercent) / 100;
  const t = Math.max(0, years);
  const n = Math.max(1, compoundingFrequency);
  const totalAmount = Number((p * Math.pow(1 + r / n, n * t)).toFixed(2));
  const interestEarned = Number((totalAmount - p).toFixed(2));
  const effectiveAnnualYield = Number(((Math.pow(1 + r / n, n) - 1) * 100).toFixed(2));

  const schedule: InterestYearlyPoint[] = [];
  const wholeYears = Math.max(1, Math.ceil(t));
  for (let yr = 1; yr <= wholeYears; yr++) {
    const effectiveY = Math.min(yr, t);
    const amt = Number((p * Math.pow(1 + r / n, n * effectiveY)).toFixed(2));
    schedule.push({
      year: yr,
      principal: p,
      interest: Number((amt - p).toFixed(2)),
      totalAmount: amt,
    });
  }

  return {
    principal: p,
    interestEarned,
    totalAmount,
    effectiveAnnualYield,
    schedule,
  };
}

export interface EMIResult {
  monthlyEMI: number;
  principal: number;
  totalInterest: number;
  totalPayment: number;
  schedule: { year: number; principalPaid: number; interestPaid: number; remainingBalance: number }[];
}

export function calculateEMI(
  loanPrincipal: number,
  annualRatePercent: number,
  tenureMonths: number
): EMIResult {
  const p = Math.max(0, loanPrincipal);
  const n = Math.max(1, Math.round(tenureMonths));
  const monthlyRate = Math.max(0, annualRatePercent) / 12 / 100;

  if (monthlyRate === 0) {
    const emi = Number((p / n).toFixed(2));
    return {
      monthlyEMI: emi,
      principal: p,
      totalInterest: 0,
      totalPayment: p,
      schedule: [{ year: 1, principalPaid: p, interestPaid: 0, remainingBalance: 0 }],
    };
  }

  const factor = Math.pow(1 + monthlyRate, n);
  const emiRaw = (p * monthlyRate * factor) / (factor - 1);
  const monthlyEMI = Number(emiRaw.toFixed(2));
  const totalPayment = Number((emiRaw * n).toFixed(2));
  const totalInterest = Number((totalPayment - p).toFixed(2));

  let balance = p;
  let yearlyPrincipal = 0;
  let yearlyInterest = 0;
  const schedule: { year: number; principalPaid: number; interestPaid: number; remainingBalance: number }[] = [];

  for (let m = 1; m <= n; m++) {
    const interestForMonth = balance * monthlyRate;
    const principalForMonth = Math.min(balance, emiRaw - interestForMonth);
    balance = Math.max(0, balance - principalForMonth);
    yearlyPrincipal += principalForMonth;
    yearlyInterest += interestForMonth;

    if (m % 12 === 0 || m === n) {
      schedule.push({
        year: Math.ceil(m / 12),
        principalPaid: Number(yearlyPrincipal.toFixed(2)),
        interestPaid: Number(yearlyInterest.toFixed(2)),
        remainingBalance: Number(balance.toFixed(2)),
      });
      yearlyPrincipal = 0;
      yearlyInterest = 0;
    }
  }

  return {
    monthlyEMI,
    principal: p,
    totalInterest,
    totalPayment,
    schedule,
  };
}

export interface SIPResult {
  totalInvested: number;
  estimatedReturns: number;
  totalValue: number;
  schedule: InterestYearlyPoint[];
}

export function calculateSIP(
  monthlyInvestment: number,
  expectedAnnualReturnPercent: number,
  years: number
): SIPResult {
  const p = Math.max(0, monthlyInvestment);
  const t = Math.max(1, years);
  const months = Math.round(t * 12);
  const i = Math.max(0, expectedAnnualReturnPercent) / 12 / 100;
  const totalInvested = Number((p * months).toFixed(2));

  if (i === 0) {
    return {
      totalInvested,
      estimatedReturns: 0,
      totalValue: totalInvested,
      schedule: [{ year: 1, principal: totalInvested, interest: 0, totalAmount: totalInvested }],
    };
  }

  // Standard beginning-of-period SIP annuity due formula: M = P * (((1 + i)^n - 1) / i) * (1 + i)
  const totalValueRaw = p * ((Math.pow(1 + i, months) - 1) / i) * (1 + i);
  const totalValue = Number(totalValueRaw.toFixed(2));
  const estimatedReturns = Number((totalValue - totalInvested).toFixed(2));

  const schedule: InterestYearlyPoint[] = [];
  for (let yr = 1; yr <= Math.ceil(t); yr++) {
    const m = Math.min(months, yr * 12);
    const investedSoFar = Number((p * m).toFixed(2));
    const valSoFar = Number((p * ((Math.pow(1 + i, m) - 1) / i) * (1 + i)).toFixed(2));
    schedule.push({
      year: yr,
      principal: investedSoFar,
      interest: Number((valSoFar - investedSoFar).toFixed(2)),
      totalAmount: valSoFar,
    });
  }

  return {
    totalInvested,
    estimatedReturns,
    totalValue,
    schedule,
  };
}

export interface InvestmentReturnResult {
  initialInvestment: number;
  finalValue: number;
  netGain: number;
  absoluteReturnPercent: number;
  cagrPercent: number;
}

export function calculateInvestmentReturn(
  initialInvestment: number,
  finalValue: number,
  years: number
): InvestmentReturnResult {
  const init = Math.max(1, initialInvestment);
  const fin = Math.max(0, finalValue);
  const t = Math.max(0.1, years);
  const netGain = Number((fin - init).toFixed(2));
  const absoluteReturnPercent = Number(((netGain / init) * 100).toFixed(2));
  const cagrPercent = fin > 0 ? Number(((Math.pow(fin / init, 1 / t) - 1) * 100).toFixed(2)) : -100;

  return {
    initialInvestment: init,
    finalValue: fin,
    netGain,
    absoluteReturnPercent,
    cagrPercent,
  };
}

export interface SavingsGoalResult {
  targetAmount: number;
  requiredMonthlySaving: number;
  totalPrincipalContributed: number;
  projectedInterestEarned: number;
}

export function calculateSavingsGoal(
  targetAmount: number,
  annualReturnPercent: number,
  years: number
): SavingsGoalResult {
  const goal = Math.max(0, targetAmount);
  const months = Math.max(1, Math.round(years * 12));
  const i = Math.max(0, annualReturnPercent) / 12 / 100;

  if (i === 0) {
    const monthly = Number((goal / months).toFixed(2));
    return {
      targetAmount: goal,
      requiredMonthlySaving: monthly,
      totalPrincipalContributed: goal,
      projectedInterestEarned: 0,
    };
  }

  const denominator = ((Math.pow(1 + i, months) - 1) / i) * (1 + i);
  const requiredMonthlyRaw = goal / denominator;
  const requiredMonthlySaving = Number(requiredMonthlyRaw.toFixed(2));
  const totalPrincipalContributed = Number((requiredMonthlyRaw * months).toFixed(2));
  const projectedInterestEarned = Number(Math.max(0, goal - totalPrincipalContributed).toFixed(2));

  return {
    targetAmount: goal,
    requiredMonthlySaving,
    totalPrincipalContributed,
    projectedInterestEarned,
  };
}

export interface InflationResult {
  currentCost: number;
  futureCost: number;
  purchasingPowerOfCurrentAmount: number;
  schedule: { year: number; projectedCost: number; purchasingPower: number }[];
}

export function calculateInflation(
  currentCost: number,
  annualInflationPercent: number,
  years: number
): InflationResult {
  const c = Math.max(0, currentCost);
  const inf = Math.max(0, annualInflationPercent) / 100;
  const t = Math.max(0, years);

  const futureCost = Number((c * Math.pow(1 + inf, t)).toFixed(2));
  const purchasingPowerOfCurrentAmount = Number((c / Math.pow(1 + inf, t)).toFixed(2));

  const schedule: { year: number; projectedCost: number; purchasingPower: number }[] = [];
  for (let yr = 1; yr <= Math.max(1, Math.ceil(t)); yr++) {
    const effY = Math.min(yr, t);
    schedule.push({
      year: yr,
      projectedCost: Number((c * Math.pow(1 + inf, effY)).toFixed(2)),
      purchasingPower: Number((c / Math.pow(1 + inf, effY)).toFixed(2)),
    });
  }

  return {
    currentCost: c,
    futureCost,
    purchasingPowerOfCurrentAmount,
    schedule,
  };
}

export const REFERENCE_CURRENCY_RATES_TO_INR: Record<string, { code: string; name: string; symbol: string; rateInINR: number }> = {
  INR: { code: 'INR', name: 'Indian Rupee', symbol: '₹', rateInINR: 1 },
  USD: { code: 'USD', name: 'US Dollar', symbol: '$', rateInINR: 84.4 },
  EUR: { code: 'EUR', name: 'Euro', symbol: '€', rateInINR: 90.2 },
  GBP: { code: 'GBP', name: 'British Pound', symbol: '£', rateInINR: 108.5 },
  JPY: { code: 'JPY', name: 'Japanese Yen', symbol: '¥', rateInINR: 0.56 },
  AUD: { code: 'AUD', name: 'Australian Dollar', symbol: 'A$', rateInINR: 55.3 },
  CAD: { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$', rateInINR: 60.8 },
  SGD: { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$', rateInINR: 63.1 },
  AED: { code: 'AED', name: 'UAE Dirham', symbol: 'AED ', rateInINR: 22.98 },
};

export interface CurrencyConversionResult {
  amount: number;
  fromCurrency: string;
  toCurrency: string;
  convertedAmount: number;
  exchangeRateUsed: number;
}

export function convertCurrency(
  amount: number,
  fromCurrency: string,
  toCurrency: string,
  customRateOverride?: number
): CurrencyConversionResult {
  const from = REFERENCE_CURRENCY_RATES_TO_INR[fromCurrency] || REFERENCE_CURRENCY_RATES_TO_INR.INR;
  const to = REFERENCE_CURRENCY_RATES_TO_INR[toCurrency] || REFERENCE_CURRENCY_RATES_TO_INR.USD;

  const rate =
    customRateOverride && customRateOverride > 0
      ? customRateOverride
      : from.rateInINR / to.rateInINR;

  const convertedAmount = Number((Math.max(0, amount) * rate).toFixed(2));
  return {
    amount: Math.max(0, amount),
    fromCurrency: from.code,
    toCurrency: to.code,
    convertedAmount,
    exchangeRateUsed: Number(rate.toFixed(4)),
  };
}

export function calculateQuizScore(
  questions: { id: string; marks: number; correctAnswerId: string }[],
  submittedAnswers: Record<string, string>
): { earnedMarks: number; totalMarks: number; percentage: number } {
  let earnedMarks = 0;
  let totalMarks = 0;
  for (const q of questions) {
    totalMarks += q.marks;
    if (submittedAnswers[q.id] && submittedAnswers[q.id] === q.correctAnswerId) {
      earnedMarks += q.marks;
    }
  }
  const percentage = totalMarks > 0 ? Number(((earnedMarks / totalMarks) * 100).toFixed(1)) : 0;
  return { earnedMarks, totalMarks, percentage };
}

export function calculateCourseProgress(completedContentIds: string[], allCourseContentIds: string[]): number {
  if (allCourseContentIds.length === 0) return 0;
  const completedSet = new Set(completedContentIds);
  let count = 0;
  for (const id of allCourseContentIds) {
    if (completedSet.has(id)) count++;
  }
  return Math.round((count / allCourseContentIds.length) * 100);
}
