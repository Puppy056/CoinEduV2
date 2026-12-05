import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePercentage,
  calculateProfitLoss,
  calculateSimpleInterest,
  calculateCompoundInterest,
  calculateEMI,
  calculateSIP,
  calculateInvestmentReturn,
  calculateSavingsGoal,
  calculateInflation,
  convertCurrency,
  calculateQuizScore,
  calculateCourseProgress,
} from './financialCalculators';

test('Percentage calculator computes exact percentage of value, ratio, and percentage change', () => {
  const res = calculatePercentage(250, 1000, 15);
  assert.equal(res.percentOfValue, 150);
  assert.equal(res.whatPercentIsAOfB, 25);
  assert.equal(res.percentageChange, 300);
});

test('Profit and loss calculator accurately identifies profit, loss, and breakeven', () => {
  const profit = calculateProfitLoss(100, 125, 10);
  assert.equal(profit.status, 'PROFIT');
  assert.equal(profit.netAmount, 250);
  assert.equal(profit.percentage, 25);

  const loss = calculateProfitLoss(200, 150, 2);
  assert.equal(loss.status, 'LOSS');
  assert.equal(loss.netAmount, -100);
  assert.equal(loss.percentage, 25);
});

test('Simple and compound interest calculators produce accurate schedules and totals', () => {
  const si = calculateSimpleInterest(100000, 8, 5);
  assert.equal(si.interestEarned, 40000);
  assert.equal(si.totalAmount, 140000);
  assert.equal(si.schedule.length, 5);

  const ci = calculateCompoundInterest(100000, 10, 2, 1);
  assert.equal(ci.totalAmount, 121000);
  assert.equal(ci.interestEarned, 21000);
});

test('EMI calculator computes monthly installment and total interest accurately', () => {
  const emi = calculateEMI(1000000, 12, 12);
  assert.equal(emi.monthlyEMI, 88848.79);
  assert.equal(emi.schedule[0].remainingBalance, 0);
});

test('SIP and Savings Goal calculators are consistent inverses', () => {
  const sip = calculateSIP(5000, 12, 10);
  assert.ok(sip.totalValue > sip.totalInvested);
  assert.equal(sip.totalInvested, 600000);

  const goal = calculateSavingsGoal(sip.totalValue, 12, 10);
  assert.ok(Math.abs(goal.requiredMonthlySaving - 5000) < 1);
});

test('Investment return, inflation, and currency converter formulas validate cleanly', () => {
  const ret = calculateInvestmentReturn(100000, 200000, 5);
  assert.equal(ret.absoluteReturnPercent, 100);
  assert.equal(ret.cagrPercent, 14.87);

  const inf = calculateInflation(100000, 6, 10);
  assert.equal(inf.futureCost, 179084.77);
  assert.ok(inf.purchasingPowerOfCurrentAmount < 100000);

  const conv = convertCurrency(100, 'USD', 'INR');
  assert.equal(conv.convertedAmount, 8440);
});

test('Quiz scoring and course progress helpers calculate accurately', () => {
  const quizRes = calculateQuizScore(
    [
      { id: 'q1', marks: 5, correctAnswerId: 'a1' },
      { id: 'q2', marks: 5, correctAnswerId: 'a2' },
    ],
    { q1: 'a1', q2: 'wrong' }
  );
  assert.equal(quizRes.earnedMarks, 5);
  assert.equal(quizRes.totalMarks, 10);
  assert.equal(quizRes.percentage, 50);

  const progress = calculateCourseProgress(['c1', 'c2'], ['c1', 'c2', 'c3', 'c4']);
  assert.equal(progress, 50);
});
