import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calculator,
  Info,
  RotateCcw,
  AlertCircle,
} from 'lucide-react';
import { SectionScroller } from '../components/SectionScroller';
import { AnimatedNumber } from '../components/MotionPrimitives';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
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
  REFERENCE_CURRENCY_RATES_TO_INR,
} from '../utils/financialCalculators';

type CalculatorKey =
  | 'sip'
  | 'emi'
  | 'compound'
  | 'simple'
  | 'return'
  | 'savings'
  | 'inflation'
  | 'profitloss'
  | 'percentage'
  | 'currency';

interface CalculatorMeta {
  key: CalculatorKey;
  name: string;
  shortName: string;
  description: string;
  formula: string;
  assumptions: string;
}

const CALCULATORS: CalculatorMeta[] = [
  {
    key: 'sip',
    name: 'SIP Calculator',
    shortName: 'SIP',
    description: 'Calculate estimated future corpus from disciplined monthly Systematic Investment Plan contributions.',
    formula: 'M = P × [((1 + i)^n − 1) / i] × (1 + i), where i = Annual Rate / 12 / 100 and n = Months',
    assumptions: 'Assumes constant monthly contributions made at the beginning of each month and a uniform annualized rate of return.',
  },
  {
    key: 'emi',
    name: 'EMI Calculator',
    shortName: 'EMI',
    description: 'Compute monthly loan installments, total interest cost, and yearly principal repayment schedules.',
    formula: 'EMI = [P × r × (1 + r)^n] / [(1 + r)^n − 1], where r = Annual Rate / 12 / 100',
    assumptions: 'Assumes a fixed interest rate on a reducing-balance amortization schedule with no prepayment penalties or processing fees.',
  },
  {
    key: 'compound',
    name: 'Compound Interest Calculator',
    shortName: 'Compound Interest',
    description: 'Analyze how reinvested interest accelerates capital accumulation across different compounding frequencies.',
    formula: 'A = P × (1 + r / n)^(n × t)',
    assumptions: 'Assumes interest is reinvested automatically at the selected compounding frequency without interim withdrawals or tax deductions.',
  },
  {
    key: 'simple',
    name: 'Simple Interest Calculator',
    shortName: 'Simple Interest',
    description: 'Compute linear interest earned solely on the original principal amount over a fixed duration.',
    formula: 'Simple Interest = (P × R × T) / 100; Total = P + Simple Interest',
    assumptions: 'Assumes interest is calculated strictly on the initial principal without compounding across periods.',
  },
  {
    key: 'return',
    name: 'Investment Return (CAGR) Calculator',
    shortName: 'Investment Return',
    description: 'Evaluate both total absolute percentage return and Compound Annual Growth Rate (CAGR) over multi-year holdings.',
    formula: 'Absolute Return = ((Final − Initial) / Initial) × 100; CAGR = ((Final / Initial)^(1 / Years) − 1) × 100',
    assumptions: 'Assumes a single lump-sum initial investment held for the specified number of years with no intermediate cash flows.',
  },
  {
    key: 'savings',
    name: 'Savings Goal Calculator',
    shortName: 'Savings Goal',
    description: 'Determine the exact monthly saving contribution required to reach a target financial milestone.',
    formula: 'Monthly Saving = Target Corpus / ([((1 + i)^n − 1) / i] × (1 + i))',
    assumptions: 'Assumes consistent beginning-of-month savings earning a constant annual compound return rate.',
  },
  {
    key: 'inflation',
    name: 'Inflation Calculator',
    shortName: 'Inflation',
    description: 'Measure future cost escalation of goods and services and the erosion of purchasing power over time.',
    formula: 'Future Cost = Current Cost × (1 + Inflation)^Years; Purchasing Power = Current Cost / (1 + Inflation)^Years',
    assumptions: 'Assumes a steady annual headline inflation rate compounded yearly over the projection horizon.',
  },
  {
    key: 'profitloss',
    name: 'Profit and Loss Calculator',
    shortName: 'Profit & Loss',
    description: 'Calculate total cost, total revenue, net profit or loss, and margin percentage on unit transactions.',
    formula: 'Net P&L = (Selling Price − Cost Price) × Quantity; P&L % = (|Net P&L| / Total Cost) × 100',
    assumptions: 'Assumes unit cost price and selling price include applicable direct costs before taxes.',
  },
  {
    key: 'percentage',
    name: 'Percentage Calculator',
    shortName: 'Percentage',
    description: 'Compute percentage of a value, proportion ratios, and percentage increase or decrease between two figures.',
    formula: 'X% of Y = (X / 100) × Y; % Change = ((New − Old) / |Old|) × 100',
    assumptions: 'Standard arithmetic percentage and relative change definitions.',
  },
  {
    key: 'currency',
    name: 'Currency Converter',
    shortName: 'Currency Converter',
    description: 'Convert between major global currencies and Indian Rupees (INR) using reference exchange rates or a custom rate.',
    formula: 'Converted Amount = Source Amount × Exchange Rate',
    assumptions: 'Uses reference benchmark exchange rates for educational calculation; users can also input a custom live bank/forex rate.',
  },
];

function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount);
}

interface SliderControlProps {
  id: string;
  label: string;
  value: number;
  onChange: (next: number) => void;
  min: number;
  max: number;
  step?: number;
  unitPrefix?: string;
  unitSuffix?: string;
  validationMessage?: string;
}

const SliderControl: React.FC<SliderControlProps> = ({
  id,
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  unitPrefix = '',
  unitSuffix = '',
  validationMessage,
}) => {
  const sliderVal = Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-semibold text-slate-700">
          {label}
        </label>
        <span className="font-mono text-xs font-semibold text-cyan-700 tabular-nums">
          {unitPrefix}
          {Number.isFinite(value) ? value.toLocaleString('en-IN') : '0'}
          {unitSuffix}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <input
          type="range"
          aria-label={`${label} slider`}
          min={min}
          max={max}
          step={step}
          value={sliderVal}
          onChange={(e) => onChange(Number(e.target.value))}
          className="coinedu-slider flex-1"
        />
        <input
          id={id}
          type="number"
          min={min}
          step={step}
          value={Number.isFinite(value) ? value : 0}
          onChange={(e) => {
            const parsed = Number(e.target.value);
            onChange(Number.isFinite(parsed) ? parsed : 0);
          }}
          className="w-32 rounded-lg border border-slate-300 px-3 py-2 text-right text-sm font-mono tabular-nums text-slate-900 focus:border-cyan-600 focus:outline-none"
        />
      </div>

      <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono tabular-nums">
        <span>
          {unitPrefix}
          {min.toLocaleString('en-IN')}
          {unitSuffix}
        </span>
        <span>
          {unitPrefix}
          {max.toLocaleString('en-IN')}
          {unitSuffix}
        </span>
      </div>

      {validationMessage && (
        <p role="alert" className="flex items-center gap-1 text-[11px] font-medium text-amber-700">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{validationMessage}</span>
        </p>
      )}
    </div>
  );
};

export const FinancialToolsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCalc = (searchParams.get('calc') as CalculatorKey) || 'sip';
  const [activeKey, setActiveKey] = useState<CalculatorKey>(
    CALCULATORS.some((c) => c.key === initialCalc) ? initialCalc : 'sip'
  );

  useEffect(() => {
    const paramCalc = searchParams.get('calc') as CalculatorKey;
    if (paramCalc && CALCULATORS.some((c) => c.key === paramCalc)) {
      setActiveKey(paramCalc);
    }
  }, [searchParams]);

  const handleSelectCalc = (key: CalculatorKey) => {
    setActiveKey(key);
    setSearchParams({ calc: key });
  };

  // 1. SIP State
  const [sipMonthly, setSipMonthly] = useState(5000);
  const [sipRate, setSipRate] = useState(12);
  const [sipYears, setSipYears] = useState(10);
  const sipResult = calculateSIP(Math.max(0, sipMonthly), Math.max(0, sipRate), Math.max(1, sipYears));

  // 2. EMI State
  const [emiPrincipal, setEmiPrincipal] = useState(1000000);
  const [emiRate, setEmiRate] = useState(9.5);
  const [emiMonths, setEmiMonths] = useState(120);
  const emiResult = calculateEMI(Math.max(0, emiPrincipal), Math.max(0, emiRate), Math.max(1, emiMonths));

  // 3. Compound Interest State
  const [ciPrincipal, setCiPrincipal] = useState(100000);
  const [ciRate, setCiRate] = useState(10);
  const [ciYears, setCiYears] = useState(10);
  const [ciFreq, setCiFreq] = useState(12);
  const ciResult = calculateCompoundInterest(
    Math.max(0, ciPrincipal),
    Math.max(0, ciRate),
    Math.max(1, ciYears),
    ciFreq
  );

  // 4. Simple Interest State
  const [siPrincipal, setSiPrincipal] = useState(100000);
  const [siRate, setSiRate] = useState(8);
  const [siYears, setSiYears] = useState(5);
  const siResult = calculateSimpleInterest(Math.max(0, siPrincipal), Math.max(0, siRate), Math.max(1, siYears));

  // 5. Investment Return (CAGR) State
  const [retInit, setRetInit] = useState(100000);
  const [retFinal, setRetFinal] = useState(225000);
  const [retYears, setRetYears] = useState(6);
  const retResult = calculateInvestmentReturn(Math.max(1, retInit), Math.max(0, retFinal), Math.max(0.5, retYears));

  // 6. Savings Goal State
  const [goalTarget, setGoalTarget] = useState(1500000);
  const [goalRate, setGoalRate] = useState(10);
  const [goalYears, setGoalYears] = useState(8);
  const goalResult = calculateSavingsGoal(Math.max(0, goalTarget), Math.max(0, goalRate), Math.max(1, goalYears));

  // 7. Inflation State
  const [infCurrent, setInfCurrent] = useState(100000);
  const [infRate, setInfRate] = useState(6);
  const [infYears, setInfYears] = useState(10);
  const infResult = calculateInflation(Math.max(0, infCurrent), Math.max(0, infRate), Math.max(1, infYears));

  // 8. Profit & Loss State
  const [plCost, setPlCost] = useState(450);
  const [plSell, setPlSell] = useState(585);
  const [plQty, setPlQty] = useState(100);
  const plResult = calculateProfitLoss(Math.max(0, plCost), Math.max(0, plSell), Math.max(1, plQty));

  // 9. Percentage State
  const [pctPart, setPctPart] = useState(2400);
  const [pctWhole, setPctWhole] = useState(12000);
  const [pctPercent, setPctPercent] = useState(18);
  const pctResult = calculatePercentage(pctPart, pctWhole, pctPercent);

  // 10. Currency Converter State
  const [curAmount, setCurAmount] = useState(1000);
  const [curFrom, setCurFrom] = useState('USD');
  const [curTo, setCurTo] = useState('INR');
  const [curCustomRate, setCurCustomRate] = useState<string>('');
  const parsedCustomRate = curCustomRate ? Number(curCustomRate) : undefined;
  const curResult = convertCurrency(
    Math.max(0, curAmount),
    curFrom,
    curTo,
    parsedCustomRate && parsedCustomRate > 0 ? parsedCustomRate : undefined
  );

  const handleResetActive = () => {
    switch (activeKey) {
      case 'sip':
        setSipMonthly(5000);
        setSipRate(12);
        setSipYears(10);
        break;
      case 'emi':
        setEmiPrincipal(1000000);
        setEmiRate(9.5);
        setEmiMonths(120);
        break;
      case 'compound':
        setCiPrincipal(100000);
        setCiRate(10);
        setCiYears(10);
        setCiFreq(12);
        break;
      case 'simple':
        setSiPrincipal(100000);
        setSiRate(8);
        setSiYears(5);
        break;
      case 'return':
        setRetInit(100000);
        setRetFinal(225000);
        setRetYears(6);
        break;
      case 'savings':
        setGoalTarget(1500000);
        setGoalRate(10);
        setGoalYears(8);
        break;
      case 'inflation':
        setInfCurrent(100000);
        setInfRate(6);
        setInfYears(10);
        break;
      case 'profitloss':
        setPlCost(450);
        setPlSell(585);
        setPlQty(100);
        break;
      case 'percentage':
        setPctPart(2400);
        setPctWhole(12000);
        setPctPercent(18);
        break;
      case 'currency':
        setCurAmount(1000);
        setCurFrom('USD');
        setCurTo('INR');
        setCurCustomRate('');
        break;
    }
  };

  const activeMeta = CALCULATORS.find((c) => c.key === activeKey) || CALCULATORS[0];

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Header Banner */}
      <section className="bg-[#0A1124] text-white border-b border-slate-800 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <h1 className="font-display text-3xl font-black tracking-tight sm:text-4xl">
              Interactive Financial Calculators
            </h1>
            <p className="mt-3 text-base text-slate-300 leading-relaxed">
              Adjust interactive sliders or type exact figures to model interest compounding, monthly loan amortization, systematic investments, inflation erosion, and margins in real time.
            </p>
          </div>

          <SectionScroller
            items={CALCULATORS.map((c) => ({ id: c.key, label: c.name }))}
            activeId={activeKey}
            onChange={handleSelectCalc}
            prevAriaLabel="Previous calculator"
            nextAriaLabel="Next calculator"
            className="mt-8"
          />
        </div>
      </section>

      {/* Main Two-Zone Sandbox Layout */}
      <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeKey}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="grid grid-cols-1 gap-8 lg:grid-cols-12"
          >
            {/* Left Column: Parameter Controls (5 cols) */}
            <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">{activeMeta.name}</h2>
                  <p className="mt-1 text-xs text-slate-500">{activeMeta.description}</p>
                </div>
                <button
                  type="button"
                  onClick={handleResetActive}
                  aria-label="Reset calculator defaults"
                  title="Reset defaults"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-all active:scale-95 shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
              </div>

              <div className="mt-6 space-y-5">
                {activeKey === 'sip' && (
                  <>
                    <SliderControl
                      id="sip-monthly"
                      label="Monthly SIP Investment"
                      value={sipMonthly}
                      onChange={setSipMonthly}
                      min={500}
                      max={100000}
                      step={500}
                      unitPrefix="₹"
                      validationMessage={sipMonthly <= 0 ? 'Enter a monthly amount greater than ₹0.' : undefined}
                    />
                    <SliderControl
                      id="sip-rate"
                      label="Assumed Annual Return Rate"
                      value={sipRate}
                      onChange={setSipRate}
                      min={1}
                      max={30}
                      step={0.5}
                      unitSuffix="% p.a."
                      validationMessage={sipRate < 0 ? 'Return rate cannot be negative.' : undefined}
                    />
                    <SliderControl
                      id="sip-years"
                      label="Investment Duration"
                      value={sipYears}
                      onChange={setSipYears}
                      min={1}
                      max={40}
                      step={1}
                      unitSuffix=" yrs"
                      validationMessage={sipYears < 1 ? 'Duration must be at least 1 year.' : undefined}
                    />
                  </>
                )}

                {activeKey === 'emi' && (
                  <>
                    <SliderControl
                      id="emi-principal"
                      label="Loan Principal Amount"
                      value={emiPrincipal}
                      onChange={setEmiPrincipal}
                      min={50000}
                      max={10000000}
                      step={50000}
                      unitPrefix="₹"
                      validationMessage={emiPrincipal <= 0 ? 'Loan amount must be greater than ₹0.' : undefined}
                    />
                    <SliderControl
                      id="emi-rate"
                      label="Annual Interest Rate"
                      value={emiRate}
                      onChange={setEmiRate}
                      min={1}
                      max={24}
                      step={0.25}
                      unitSuffix="% p.a."
                      validationMessage={emiRate < 0 ? 'Interest rate cannot be negative.' : undefined}
                    />
                    <SliderControl
                      id="emi-months"
                      label="Loan Tenure"
                      value={emiMonths}
                      onChange={setEmiMonths}
                      min={6}
                      max={360}
                      step={6}
                      unitSuffix=" months"
                      validationMessage={emiMonths < 1 ? 'Tenure must be at least 1 month.' : undefined}
                    />
                  </>
                )}

                {activeKey === 'compound' && (
                  <>
                    <SliderControl
                      id="ci-principal"
                      label="Principal Amount"
                      value={ciPrincipal}
                      onChange={setCiPrincipal}
                      min={1000}
                      max={5000000}
                      step={5000}
                      unitPrefix="₹"
                      validationMessage={ciPrincipal <= 0 ? 'Principal must be greater than ₹0.' : undefined}
                    />
                    <SliderControl
                      id="ci-rate"
                      label="Annual Interest Rate"
                      value={ciRate}
                      onChange={setCiRate}
                      min={1}
                      max={30}
                      step={0.5}
                      unitSuffix="% p.a."
                      validationMessage={ciRate < 0 ? 'Rate cannot be negative.' : undefined}
                    />
                    <SliderControl
                      id="ci-years"
                      label="Time Period"
                      value={ciYears}
                      onChange={setCiYears}
                      min={1}
                      max={40}
                      step={1}
                      unitSuffix=" yrs"
                      validationMessage={ciYears < 1 ? 'Time period must be at least 1 year.' : undefined}
                    />
                    <div>
                      <label htmlFor="ci-freq" className="block text-xs font-semibold text-slate-700">
                        Compounding Frequency
                      </label>
                      <select
                        id="ci-freq"
                        value={ciFreq}
                        onChange={(e) => setCiFreq(Number(e.target.value))}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                      >
                        <option value={1}>Annually (1x / year)</option>
                        <option value={2}>Semi-Annually (2x / year)</option>
                        <option value={4}>Quarterly (4x / year)</option>
                        <option value={12}>Monthly (12x / year)</option>
                      </select>
                    </div>
                  </>
                )}

                {activeKey === 'simple' && (
                  <>
                    <SliderControl
                      id="si-principal"
                      label="Principal Amount"
                      value={siPrincipal}
                      onChange={setSiPrincipal}
                      min={1000}
                      max={5000000}
                      step={5000}
                      unitPrefix="₹"
                      validationMessage={siPrincipal <= 0 ? 'Principal must be greater than ₹0.' : undefined}
                    />
                    <SliderControl
                      id="si-rate"
                      label="Annual Interest Rate"
                      value={siRate}
                      onChange={setSiRate}
                      min={1}
                      max={25}
                      step={0.5}
                      unitSuffix="% p.a."
                    />
                    <SliderControl
                      id="si-years"
                      label="Duration"
                      value={siYears}
                      onChange={setSiYears}
                      min={1}
                      max={40}
                      step={1}
                      unitSuffix=" yrs"
                    />
                  </>
                )}

                {activeKey === 'return' && (
                  <>
                    <SliderControl
                      id="ret-init"
                      label="Initial Investment Value"
                      value={retInit}
                      onChange={setRetInit}
                      min={1000}
                      max={5000000}
                      step={5000}
                      unitPrefix="₹"
                      validationMessage={retInit <= 0 ? 'Initial investment must be greater than ₹0.' : undefined}
                    />
                    <SliderControl
                      id="ret-final"
                      label="Final / Maturity Value"
                      value={retFinal}
                      onChange={setRetFinal}
                      min={0}
                      max={10000000}
                      step={5000}
                      unitPrefix="₹"
                    />
                    <SliderControl
                      id="ret-years"
                      label="Holding Duration"
                      value={retYears}
                      onChange={setRetYears}
                      min={0.5}
                      max={40}
                      step={0.5}
                      unitSuffix=" yrs"
                      validationMessage={retYears <= 0 ? 'Holding duration must be above 0 years.' : undefined}
                    />
                  </>
                )}

                {activeKey === 'savings' && (
                  <>
                    <SliderControl
                      id="goal-target"
                      label="Target Savings Corpus"
                      value={goalTarget}
                      onChange={setGoalTarget}
                      min={25000}
                      max={20000000}
                      step={25000}
                      unitPrefix="₹"
                      validationMessage={goalTarget <= 0 ? 'Target corpus must be greater than ₹0.' : undefined}
                    />
                    <SliderControl
                      id="goal-rate"
                      label="Assumed Annual Return Rate"
                      value={goalRate}
                      onChange={setGoalRate}
                      min={0}
                      max={24}
                      step={0.5}
                      unitSuffix="% p.a."
                    />
                    <SliderControl
                      id="goal-years"
                      label="Time to Reach Goal"
                      value={goalYears}
                      onChange={setGoalYears}
                      min={1}
                      max={35}
                      step={1}
                      unitSuffix=" yrs"
                    />
                  </>
                )}

                {activeKey === 'inflation' && (
                  <>
                    <SliderControl
                      id="inf-current"
                      label="Current Expense / Basket Cost"
                      value={infCurrent}
                      onChange={setInfCurrent}
                      min={5000}
                      max={2000000}
                      step={5000}
                      unitPrefix="₹"
                    />
                    <SliderControl
                      id="inf-rate"
                      label="Annual Inflation Rate"
                      value={infRate}
                      onChange={setInfRate}
                      min={0.5}
                      max={20}
                      step={0.5}
                      unitSuffix="% p.a."
                    />
                    <SliderControl
                      id="inf-years"
                      label="Time Horizon"
                      value={infYears}
                      onChange={setInfYears}
                      min={1}
                      max={40}
                      step={1}
                      unitSuffix=" yrs"
                    />
                  </>
                )}

                {activeKey === 'profitloss' && (
                  <>
                    <SliderControl
                      id="pl-cost"
                      label="Unit Cost Price"
                      value={plCost}
                      onChange={setPlCost}
                      min={1}
                      max={50000}
                      step={10}
                      unitPrefix="₹"
                    />
                    <SliderControl
                      id="pl-sell"
                      label="Unit Selling Price"
                      value={plSell}
                      onChange={setPlSell}
                      min={0}
                      max={50000}
                      step={10}
                      unitPrefix="₹"
                    />
                    <SliderControl
                      id="pl-qty"
                      label="Quantity / Units"
                      value={plQty}
                      onChange={setPlQty}
                      min={1}
                      max={5000}
                      step={1}
                      unitSuffix=" units"
                    />
                  </>
                )}

                {activeKey === 'percentage' && (
                  <>
                    <SliderControl
                      id="pct-percent"
                      label="Percentage Value (X%)"
                      value={pctPercent}
                      onChange={setPctPercent}
                      min={0}
                      max={200}
                      step={1}
                      unitSuffix="%"
                    />
                    <SliderControl
                      id="pct-part"
                      label="Value A (Initial / Part)"
                      value={pctPart}
                      onChange={setPctPart}
                      min={0}
                      max={100000}
                      step={100}
                    />
                    <SliderControl
                      id="pct-whole"
                      label="Value B (Base / Final)"
                      value={pctWhole}
                      onChange={setPctWhole}
                      min={1}
                      max={100000}
                      step={100}
                      validationMessage={pctWhole === 0 ? 'Base value B should not be 0 for ratio calculations.' : undefined}
                    />
                  </>
                )}

                {activeKey === 'currency' && (
                  <>
                    <SliderControl
                      id="cur-amount"
                      label="Amount to Convert"
                      value={curAmount}
                      onChange={setCurAmount}
                      min={10}
                      max={100000}
                      step={50}
                      unitSuffix={` ${curFrom}`}
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="cur-from" className="block text-xs font-semibold text-slate-700">
                          From Currency
                        </label>
                        <select
                          id="cur-from"
                          value={curFrom}
                          onChange={(e) => setCurFrom(e.target.value)}
                          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
                        >
                          {Object.values(REFERENCE_CURRENCY_RATES_TO_INR).map((c) => (
                            <option key={c.code} value={c.code}>
                              {c.code} — {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="cur-to" className="block text-xs font-semibold text-slate-700">
                          To Currency
                        </label>
                        <select
                          id="cur-to"
                          value={curTo}
                          onChange={(e) => setCurTo(e.target.value)}
                          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
                        >
                          {Object.values(REFERENCE_CURRENCY_RATES_TO_INR).map((c) => (
                            <option key={c.code} value={c.code}>
                              {c.code} — {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label htmlFor="cur-custom" className="block text-xs font-semibold text-slate-700">
                        Optional Custom Exchange Rate Override
                      </label>
                      <input
                        id="cur-custom"
                        type="number"
                        step={0.01}
                        placeholder="Leave empty to use reference benchmark rate"
                        value={curCustomRate}
                        onChange={(e) => setCurCustomRate(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono tabular-nums focus:border-cyan-600 focus:outline-none"
                      />
                      {curCustomRate !== '' && Number(curCustomRate) <= 0 && (
                        <p className="mt-1 text-[11px] font-medium text-amber-700">
                          Custom rate must be greater than 0; using reference rate instead.
                        </p>
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* Formula & Assumptions Disclosure */}
              <div className="mt-8 rounded-lg bg-slate-50 border border-slate-200 p-4 text-xs text-slate-600 space-y-2">
                <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                  <Info className="h-4 w-4 text-cyan-600" />
                  <span>Mathematical Formula & Assumptions</span>
                </div>
                <p className="font-mono text-[11px] text-slate-800 bg-white px-2.5 py-1.5 rounded border border-slate-200">
                  {activeMeta.formula}
                </p>
                <p className="leading-relaxed">{activeMeta.assumptions}</p>
                <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-200/80">
                  Disclaimer: Calculated figures are educational projections based on user-supplied parameters and do not represent guaranteed future market returns.
                </p>
              </div>
            </div>

            {/* Right Column: Live Results & Visualizations (7 cols) */}
            <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between">
              {activeKey === 'sip' && (
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-slate-900">SIP Projection Summary</h3>
                    <Calculator className="h-4 w-4 text-cyan-600" />
                  </div>
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-lg border border-slate-200 p-4">
                      <p className="text-xs text-slate-500">Total Principal Invested</p>
                      <p className="mt-1 text-xl font-bold font-mono text-slate-900">
                        <AnimatedNumber value={sipResult.totalInvested} format={formatInr} />
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 p-4">
                      <p className="text-xs text-slate-500">Estimated Compounding Gain</p>
                      <p className="mt-1 text-xl font-bold font-mono text-cyan-600">
                        <AnimatedNumber value={sipResult.estimatedReturns} format={formatInr} />
                      </p>
                    </div>
                    <div className="rounded-lg border border-cyan-500/30 bg-cyan-50/40 p-4">
                      <p className="text-xs font-medium text-slate-700">Projected Corpus Value</p>
                      <p className="mt-1 text-xl font-bold font-mono text-slate-950">
                        <AnimatedNumber value={sipResult.totalValue} format={formatInr} />
                      </p>
                    </div>
                  </div>

                  <div className="mt-8 h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={sipResult.schedule}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="year" tickFormatter={(v) => `Yr ${v}`} stroke="#64748b" fontSize={12} />
                        <YAxis stroke="#64748b" fontSize={11} />
                        <Tooltip formatter={(val: any) => formatInr(Number(val))} />
                        <Area
                          type="monotone"
                          dataKey="totalAmount"
                          name="Projected Total Value"
                          stroke="#0284c7"
                          fill="#06b6d4"
                          fillOpacity={0.2}
                        />
                        <Area
                          type="monotone"
                          dataKey="principal"
                          name="Invested Principal"
                          stroke="#0f172a"
                          fill="#0f172a"
                          fillOpacity={0.1}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {activeKey === 'emi' && (
                <div>
                  <h3 className="text-base font-bold text-slate-900">Loan Repayment Breakdown</h3>
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-lg border border-cyan-500/30 bg-cyan-50/40 p-4">
                      <p className="text-xs font-medium text-slate-700">Monthly EMI</p>
                      <p className="mt-1 text-xl font-bold font-mono text-slate-950">
                        <AnimatedNumber value={emiResult.monthlyEMI} format={formatInr} />
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 p-4">
                      <p className="text-xs text-slate-500">Total Interest Payable</p>
                      <p className="mt-1 text-xl font-bold font-mono text-amber-600">
                        <AnimatedNumber value={emiResult.totalInterest} format={formatInr} />
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 p-4">
                      <p className="text-xs text-slate-500">Total Repayment</p>
                      <p className="mt-1 text-xl font-bold font-mono text-slate-900">
                        <AnimatedNumber value={emiResult.totalPayment} format={formatInr} />
                      </p>
                    </div>
                  </div>

                  <div className="mt-8 h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={emiResult.schedule}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="year" tickFormatter={(v) => `Yr ${v}`} stroke="#64748b" fontSize={12} />
                        <YAxis stroke="#64748b" fontSize={11} />
                        <Tooltip formatter={(val: any) => formatInr(Number(val))} />
                        <Bar dataKey="principalPaid" name="Principal Repaid" stackId="a" fill="#0284c7" />
                        <Bar dataKey="interestPaid" name="Interest Paid" stackId="a" fill="#d97706" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {activeKey === 'compound' && (
                <div>
                  <h3 className="text-base font-bold text-slate-900">Compound Growth Analysis</h3>
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-lg border border-slate-200 p-4">
                      <p className="text-xs text-slate-500">Initial Principal</p>
                      <p className="mt-1 text-xl font-bold font-mono text-slate-900">
                        <AnimatedNumber value={ciResult.principal} format={formatInr} />
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 p-4">
                      <p className="text-xs text-slate-500">Total Compound Interest</p>
                      <p className="mt-1 text-xl font-bold font-mono text-cyan-600">
                        <AnimatedNumber value={ciResult.interestEarned} format={formatInr} />
                      </p>
                    </div>
                    <div className="rounded-lg border border-cyan-500/30 bg-cyan-50/40 p-4">
                      <p className="text-xs font-medium text-slate-700">
                        Maturity (Yield: {ciResult.effectiveAnnualYield}%)
                      </p>
                      <p className="mt-1 text-xl font-bold font-mono text-slate-950">
                        <AnimatedNumber value={ciResult.totalAmount} format={formatInr} />
                      </p>
                    </div>
                  </div>

                  <div className="mt-8 h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={ciResult.schedule}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="year" tickFormatter={(v) => `Yr ${v}`} stroke="#64748b" fontSize={12} />
                        <YAxis stroke="#64748b" fontSize={11} />
                        <Tooltip formatter={(val: any) => formatInr(Number(val))} />
                        <Area
                          type="monotone"
                          dataKey="totalAmount"
                          name="Total Compounded Balance"
                          stroke="#0284c7"
                          fill="#06b6d4"
                          fillOpacity={0.22}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {activeKey === 'simple' && (
                <div>
                  <h3 className="text-base font-bold text-slate-900">Simple Interest Schedule</h3>
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-lg border border-slate-200 p-4">
                      <p className="text-xs text-slate-500">Principal Amount</p>
                      <p className="mt-1 text-xl font-bold font-mono text-slate-900">
                        <AnimatedNumber value={siResult.principal} format={formatInr} />
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 p-4">
                      <p className="text-xs text-slate-500">Simple Interest Accrued</p>
                      <p className="mt-1 text-xl font-bold font-mono text-cyan-600">
                        <AnimatedNumber value={siResult.interestEarned} format={formatInr} />
                      </p>
                    </div>
                    <div className="rounded-lg border border-cyan-500/30 bg-cyan-50/40 p-4">
                      <p className="text-xs font-medium text-slate-700">Total Maturity Amount</p>
                      <p className="mt-1 text-xl font-bold font-mono text-slate-950">
                        <AnimatedNumber value={siResult.totalAmount} format={formatInr} />
                      </p>
                    </div>
                  </div>

                  <div className="mt-8 h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={siResult.schedule}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="year" tickFormatter={(v) => `Yr ${v}`} stroke="#64748b" fontSize={12} />
                        <YAxis stroke="#64748b" fontSize={11} />
                        <Tooltip formatter={(val: any) => formatInr(Number(val))} />
                        <Bar dataKey="principal" name="Principal" stackId="a" fill="#0f172a" />
                        <Bar dataKey="interest" name="Accrued Interest" stackId="a" fill="#06b6d4" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {activeKey === 'return' && (
                <div className="space-y-6">
                  <h3 className="text-base font-bold text-slate-900">
                    Investment Return & CAGR Evaluation
                  </h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-lg border border-slate-200 p-4">
                      <p className="text-xs text-slate-500">Net Capital Gain / Loss</p>
                      <p
                        className={`mt-1 text-xl font-bold font-mono ${
                          retResult.netGain >= 0 ? 'text-emerald-600' : 'text-red-600'
                        }`}
                      >
                        <AnimatedNumber value={retResult.netGain} format={formatInr} />
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 p-4">
                      <p className="text-xs text-slate-500">Absolute Return (%)</p>
                      <p className="mt-1 text-xl font-bold font-mono text-slate-900">
                        <AnimatedNumber
                          value={retResult.absoluteReturnPercent}
                          format={(n) => `${n.toFixed(2)}%`}
                        />
                      </p>
                    </div>
                    <div className="rounded-lg border border-cyan-500/30 bg-cyan-50/40 p-4">
                      <p className="text-xs font-medium text-slate-700">Annualized Growth (CAGR)</p>
                      <p className="mt-1 text-2xl font-bold font-mono text-cyan-700">
                        <AnimatedNumber
                          value={retResult.cagrPercent}
                          format={(n) => `${n.toFixed(2)}% p.a.`}
                        />
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-700 leading-relaxed">
                    <p className="font-semibold text-slate-900">Educational Interpretation</p>
                    <p className="mt-1.5">
                      An initial investment of <strong>{formatInr(retResult.initialInvestment)}</strong> growing to{' '}
                      <strong>{formatInr(retResult.finalValue)}</strong> over <strong>{retYears} years</strong> represents an overall absolute change of{' '}
                      <strong>{retResult.absoluteReturnPercent}%</strong> and a compounded annual growth rate (CAGR) of{' '}
                      <strong>{retResult.cagrPercent}% per year</strong>.
                    </p>
                  </div>
                </div>
              )}

              {activeKey === 'savings' && (
                <div className="space-y-6">
                  <h3 className="text-base font-bold text-slate-900">
                    Monthly Savings Target Plan
                  </h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-lg border border-cyan-500/30 bg-cyan-50/40 p-4">
                      <p className="text-xs font-medium text-slate-700">Required Monthly Saving</p>
                      <p className="mt-1 text-2xl font-bold font-mono text-slate-950">
                        <AnimatedNumber value={goalResult.requiredMonthlySaving} format={formatInr} />
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 p-4">
                      <p className="text-xs text-slate-500">Total Principal Contributed</p>
                      <p className="mt-1 text-xl font-bold font-mono text-slate-900">
                        <AnimatedNumber value={goalResult.totalPrincipalContributed} format={formatInr} />
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 p-4">
                      <p className="text-xs text-slate-500">Projected Compounding Returns</p>
                      <p className="mt-1 text-xl font-bold font-mono text-cyan-600">
                        <AnimatedNumber value={goalResult.projectedInterestEarned} format={formatInr} />
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {activeKey === 'inflation' && (
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Inflation & Purchasing Power Erosion
                  </h3>
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-lg border border-amber-500/40 bg-amber-50/40 p-4">
                      <p className="text-xs font-medium text-slate-700">
                        Projected Cost of {formatInr(infResult.currentCost)} Basket in {infYears} Years
                      </p>
                      <p className="mt-1 text-2xl font-bold font-mono text-amber-700">
                        <AnimatedNumber value={infResult.futureCost} format={formatInr} />
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 p-4">
                      <p className="text-xs text-slate-500">
                        Real Purchasing Power of Today’s {formatInr(infResult.currentCost)} in {infYears} Years
                      </p>
                      <p className="mt-1 text-2xl font-bold font-mono text-slate-900">
                        <AnimatedNumber value={infResult.purchasingPowerOfCurrentAmount} format={formatInr} />
                      </p>
                    </div>
                  </div>

                  <div className="mt-8 h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={infResult.schedule}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="year" tickFormatter={(v) => `Yr ${v}`} stroke="#64748b" fontSize={12} />
                        <YAxis stroke="#64748b" fontSize={11} />
                        <Tooltip formatter={(val: any) => formatInr(Number(val))} />
                        <Area
                          type="monotone"
                          dataKey="projectedCost"
                          name="Future Equivalent Cost"
                          stroke="#d97706"
                          fill="#f59e0b"
                          fillOpacity={0.2}
                        />
                        <Area
                          type="monotone"
                          dataKey="purchasingPower"
                          name="Remaining Purchasing Power"
                          stroke="#0f172a"
                          fill="#0f172a"
                          fillOpacity={0.1}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {activeKey === 'profitloss' && (
                <div className="space-y-6">
                  <h3 className="text-base font-bold text-slate-900">
                    Profit, Loss & Margin Statement
                  </h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-lg border border-slate-200 p-4">
                      <p className="text-xs text-slate-500">Total Cost ({plResult.quantity} units)</p>
                      <p className="mt-1 text-xl font-bold font-mono text-slate-900">
                        <AnimatedNumber value={plResult.totalCost} format={formatInr} />
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 p-4">
                      <p className="text-xs text-slate-500">Total Revenue ({plResult.quantity} units)</p>
                      <p className="mt-1 text-xl font-bold font-mono text-slate-900">
                        <AnimatedNumber value={plResult.totalRevenue} format={formatInr} />
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 p-4">
                      <p className="text-xs text-slate-500">Net Outcome ({plResult.status})</p>
                      <p
                        className={`mt-1 text-2xl font-bold font-mono ${
                          plResult.status === 'PROFIT'
                            ? 'text-emerald-600'
                            : plResult.status === 'LOSS'
                            ? 'text-red-600'
                            : 'text-slate-700'
                        }`}
                      >
                        <AnimatedNumber value={plResult.netAmount} format={formatInr} />
                      </p>
                    </div>
                    <div className="rounded-lg border border-cyan-500/30 bg-cyan-50/40 p-4">
                      <p className="text-xs font-medium text-slate-700">
                        {plResult.status} Percentage on Cost
                      </p>
                      <p className="mt-1 text-2xl font-bold font-mono text-slate-950">
                        <AnimatedNumber
                          value={plResult.percentage}
                          format={(n) => `${n.toFixed(2)}%`}
                        />
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {activeKey === 'percentage' && (
                <div className="space-y-5">
                  <h3 className="text-base font-bold text-slate-900">Percentage Results</h3>
                  <div className="grid grid-cols-1 gap-4">
                    <div className="rounded-lg border border-slate-200 p-4 flex items-center justify-between gap-4">
                      <span className="text-sm text-slate-600">
                        What is <strong>{pctPercent}%</strong> of <strong>{pctWhole}</strong>?
                      </span>
                      <span className="text-xl font-bold font-mono text-slate-900">
                        <AnimatedNumber
                          value={pctResult.percentOfValue}
                          format={(n) => n.toFixed(2)}
                        />
                      </span>
                    </div>
                    <div className="rounded-lg border border-slate-200 p-4 flex items-center justify-between gap-4">
                      <span className="text-sm text-slate-600">
                        <strong>{pctPart}</strong> is what percent of <strong>{pctWhole}</strong>?
                      </span>
                      <span className="text-xl font-bold font-mono text-cyan-600">
                        <AnimatedNumber
                          value={pctResult.whatPercentIsAOfB}
                          format={(n) => `${n.toFixed(2)}%`}
                        />
                      </span>
                    </div>
                    <div className="rounded-lg border border-slate-200 p-4 flex items-center justify-between gap-4">
                      <span className="text-sm text-slate-600">
                        Percentage change from <strong>{pctPart}</strong> to <strong>{pctWhole}</strong>
                      </span>
                      <span className="text-xl font-bold font-mono text-slate-900">
                        <AnimatedNumber
                          value={pctResult.percentageChange}
                          format={(n) => `${n > 0 ? '+' : ''}${n.toFixed(2)}%`}
                        />
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {activeKey === 'currency' && (
                <div className="space-y-6">
                  <h3 className="text-base font-bold text-slate-900">Currency Conversion Summary</h3>
                  <div className="rounded-xl border border-cyan-500/30 bg-cyan-50/40 p-6">
                    <p className="text-xs font-semibold text-slate-500">
                      {curResult.amount.toLocaleString('en-IN')} {curResult.fromCurrency} equals
                    </p>
                    <p className="mt-2 text-3xl font-bold font-mono text-slate-950">
                      <AnimatedNumber
                        value={curResult.convertedAmount}
                        format={(n) =>
                          `${REFERENCE_CURRENCY_RATES_TO_INR[curResult.toCurrency]?.symbol || ''}${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })} ${curResult.toCurrency}`
                        }
                      />
                    </p>
                    <p className="mt-2 text-xs font-mono text-slate-600">
                      Exchange Rate Applied: 1 {curResult.fromCurrency} = {curResult.exchangeRateUsed}{' '}
                      {curResult.toCurrency}
                    </p>
                  </div>

                  <div className="overflow-hidden rounded-lg border border-slate-200">
                    <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                      <thead className="bg-slate-50">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold text-slate-700">Currency</th>
                          <th className="px-4 py-2.5 font-semibold text-slate-700 text-right">
                            Reference Rate (INR)
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {Object.values(REFERENCE_CURRENCY_RATES_TO_INR).map((item) => (
                          <tr key={item.code}>
                            <td className="px-4 py-2 text-slate-800">
                              {item.code} — {item.name}
                            </td>
                            <td className="px-4 py-2 text-right font-mono tabular-nums text-slate-700">
                              ₹{item.rateInINR.toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};
