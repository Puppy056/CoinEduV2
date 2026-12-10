import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  BookOpen,
  Calculator,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  FileText,
  Video,
  Layers,
  Search,
  Calendar,
  ShieldCheck,
  GraduationCap,
  Clock,
  HelpCircle,
  Lock,
  Sparkles,
} from 'lucide-react';
import { useAuth, type PublicCourseSummary } from '../context/AuthContext';
import { SectionScroller } from '../components/SectionScroller';
import { GoogleAuthButton } from '../components/GoogleAuthButton';
import { BrandLogo } from '../components/BrandLogo';
import { SafeMarkdown } from '../components/SafeMarkdown';
import { RevealSection, AnimatedNumber } from '../components/MotionPrimitives';
import { calculateSIP } from '../utils/financialCalculators';
import { validateUsername } from '../utils/usernameValidation';
import { sanitizeInternalRedirect } from '../utils/redirectUtils';
import type { EducationalResource, Chapter, LearningContent } from '../types/models';

// ============================================================================
// 1. HOMEPAGE (All 11 requested sections)
// ============================================================================

export const HomePage: React.FC = () => {
  const { overview, user } = useAuth();
  const navigate = useNavigate();

  // Interactive SIP Mini-Preview on Homepage
  const [previewSipAmount, setPreviewSipAmount] = useState(5000);
  const [previewSipYears, setPreviewSipYears] = useState(10);
  const sipPreview = calculateSIP(previewSipAmount, 12, previewSipYears);

  const brandName = overview?.branding.brandName || 'CoinEdu';
  const domain = overview?.branding.domain || 'coinedu.in';
  const categories = overview?.categories || [];
  const courses = overview?.courses || [];
  const resources = overview?.resources || [];

  return (
    <div className="bg-slate-50 text-slate-900">
      {/* Section 2 & 3: CoinEdu Branding & Hero Section Introducing Financial Education */}
      <section className="relative overflow-hidden bg-[#0A1124] text-white border-b border-slate-800">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 right-0 h-80 w-80 rounded-full bg-cyan-500/10 blur-3xl"
        />
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-22">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-6">
              <motion.h1
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="font-display text-3xl font-black tracking-tight text-white sm:text-5xl leading-[1.12]"
              >
                Structured Financial Education for Everyday Decisions and Long-Term Literacy
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                className="max-w-2xl text-base sm:text-lg text-slate-300 leading-relaxed"
              >
                Learn personal finance, investing fundamentals, business accounting, economics, and financial markets through structured chapters, interactive quizzes, flashcards, and mathematical financial calculators.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-wrap items-center gap-4 pt-2"
              >
                <Link
                  to="/courses"
                  className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-cyan-400 transition-all active:scale-[0.98] whitespace-nowrap shrink-0"
                >
                  <span>Browse Available Courses</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                {!user ? (
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/80 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800 transition-all active:scale-[0.98] whitespace-nowrap shrink-0"
                  >
                    <span>Register Free Student Account</span>
                  </Link>
                ) : (
                  <Link
                    to={
                      user.roleName === 'ADMIN' || user.roleName === 'SUPER_ADMIN'
                        ? '/admin'
                        : '/student'
                    }
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/80 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800 transition-all active:scale-[0.98] whitespace-nowrap shrink-0"
                  >
                    <span>
                      {user.roleName === 'ADMIN' || user.roleName === 'SUPER_ADMIN'
                        ? 'Open Admin Dashboard'
                        : 'Open Student Dashboard'}
                    </span>
                  </Link>
                )}
              </motion.div>
            </div>

            {/* Restrained Animated Compounding Growth Illustration */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-5"
            >
              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div>
                    <p className="text-xs font-semibold text-cyan-400">Compounding Curve</p>
                    <p className="text-[11px] text-slate-400">Principal vs. Compound Growth Over Time</p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-amber-400 tabular-nums">
                    +12% p.a.
                  </span>
                </div>

                <svg
                  viewBox="0 0 360 170"
                  role="img"
                  aria-label="Animated financial compounding curve comparing linear principal contributions with exponential compound growth"
                  className="mt-4 w-full h-auto"
                >
                  <defs>
                    <linearGradient id="coineduCompoundFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.28" />
                      <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.01" />
                    </linearGradient>
                  </defs>
                  {/* Subtle horizontal guide lines */}
                  {[35, 75, 115, 150].map((y) => (
                    <line
                      key={y}
                      x1="12"
                      y1={y}
                      x2="348"
                      y2={y}
                      stroke="#1e293b"
                      strokeWidth="1"
                    />
                  ))}
                  {/* Area under compound curve */}
                  <motion.path
                    d="M 16 148 Q 130 136 220 96 T 344 24 L 344 150 L 16 150 Z"
                    fill="url(#coineduCompoundFill)"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.7, delay: 0.3 }}
                  />
                  {/* Linear principal baseline */}
                  <motion.path
                    d="M 16 148 L 344 92"
                    fill="none"
                    stroke="#64748b"
                    strokeWidth="2"
                    strokeDasharray="5 5"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.9, delay: 0.2, ease: 'easeOut' }}
                  />
                  {/* Compound growth curve */}
                  <motion.path
                    d="M 16 148 Q 130 136 220 96 T 344 24"
                    fill="none"
                    stroke="#22d3ee"
                    strokeWidth="3"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 1.05, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  />
                  {/* Endpoint highlight */}
                  <motion.circle
                    cx="344"
                    cy="24"
                    r="5"
                    fill="#fbbf24"
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.3, delay: 1.1 }}
                  />
                </svg>

                <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
                  <span>Year 1 · Foundation</span>
                  <span>Year 5 · Discipline</span>
                  <span className="text-cyan-400 font-semibold">Year 15 · Compounding</span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Section 4: Featured Courses */}
      <RevealSection className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
              Featured Financial Education Courses
            </h2>
          </div>
          <Link
            to="/courses"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-700 hover:text-cyan-800"
          >
            <span>Explore all {courses.length} courses</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {courses.slice(0, 6).map((course) => (
            <div
              key={course.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 hover:border-cyan-500/40 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
            >
              <div>
                <h3 className="text-lg font-bold text-slate-900">{course.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-3">
                  {course.summary}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100">
                <div className="flex items-center gap-3">
                  <Link
                    to={`/courses/${course.slug}`}
                    className="w-full rounded-lg bg-[#0A1124] px-4 py-2.5 text-center text-xs font-semibold text-white hover:bg-slate-800 transition-all active:scale-[0.98]"
                  >
                    View Course & Curriculum
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </RevealSection>

      {/* Section 5: Financial Education Categories */}
      <section className="border-y border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <h2 className="font-display text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
              Core Financial Literacy Domains & Topics
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Every category is organised into foundational topics designed to build practical financial competence step by step.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-6 flex flex-col justify-between"
              >
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{cat.name}</h3>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                    {cat.description}
                  </p>

                  <ul className="mt-4 space-y-1.5 text-xs text-slate-700">
                    {cat.topics.map((topic) => (
                      <li key={topic} className="flex items-start gap-2">
                        <span className="text-cyan-600 font-bold">·</span>
                        <span>{topic}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-3 border-t border-slate-200/80">
                  <Link
                    to={`/courses?category=${cat.id}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-700 hover:text-cyan-900"
                  >
                    <span>Browse {cat.name} courses</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 6: Popular Learning Resources */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
              Popular Financial Education Articles & Guides
            </h2>
          </div>
          <Link
            to="/resources"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-700 hover:text-cyan-800"
          >
            <span>Read all articles & financial glossary</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          {resources.map((res) => (
            <div
              key={res.id}
              className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between"
            >
              <div>
                <h3 className="text-lg font-bold text-slate-900">{res.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{res.summary}</p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-100">
                <Link
                  to={`/resources?article=${res.id}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 hover:text-cyan-700"
                >
                  <span>Read Full Educational Guide</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 7: Financial Calculators Preview */}
      <section className="bg-[#0A1124] text-white py-16 border-y border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
            <div className="lg:col-span-6 space-y-5">
              <h2 className="font-display text-2xl font-black tracking-tight sm:text-3xl">
                Interactive Financial Calculators with Transparent Assumptions
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Test compounding scenarios, loan EMIs, systematic investments, inflation erosion, savings goals, profit margins, and currency conversions directly in your browser.
              </p>

              <div className="grid grid-cols-2 gap-2.5 text-xs text-slate-300 pt-2">
                <Link to="/tools?calc=sip" className="rounded-lg border border-slate-800 bg-slate-900/70 px-3.5 py-2.5 hover:border-cyan-500/40">
                  01. SIP Calculator
                </Link>
                <Link to="/tools?calc=emi" className="rounded-lg border border-slate-800 bg-slate-900/70 px-3.5 py-2.5 hover:border-cyan-500/40">
                  02. EMI Calculator
                </Link>
                <Link to="/tools?calc=compound" className="rounded-lg border border-slate-800 bg-slate-900/70 px-3.5 py-2.5 hover:border-cyan-500/40">
                  03. Compound Interest
                </Link>
                <Link to="/tools?calc=inflation" className="rounded-lg border border-slate-800 bg-slate-900/70 px-3.5 py-2.5 hover:border-cyan-500/40">
                  04. Inflation Calculator
                </Link>
                <Link to="/tools?calc=return" className="rounded-lg border border-slate-800 bg-slate-900/70 px-3.5 py-2.5 hover:border-cyan-500/40">
                  05. Investment Return (CAGR)
                </Link>
                <Link to="/tools?calc=savings" className="rounded-lg border border-slate-800 bg-slate-900/70 px-3.5 py-2.5 hover:border-cyan-500/40">
                  06. Savings Goal Planner
                </Link>
              </div>

              <div className="pt-2">
                <Link
                  to="/tools"
                  className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-5 py-2.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition-colors"
                >
                  <span>Open All 10 Financial Calculators</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Interactive Live SIP Sandbox on Homepage */}
            <div className="lg:col-span-6 rounded-xl border border-slate-800 bg-slate-900 p-6">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-base font-bold text-white">Quick SIP Compounding Preview</h3>
                  <p className="text-xs text-slate-400">Assumed 12% p.a. illustrative return rate</p>
                </div>
                <Calculator className="h-5 w-5 text-cyan-400" />
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="home-sip-amount" className="block text-xs text-slate-300">
                    Monthly Investment (₹)
                  </label>
                  <input
                    id="home-sip-amount"
                    type="number"
                    min={500}
                    step={500}
                    value={previewSipAmount}
                    onChange={(e) => setPreviewSipAmount(Math.max(500, Number(e.target.value)))}
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums text-white"
                  />
                </div>
                <div>
                  <label htmlFor="home-sip-years" className="block text-xs text-slate-300">
                    Duration (Years)
                  </label>
                  <input
                    id="home-sip-years"
                    type="number"
                    min={1}
                    max={40}
                    value={previewSipYears}
                    onChange={(e) => setPreviewSipYears(Math.max(1, Number(e.target.value)))}
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums text-white"
                  />
                </div>
              </div>

              <div className="mt-6 grid grid-cols-3 gap-3 rounded-lg border border-slate-800 bg-slate-950/80 p-4">
                <div>
                  <p className="text-[11px] text-slate-400">Total Invested</p>
                  <p className="mt-1 text-sm font-bold font-mono text-white">
                    <AnimatedNumber
                      value={sipPreview.totalInvested}
                      format={(n) => `₹${Math.round(n).toLocaleString('en-IN')}`}
                    />
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-400">Est. Growth</p>
                  <p className="mt-1 text-sm font-bold font-mono text-cyan-400">
                    <AnimatedNumber
                      value={sipPreview.estimatedReturns}
                      format={(n) => `₹${Math.round(n).toLocaleString('en-IN')}`}
                    />
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-400">Est. Total Value</p>
                  <p className="mt-1 text-sm font-bold font-mono text-amber-400">
                    <AnimatedNumber
                      value={sipPreview.totalValue}
                      format={(n) => `₹${Math.round(n).toLocaleString('en-IN')}`}
                    />
                  </p>
                </div>
              </div>
              <p className="mt-3 text-[11px] text-slate-400">
                Educational calculation only; market returns are subject to risk and not guaranteed.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 8 & 9: Why Learn with CoinEdu & Learning Experience Overview */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-2xl font-black tracking-tight text-slate-900">
              Practical Financial Clarity Without Hype
            </h2>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              {brandName} is built around factual financial literacy—helping learners understand budgeting, compounding, accounting statements, taxation, and market risks without sales pitches or misleading claims.
            </p>
            <div className="mt-6 space-y-4">
              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <h3 className="text-sm font-bold text-slate-900">01. Open Public Exploration</h3>
                <p className="mt-1 text-xs text-slate-600">
                  Access financial calculators, the financial glossary, educational guides, and course outlines without forced registration walls.
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <h3 className="text-sm font-bold text-slate-900">02. Free Student Portal</h3>
                <p className="mt-1 text-xs text-slate-600">
                  Register a free student account to enrol in courses, track lesson completion, attempt graded quizzes, and practice with interactive flashcards.
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <h3 className="text-sm font-bold text-slate-900">03. Mathematically Verified Tools</h3>
                <p className="mt-1 text-xs text-slate-600">
                  Every calculator discloses its exact formula and underlying assumptions so you learn the mathematics behind financial decisions.
                </p>
              </div>
            </div>
          </div>

          <div>
            <h2 className="font-display text-2xl font-black tracking-tight text-slate-900">
              Structured Hierarchy: Courses → Chapters → Content
            </h2>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              Our course player keeps navigation clean and predictable so you always know where you are in a curriculum.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <h3 className="text-sm font-bold text-slate-900">Written, Video, PDF & Decks</h3>
                <p className="mt-1 text-xs text-slate-600">
                  Study structured written notes, video briefings, downloadable PDF worksheets, and slide presentations.
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <h3 className="text-sm font-bold text-slate-900">Interactive Quizzes</h3>
                <p className="mt-1 text-xs text-slate-600">
                  Validate comprehension with multiple-choice questions, instant score computation, and detailed explanations.
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <h3 className="text-sm font-bold text-slate-900">Course Flashcards</h3>
                <p className="mt-1 text-xs text-slate-600">
                  Reinforce definitions, accounting equations, and financial ratios with interactive question-and-answer cards.
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <h3 className="text-sm font-bold text-slate-900">Progress & Activity Tracking</h3>
                <p className="mt-1 text-xs text-slate-600">
                  Mark lessons as completed, review historical quiz performance, and receive recommendations based on actual study activity.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 10: About CoinEdu */}
      <section className="border-t border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-black tracking-tight text-slate-900">
                Dedicated to Accessible Financial Literacy ({domain})
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                {brandName} is built with a clear first priority: helping individuals and students master money, personal finance, business, economics, and financial markets through structured courses and interactive tools.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                to="/about"
                className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition-colors"
              >
                Read More About {brandName}
              </Link>
              <Link
                to="/courses"
                className="rounded-lg bg-[#0A1124] px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
              >
                Start Exploring Courses
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

// ============================================================================
// 2. BROWSE COURSES & PUBLIC COURSE DETAIL PAGE
// ============================================================================

export const CoursesPage: React.FC = () => {
  const { overview, user, authFetch } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const selectedCategory = searchParams.get('category') || 'ALL';
  const [searchQuery, setSearchQuery] = useState('');
  const [enrollingId, setEnrollingId] = useState<string | null>(null);

  const categories = overview?.categories || [];
  const courses = overview?.courses || [];

  const filteredCourses = courses.filter((course) => {
    const matchesCategory = selectedCategory === 'ALL' || course.categoryId === selectedCategory;
    const matchesSearch =
      !searchQuery.trim() ||
      course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      course.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
      course.categoryName.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleQuickEnrol = async (course: PublicCourseSummary) => {
    if (!user) {
      navigate(`/register?redirect=/student/courses/${course.id}`);
      return;
    }
    try {
      setEnrollingId(course.id);
      const res = await authFetch(`/api/student/enrol/${course.id}`, { method: 'POST' });
      if (res.ok) {
        navigate(`/student/courses/${course.id}`);
      }
    } finally {
      setEnrollingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <section className="bg-[#0A1124] text-white py-12 border-b border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h1 className="font-display text-3xl font-black tracking-tight sm:text-4xl">
            Structured Financial Education Courses
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base text-slate-300">
            Browse courses across Personal Finance, Investing Fundamentals, Business & Economics, Financial Markets, and Financial Literacy. All courses are free for registered students.
          </p>

          {/* Search Control */}
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <div className="relative w-full md:w-80">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="search"
                aria-label="Search courses"
                placeholder="Search courses..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-400 focus:border-cyan-400 focus:outline-hidden"
              />
            </div>
            {selectedCategory !== 'ALL' && (
              <button
                type="button"
                onClick={() => setSearchParams({})}
                className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 transition-colors"
              >
                Show all courses
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        {filteredCourses.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
            <p className="text-base font-bold text-slate-900">No matching courses found</p>
            <p className="mt-1 text-xs text-slate-500">
              Try clearing your search filter or selecting another financial education category.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSearchParams({});
              }}
              className="mt-4 rounded-lg bg-[#0A1124] px-4 py-2 text-xs font-semibold text-white"
            >
              Show All Courses
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredCourses.map((course) => (
              <div
                key={course.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-2xs"
              >
                <div>
                  {course.thumbnailUrl && (
                    <img
                      src={course.thumbnailUrl}
                      alt={course.title}
                      referrerPolicy="no-referrer"
                      className="mb-4 h-40 w-full rounded-lg object-cover border border-slate-100"
                    />
                  )}
                  <h2 className="text-lg font-bold text-slate-900">{course.title}</h2>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{course.summary}</p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100">
                  <div className="grid grid-cols-2 gap-2.5">
                    <Link
                      to={`/courses/${course.slug}`}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-center text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
                    >
                      Course Outline
                    </Link>
                    <button
                      type="button"
                      disabled={enrollingId === course.id}
                      onClick={() => handleQuickEnrol(course)}
                      className="rounded-lg bg-cyan-500 px-3 py-2 text-center text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition-colors"
                    >
                      {enrollingId === course.id
                        ? 'Enrolling...'
                        : user
                        ? 'Enrol & Start'
                        : 'Free Enrol'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const CourseDetailPage: React.FC = () => {
  const { slugOrId } = useParams<{ slugOrId: string }>();
  const { user, authFetch } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<{
    course: PublicCourseSummary;
    chapters: (Chapter & { contents: Pick<LearningContent, 'id' | 'title' | 'contentType' | 'durationMinutes'>[] })[];
    quizzesCount: number;
    flashcardsCount: number;
  } | null>(null);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const res = await fetch(`/api/public/courses/${slugOrId}`);
        if (!res.ok) {
          setError('Course not found.');
          return;
        }
        const data = await res.json();
        setDetail(data);
      } catch {
        setError('Unable to load course details.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [slugOrId]);

  const handleEnrolAndOpen = async () => {
    if (!detail) return;
    if (!user) {
      navigate(`/register?redirect=/student/courses/${detail.course.id}`);
      return;
    }
    await authFetch(`/api/student/enrol/${detail.course.id}`, { method: 'POST' });
    navigate(`/student/courses/${detail.course.id}`);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-slate-600">
        Loading course structure...
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-slate-900">{error || 'Course unavailable'}</h1>
        <Link to="/courses" className="mt-4 inline-block text-xs font-semibold text-cyan-700">
          ← Return to Course Catalogue
        </Link>
      </div>
    );
  }

  const { course, chapters, quizzesCount, flashcardsCount } = detail;

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <section className="bg-[#0A1124] text-white py-12 border-b border-slate-800">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <Link to="/courses" className="text-xs font-semibold text-cyan-400 hover:underline">
            ← Back to All Courses
          </Link>
          <h1 className="mt-4 font-display text-3xl font-black tracking-tight sm:text-4xl">{course.title}</h1>
          <p className="mt-4 text-base text-slate-300 leading-relaxed max-w-3xl">
            {course.description}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-4 text-xs font-mono text-slate-300">
            <span>{chapters.length} Chapters</span>
            <span aria-hidden="true">·</span>
            <span>{quizzesCount} {quizzesCount === 1 ? 'Quiz' : 'Quizzes'}</span>
            <span aria-hidden="true">·</span>
            <span>{flashcardsCount} {flashcardsCount === 1 ? 'Flashcard' : 'Flashcards'}</span>
            <span aria-hidden="true">·</span>
            <span className="text-cyan-400 font-semibold">{course.level}</span>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={handleEnrolAndOpen}
              className="rounded-lg bg-cyan-500 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-cyan-400 transition-colors"
            >
              {user ? 'Enrol & Launch Course Player' : 'Register Free to Enrol & Start Course'}
            </button>
          </div>
        </div>
      </section>

      {/* Curriculum Hierarchy: Courses -> Chapters -> Content */}
      <div className="mx-auto max-w-5xl px-4 pt-10 sm:px-6 lg:px-8">
        <h2 className="text-xl font-bold text-slate-900">
          Course Curriculum (Chapters & Learning Content)
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Exact structure: Course → Chapters → Learning Content
        </p>

        <div className="mt-6 space-y-5">
          {chapters.map((ch) => (
            <div key={ch.id} className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900">{ch.title}</h3>
                  <p className="mt-0.5 text-xs text-slate-500">{ch.summary}</p>
                </div>
                <span className="text-xs font-mono text-slate-500 tabular-nums shrink-0">
                  {ch.contents.length} Learning Items
                </span>
              </div>

              <ul className="mt-4 divide-y divide-slate-100">
                {ch.contents.map((cnt, idx) => (
                  <li key={cnt.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono text-slate-400 tabular-nums">
                        0{idx + 1}
                      </span>
                      <span className="font-medium text-slate-800">{cnt.title}</span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-500 font-mono tabular-nums shrink-0">
                      <span>{cnt.contentType}</span>
                      <span aria-hidden="true">·</span>
                      <span>{cnt.durationMinutes} min</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. PUBLIC RESOURCES, GLOSSARY & LIVE EVENTS PAGE
// ============================================================================

export const ResourcesPage: React.FC = () => {
  const { overview, user, authFetch } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'articles';
  const selectedArticleId = searchParams.get('article');

  const [glossaryQuery, setGlossaryQuery] = useState('');
  const [savedResourceIds, setSavedResourceIds] = useState<string[]>([]);

  const resources = overview?.resources || [];
  const glossary = overview?.glossary || [];
  const events = overview?.events || [];

  const activeArticle: EducationalResource | undefined =
    resources.find((r) => r.id === selectedArticleId) || resources[0];

  const filteredGlossary = glossary.filter(
    (g) =>
      !glossaryQuery.trim() ||
      g.term.toLowerCase().includes(glossaryQuery.toLowerCase()) ||
      g.definition.toLowerCase().includes(glossaryQuery.toLowerCase()) ||
      g.category.toLowerCase().includes(glossaryQuery.toLowerCase())
  );

  const handleToggleSaveResource = async (resourceId: string) => {
    if (!user) return;
    const res = await authFetch(`/api/student/saved-resources/${resourceId}`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setSavedResourceIds(data.savedResourceIds || []);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <section className="bg-[#0A1124] text-white py-12 border-b border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h1 className="font-display text-3xl font-black tracking-tight sm:text-4xl">
            Financial Articles, Glossary & Live Learning Events
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base text-slate-300">
            Explore publicly accessible articles, financial terminology definitions, and scheduled live learning sessions without registration barriers.
          </p>

          <SectionScroller
            items={[
              { id: 'articles', label: 'Educational Articles & Guides' },
              { id: 'glossary', label: 'Financial Glossary' },
              { id: 'events', label: 'Live Classes & Events' },
            ]}
            activeId={activeTab}
            onChange={(nextTab) => setSearchParams({ tab: nextTab })}
            prevAriaLabel="Previous resource section"
            nextAriaLabel="Next resource section"
            className="mt-8"
          />
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
        {activeTab === 'articles' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-3">
              <h2 className="text-sm font-bold text-slate-700">Available Educational Guides</h2>
              {resources.map((res) => {
                const isSelected = activeArticle?.id === res.id;
                return (
                  <button
                    key={res.id}
                    type="button"
                    onClick={() => setSearchParams({ tab: 'articles', article: res.id })}
                    className={`w-full text-left rounded-xl border p-4 transition-colors ${
                      isSelected
                        ? 'border-cyan-600 bg-white shadow-xs'
                        : 'border-slate-200 bg-white/70 hover:bg-white'
                    }`}
                  >
                    <h3 className="text-base font-bold text-slate-900">{res.title}</h3>
                    <p className="mt-1 text-xs text-slate-600 line-clamp-2">{res.summary}</p>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7">
              {activeArticle ? (
                <article className="rounded-xl border border-slate-200 bg-white p-8 shadow-2xs">
                  <div className="flex items-start justify-between gap-4">
                    <h2 className="text-2xl font-bold text-slate-900">{activeArticle.title}</h2>
                    {user && (
                      <button
                        type="button"
                        onClick={() => handleToggleSaveResource(activeArticle.id)}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 shrink-0"
                      >
                        {savedResourceIds.includes(activeArticle.id)
                          ? 'Saved in Student Portal'
                          : 'Save Resource'}
                      </button>
                    )}
                  </div>
                  <p className="mt-2 text-sm font-medium text-slate-600">{activeArticle.summary}</p>

                  <div className="mt-6">
                    <SafeMarkdown content={activeArticle.contentBody} />
                  </div>
                </article>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  Select an educational article to read.
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'glossary' && (
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Financial Education Glossary</h2>
                <p className="text-xs text-slate-500">
                  Clear definitions and practical real-world examples for essential financial terms.
                </p>
              </div>
              <div className="relative w-full sm:w-80">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="search"
                  aria-label="Search glossary terms"
                  placeholder="Search term or definition..."
                  value={glossaryQuery}
                  onChange={(e) => setGlossaryQuery(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredGlossary.map((item) => (
                <div key={item.id} className="rounded-xl border border-slate-200 bg-white p-5">
                  <h3 className="text-base font-bold text-slate-900">{item.term}</h3>
                  <p className="mt-2 text-sm text-slate-700 leading-relaxed">{item.definition}</p>
                  <p className="mt-3 pt-2 border-t border-slate-100 text-xs text-slate-500">
                    <strong className="text-slate-700">Example:</strong> {item.example}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'events' && (
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Live Classes & Upcoming Learning Events
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Live sessions and workshops configured by CoinEdu administrators appear here.
            </p>

            {events.length === 0 ? (
              <div className="mt-6 rounded-xl border border-slate-200 bg-white p-10 text-center">
                <Calendar className="mx-auto h-8 w-8 text-cyan-600" />
                <h3 className="mt-3 text-base font-bold text-slate-900">
                  No Live Classes Currently Scheduled
                </h3>
                <p className="mt-1 max-w-lg mx-auto text-xs text-slate-500 leading-relaxed">
                  CoinEdu does not display unscheduled placeholder dates. All self-paced courses, quizzes, flashcards, and financial calculators are available 24/7. Administrators can schedule upcoming live sessions from the Admin Portal.
                </p>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
                {events.map((ev) => (
                  <div key={ev.id} className="rounded-xl border border-slate-200 bg-white p-6">
                    <h3 className="text-lg font-bold text-slate-900">{ev.title}</h3>
                    <p className="mt-1 text-sm text-slate-600">{ev.description}</p>
                    <p className="mt-3 text-xs font-mono text-slate-700">
                      Scheduled: {ev.scheduledDate}
                    </p>
                    {ev.joinUrl && (
                      <a
                        href={ev.joinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-4 inline-block rounded-lg bg-[#0A1124] px-4 py-2 text-xs font-semibold text-white"
                      >
                        Join Session
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

// ============================================================================
// 4. ABOUT COINEDU PAGE
// ============================================================================

export const AboutPage: React.FC = () => {
  const { overview } = useAuth();
  const brandName = overview?.branding.brandName || 'CoinEdu';
  const domain = overview?.branding.domain || 'coinedu.in';

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <section className="bg-[#0A1124] text-white py-14 border-b border-slate-800">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <h1 className="font-display text-3xl font-black tracking-tight sm:text-4xl">
            About {brandName} — Financial Education and Learning Platform
          </h1>
          <p className="mt-4 text-base text-slate-300 leading-relaxed">
            {brandName} is built to help learners master personal finance, investing fundamentals, business accounting, economics, and financial literacy through structured courses, assessments, and interactive tools.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-4 pt-10 sm:px-6 lg:px-8 space-y-8">
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
          <h2 className="text-lg font-bold text-slate-900">Primary Educational Focus</h2>
          <p className="text-sm text-slate-700 leading-relaxed">
            Financial literacy is a foundational life skill. {brandName} organizes financial education into clear, structured learning tracks—Personal Finance, Investing Fundamentals, Business and Economics, Financial Markets, and Financial Literacy—so learners can progress at their own pace without hidden paywalls or misleading claims.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
          <h2 className="text-lg font-bold text-slate-900">Three Unified Portals</h2>
          <ul className="space-y-2 text-sm text-slate-700">
            <li>
              <strong>1. Public Portal:</strong> Open access to course descriptions, financial articles, glossary terms, and all 10 mathematical financial calculators without requiring registration.
            </li>
            <li>
              <strong>2. Student Portal:</strong> Free student account registration providing course enrolment, chapter and lesson progress tracking, graded quizzes with explanations, interactive flashcards, and saved favourites.
            </li>
            <li>
              <strong>3. Administrator Portal:</strong> Server-authorized administration for managing categories, courses, chapters, learning content, quizzes, flashcards, student access, and activity logs.
            </li>
          </ul>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
          <h2 className="text-lg font-bold text-slate-900">Platform Architecture & Future Roadmap</h2>
          <p className="text-sm text-slate-700 leading-relaxed">
            In its initial release, {brandName} focuses exclusively on core financial education, economics, business literacy, and mathematical calculators. The platform architecture is designed modularly so future educational expansions can be introduced cleanly in later phases.
          </p>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 5. AUTHENTICATION PAGES (Login, Free Student Registration, Admin Bootstrap)
// ============================================================================

const AuthGlassShell: React.FC<{
  isProcessing: boolean;
  processingLabel: string;
  children: React.ReactNode;
}> = ({ isProcessing, processingLabel, children }) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="relative min-h-[84vh] overflow-hidden bg-slate-100 flex items-center justify-center px-4 py-12">
      {/* Soft ambient CoinEdu depth shapes behind frosted glass card */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-24 -left-20 h-80 w-80 rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="absolute -bottom-28 -right-16 h-96 w-96 rounded-full bg-[#0A1124]/15 blur-3xl" />
        <div className="absolute inset-0 bg-white/35 backdrop-blur-[3px]" />
      </div>

      <motion.div
        initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, filter: 'blur(8px)', y: 10 }}
        animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, filter: 'blur(0px)', y: 0 }}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
        className={`relative z-10 w-full max-w-md rounded-2xl border border-white/80 bg-white/85 p-8 shadow-xl ring-1 ring-slate-900/5 backdrop-blur-md transition-[filter] duration-300 ${
          isProcessing && !prefersReducedMotion ? 'blur-[2px]' : ''
        }`}
      >
        {children}
      </motion.div>

      <AnimatePresence>
        {isProcessing && (
          <motion.div
            key="auth-processing-blur"
            aria-live="polite"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/25 backdrop-blur-[6px]"
          >
            <div className="flex items-center gap-3 rounded-xl border border-slate-700/80 bg-[#0A1124]/95 px-5 py-3 text-xs font-semibold text-white shadow-2xl">
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent" />
              <span>{processingLabel}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const LoginPage: React.FC = () => {
  const { user, sessionLoading, setSession, overview } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTarget = searchParams.get('redirect') || '';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const safeRedirectTarget = redirectTarget
    ? sanitizeInternalRedirect(redirectTarget, '')
    : '';

  // Already logged-in users go straight to their role dashboard with no welcome animation
  useEffect(() => {
    if (!sessionLoading && user) {
      if (safeRedirectTarget) {
        navigate(safeRedirectTarget, { replace: true });
      } else if (user.roleName === 'ADMIN' || user.roleName === 'SUPER_ADMIN') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/student', { replace: true });
      }
    }
  }, [user, sessionLoading, navigate, safeRedirectTarget]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      setSubmitting(true);
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Invalid credentials.');
        return;
      }
      setSession(data.token, data.user, {
        triggerWelcome: true,
        isFirstLogin: Boolean(data.isFirstLogin),
      });
      if (safeRedirectTarget) {
        navigate(safeRedirectTarget);
      } else if (data.user.roleName === 'ADMIN' || data.user.roleName === 'SUPER_ADMIN') {
        navigate('/admin');
      } else {
        navigate('/student');
      }
    } catch {
      setError('Network error while signing in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthGlassShell
      isProcessing={submitting || googleLoading}
      processingLabel="Signing in to CoinEdu..."
    >
      <div className="flex items-center gap-2.5">
        <BrandLogo size="sm" />
        <h1 className="text-xl font-bold text-slate-900">Sign In to CoinEdu</h1>
      </div>
      <p className="mt-2 text-xs text-slate-500">
        Access your Student Portal dashboard or authorized Administrator Portal.
      </p>

      {error && (
        <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      <div className="mt-5">
        <GoogleAuthButton
          mode="login"
          redirectTarget={redirectTarget}
          onError={(msg) => setError(msg || null)}
          onLoadingChange={setGoogleLoading}
        />
      </div>

        <div className="relative my-5 flex items-center">
          <div className="flex-1 border-t border-slate-200" />
          <span className="px-3 text-[11px] font-medium text-slate-400">or sign in with email</span>
          <div className="flex-1 border-t border-slate-200" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700">
              Email Address or @username
            </label>
            <input
              id="login-email"
              type="text"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com or @username"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-semibold text-cyan-700 hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-[#0A1124] py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition-all active:scale-[0.99]"
          >
            {submitting ? 'Signing In...' : 'Login'}
          </button>
        </form>

        <div className="mt-6 border-t border-slate-100 pt-4 space-y-2 text-xs text-slate-600">
          <p>
            New to CoinEdu?{' '}
            <Link to="/register" className="font-semibold text-cyan-700 hover:underline">
              Register a free student account
            </Link>
          </p>
          {!overview?.adminBootstrapped && (
            <p>
              Setting up the platform for the first time?{' '}
              <Link to="/admin/bootstrap" className="font-semibold text-amber-700 hover:underline">
                Complete Initial Administrator Setup
              </Link>
            </p>
          )}
        </div>
    </AuthGlassShell>
  );
};

export const RegisterPage: React.FC = () => {
  const { user, sessionLoading, setSession } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTarget = searchParams.get('redirect') || '/student';

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [usernameCheck, setUsernameCheck] = useState<{
    checking: boolean;
    available: boolean | null;
    error: string | null;
  }>({ checking: false, available: null, error: null });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [acceptedLegal, setAcceptedLegal] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  useEffect(() => {
    if (!sessionLoading && user) {
      if (user.roleName === 'ADMIN' || user.roleName === 'SUPER_ADMIN') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/student', { replace: true });
      }
    }
  }, [user, sessionLoading, navigate]);

  useEffect(() => {
    const trimmed = username.trim();
    if (!trimmed) {
      setUsernameCheck({ checking: false, available: null, error: null });
      return;
    }
    const local = validateUsername(trimmed);
    if (!local.valid) {
      setUsernameCheck({
        checking: false,
        available: false,
        error: local.error || 'Invalid username format.',
      });
      return;
    }

    let cancelled = false;
    setUsernameCheck({ checking: true, available: null, error: null });
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/auth/username-available?username=${encodeURIComponent(local.normalized)}`
        );
        const data = await res.json();
        if (!cancelled) {
          setUsernameCheck({
            checking: false,
            available: Boolean(data.available),
            error: data.available ? null : data.error || 'This username is already taken.',
          });
        }
      } catch {
        if (!cancelled) {
          setUsernameCheck({ checking: false, available: null, error: null });
        }
      }
    }, 280);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [username]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const localUsername = validateUsername(username);
    if (!localUsername.valid) {
      setError(localUsername.error || 'Please choose a valid username.');
      return;
    }
    if (!acceptedLegal) {
      setError('Please confirm that you agree to the CoinEdu Terms of Service and Privacy Policy.');
      return;
    }
    try {
      setSubmitting(true);
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          username: localUsername.normalized,
          email,
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not register account.');
        return;
      }
      setSession(data.token, data.user, {
        triggerWelcome: true,
        isFirstLogin: true,
      });
      navigate(sanitizeInternalRedirect(redirectTarget, '/student'));
    } catch {
      setError('Network error during registration. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthGlassShell
      isProcessing={submitting || googleLoading}
      processingLabel="Creating your CoinEdu account..."
    >
      <div className="flex items-center gap-2.5">
        <BrandLogo size="sm" />
        <h1 className="text-xl font-bold text-slate-900">Free Student Registration</h1>
      </div>
      <p className="mt-2 text-xs text-slate-500">
        Create your personal student account to enrol in free financial education courses, attempt quizzes, use flashcards, and join community discussions.
      </p>

      {error && (
        <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      <div className="mt-5">
        <GoogleAuthButton
          mode="register"
          redirectTarget={redirectTarget}
          onError={(msg) => setError(msg || null)}
          onLoadingChange={setGoogleLoading}
        />
        <p className="mt-1.5 text-[11px] text-slate-500 text-center leading-relaxed">
          New Google students will choose their own CoinEdu Full Name & @username right after sign-in. By continuing with Google, you agree to CoinEdu’s{' '}
          <Link to="/terms-of-service" className="font-semibold text-cyan-700 hover:underline">
            Terms of Service
          </Link>{' '}
          and{' '}
          <Link to="/privacy-policy" className="font-semibold text-cyan-700 hover:underline">
            Privacy Policy
          </Link>
          .
        </p>
      </div>

        <div className="relative my-5 flex items-center">
          <div className="flex-1 border-t border-slate-200" />
          <span className="px-3 text-[11px] font-medium text-slate-400">or register with email</span>
          <div className="flex-1 border-t border-slate-200" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-semibold text-slate-700">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter your full name"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reg-username" className="block text-xs font-semibold text-slate-700">
              Username
            </label>
            <div className="relative mt-1.5">
              <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-semibold text-slate-400">
                @
              </span>
              <input
                id="reg-username"
                type="text"
                required
                minLength={3}
                maxLength={24}
                value={username}
                onChange={(e) => setUsername(e.target.value.replace(/^@+/, ''))}
                placeholder="your_username"
                className="w-full rounded-lg border border-slate-300 py-2.5 pl-8 pr-3.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
              />
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              3–24 characters (letters, numbers, underscores). Used publicly in Community.
            </p>
            {usernameCheck.checking && (
              <p className="mt-1 text-xs text-slate-500">Checking username availability...</p>
            )}
            {!usernameCheck.checking && usernameCheck.available === true && (
              <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                @{validateUsername(username).normalized} is available
              </p>
            )}
            {!usernameCheck.checking && usernameCheck.error && (
              <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-red-600">
                <AlertCircle className="h-3.5 w-3.5" />
                {usernameCheck.error}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-semibold text-slate-700">
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@example.com"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-xs font-semibold text-slate-700">
              Password (minimum 8 characters)
            </label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
            />
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-3">
            <label htmlFor="reg-legal-consent" className="flex items-start gap-2.5 cursor-pointer">
              <input
                id="reg-legal-consent"
                type="checkbox"
                required
                checked={acceptedLegal}
                onChange={(e) => setAcceptedLegal(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
              />
              <span className="text-xs leading-relaxed text-slate-600">
                I have read and agree to CoinEdu’s{' '}
                <Link
                  to="/terms-of-service"
                  className="font-semibold text-cyan-700 hover:underline"
                >
                  Terms of Service
                </Link>{' '}
                and{' '}
                <Link
                  to="/privacy-policy"
                  className="font-semibold text-cyan-700 hover:underline"
                >
                  Privacy Policy
                </Link>
                , and I understand that CoinEdu provides educational content only and does not offer financial, investment, or trading advice.
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting || usernameCheck.available === false}
            className="w-full rounded-lg bg-cyan-500 py-2.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-60 transition-all active:scale-[0.99]"
          >
            {submitting ? 'Creating Student Account...' : 'Create Free Student Account'}
          </button>
        </form>

      <div className="mt-6 border-t border-slate-100 pt-4 text-xs text-slate-600">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-cyan-700 hover:underline">
          Sign in here
        </Link>
      </div>
    </AuthGlassShell>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const [identifier, setIdentifier] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmittedMessage(null);
    try {
      setSubmitting(true);
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not submit your recovery request.');
        return;
      }
      setSubmittedMessage(
        data.message ||
          'If an active account matches that email or username, an account recovery request has been logged for your CoinEdu administrator to issue a one-time password reset link.'
      );
      setIdentifier('');
    } catch {
      setError('Network error while submitting your request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthGlassShell
      isProcessing={submitting}
      processingLabel="Submitting account recovery request..."
    >
      <div className="flex items-center gap-2.5">
        <BrandLogo size="sm" />
        <h1 className="text-xl font-bold text-slate-900">Account Recovery</h1>
      </div>
      <p className="mt-2 text-xs text-slate-600 leading-relaxed">
        Enter your registered email address or @username. A recovery request will be queued so an authorized CoinEdu administrator can issue a single-use, 30-minute password reset link.
      </p>

      {error && (
        <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {submittedMessage ? (
        <div className="mt-5 space-y-4">
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900 leading-relaxed">
            <p className="font-semibold">Recovery Request Recorded</p>
            <p className="mt-1">{submittedMessage}</p>
          </div>
          <Link
            to="/login"
            className="block w-full rounded-lg bg-[#0A1124] py-2.5 text-center text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
          >
            Return to Sign In
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="forgot-identifier" className="block text-xs font-semibold text-slate-700">
              Registered Email Address or @username
            </label>
            <input
              id="forgot-identifier"
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="you@example.com or @username"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-[#0A1124] py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition-all active:scale-[0.99]"
          >
            {submitting ? 'Submitting Request...' : 'Request Password Reset Link'}
          </button>
        </form>
      )}

      <div className="mt-6 border-t border-slate-100 pt-4 text-xs text-slate-600">
        Remembered your password?{' '}
        <Link to="/login" className="font-semibold text-cyan-700 hover:underline">
          Back to Sign In
        </Link>
      </div>
    </AuthGlassShell>
  );
};

export const ResetPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const [verifying, setVerifying] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [tokenHint, setTokenHint] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function verifyToken() {
      if (!token) {
        setTokenValid(false);
        setVerifying(false);
        return;
      }
      try {
        const res = await fetch(
          `/api/auth/reset-password/verify?token=${encodeURIComponent(token)}`
        );
        const data = await res.json();
        if (!cancelled) {
          setTokenValid(Boolean(res.ok && data.valid));
          setTokenHint(data.emailHint || null);
        }
      } catch {
        if (!cancelled) setTokenValid(false);
      } finally {
        if (!cancelled) setVerifying(false);
      }
    }
    verifyToken();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not reset password. The link may have expired.');
        return;
      }
      setSuccess(true);
    } catch {
      setError('Network error while updating your password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthGlassShell
      isProcessing={submitting}
      processingLabel="Updating your CoinEdu password..."
    >
      <div className="flex items-center gap-2.5">
        <BrandLogo size="sm" />
        <h1 className="text-xl font-bold text-slate-900">Set New Password</h1>
      </div>

      {verifying ? (
        <p className="mt-5 text-xs text-slate-600">Validating your one-time password reset link...</p>
      ) : success ? (
        <div className="mt-5 space-y-4">
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
            <p className="font-semibold">Password Updated Successfully</p>
            <p className="mt-1">
              Your new password is active and this reset link has been permanently consumed.
            </p>
          </div>
          <Link
            to="/login"
            className="block w-full rounded-lg bg-[#0A1124] py-2.5 text-center text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
          >
            Sign In with New Password
          </Link>
        </div>
      ) : !tokenValid ? (
        <div className="mt-5 space-y-4">
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-xs text-red-800">
            <p className="font-semibold">Invalid or Expired Reset Link</p>
            <p className="mt-1">
              This password reset link is missing, expired, or has already been used. Please request a fresh recovery link.
            </p>
          </div>
          <Link
            to="/forgot-password"
            className="block w-full rounded-lg bg-[#0A1124] py-2.5 text-center text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
          >
            Request a New Reset Link
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {tokenHint && (
            <p className="text-xs text-slate-600">
              Resetting password for <strong className="text-slate-900">{tokenHint}</strong>
            </p>
          )}
          {error && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="reset-new-password" className="block text-xs font-semibold text-slate-700">
              New Password (minimum 8 characters)
            </label>
            <input
              id="reset-new-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reset-confirm-password" className="block text-xs font-semibold text-slate-700">
              Confirm New Password
            </label>
            <input
              id="reset-confirm-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your new password"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-cyan-500 py-2.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition-all active:scale-[0.99]"
          >
            {submitting ? 'Updating Password...' : 'Update Password'}
          </button>
        </form>
      )}
    </AuthGlassShell>
  );
};

export const AdminBootstrapPage: React.FC = () => {
  const { setSession, refreshOverview } = useAuth();
  const navigate = useNavigate();

  const [statusLoading, setStatusLoading] = useState(true);
  const [adminBootstrapped, setAdminBootstrapped] = useState(false);
  const [requiresSecret, setRequiresSecret] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [bootstrapSecret, setBootstrapSecret] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function checkStatus() {
      try {
        const res = await fetch('/api/auth/status');
        if (res.ok) {
          const data = await res.json();
          setAdminBootstrapped(Boolean(data.adminBootstrapped));
          setRequiresSecret(Boolean(data.requiresBootstrapSecret));
        }
      } finally {
        setStatusLoading(false);
      }
    }
    checkStatus();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      setSubmitting(true);
      const res = await fetch('/api/auth/bootstrap-admin', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, password, bootstrapSecret }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Administrator setup failed.');
        return;
      }
      setSession(data.token, data.user, {
        triggerWelcome: true,
        isFirstLogin: Boolean(data.isFirstLogin),
      });
      await refreshOverview();
      navigate('/admin');
    } catch {
      setError('Network error during administrator bootstrap.');
    } finally {
      setSubmitting(false);
    }
  };

  if (statusLoading) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center text-sm text-slate-600">
        Verifying administrator bootstrap status...
      </div>
    );
  }

  return (
    <div className="min-h-[80vh] bg-slate-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
        <div className="flex items-center gap-2 text-amber-600 text-xs font-semibold">
          <ShieldCheck className="h-4 w-4" />
          <span>Server-Side Administrator Bootstrap</span>
        </div>
        <h1 className="mt-1.5 text-xl font-bold text-slate-900">
          Initial Administrator Setup
        </h1>
        <p className="mt-2 text-xs text-slate-600 leading-relaxed">
          CoinEdu never hardcodes administrator credentials. Use this one-time server bootstrap procedure to provision the primary Super Administrator account.
        </p>

        {adminBootstrapped ? (
          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-5 text-xs text-slate-700 space-y-3">
            <p className="font-semibold text-slate-900">
              Initial Administrator Already Configured
            </p>
            <p>
              The primary Super Administrator account has already been claimed and the one-time setup endpoint is permanently locked. Please sign in through the standard login page.
            </p>
            <Link
              to="/login"
              className="inline-block rounded-lg bg-[#0A1124] px-4 py-2 text-xs font-semibold text-white"
            >
              Proceed to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="adm-name" className="block text-xs font-semibold text-slate-700">
                Administrator Full Name
              </label>
              <input
                id="adm-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="CoinEdu Administrator"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="adm-email" className="block text-xs font-semibold text-slate-700">
                Administrator Email
              </label>
              <input
                id="adm-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@coinedu.in"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="adm-pass" className="block text-xs font-semibold text-slate-700">
                Strong Password (min 8 characters)
              </label>
              <input
                id="adm-pass"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create administrator password"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900"
              />
            </div>

            {requiresSecret && (
              <div>
                <label htmlFor="adm-secret" className="block text-xs font-semibold text-slate-700">
                  Server Bootstrap Secret (INITIAL_ADMIN_BOOTSTRAP_SECRET)
                </label>
                <input
                  id="adm-secret"
                  type="password"
                  required
                  minLength={32}
                  value={bootstrapSecret}
                  onChange={(e) => setBootstrapSecret(e.target.value)}
                  placeholder="Enter configured 32+ character bootstrap secret"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Required in production (minimum 32 characters). Remove INITIAL_ADMIN_BOOTSTRAP_SECRET from your hosting environment variables after creating the first Super Admin.
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-[#0A1124] py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
            >
              {submitting ? 'Provisioning Administrator...' : 'Claim Initial Administrator Account'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
