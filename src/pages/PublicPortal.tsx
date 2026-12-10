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
  Landmark,
  Briefcase,
  Percent,
  Scale,
  PiggyBank,
  LineChart,
  Gamepad2,
  Coins,
  Trophy,
  Volume2,
  Compass,
  Award,
  HeartHandshake,
} from 'lucide-react';
import { useAuth, type PublicCourseSummary } from '../context/AuthContext';
import { SectionScroller } from '../components/SectionScroller';
import { GoogleAuthButton } from '../components/GoogleAuthButton';
import { BrandLogo } from '../components/BrandLogo';
import { PublicInteractiveChallenge } from '../components/PublicInteractiveChallenge';
import { SafeMarkdown } from '../components/SafeMarkdown';
import { ReadAloudBar, SpeakButton } from '../components/ReadAloudBar';
import { RevealSection } from '../components/MotionPrimitives';
import { PUBLIC_TOPICS, calculateMiniSip } from '../utils/publicChallenges';
import { validateUsername } from '../utils/usernameValidation';
import { sanitizeInternalRedirect } from '../utils/redirectUtils';
import type { EducationalResource, Chapter, LearningContent } from '../types/models';

// ============================================================================
// 1. HOMEPAGE — 6 Focused, Curated Sections
// ============================================================================

const HOME_TOPIC_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  'money-banking': Landmark,
  'business-accounting': Briefcase,
  'loans-interest': Percent,
  'taxes-government': Scale,
  'saving-investing': PiggyBank,
  'financial-markets': LineChart,
};

type ExperienceTabId = 'lessons' | 'challenges' | 'quizzes' | 'calculators' | 'progress';

const EXPERIENCE_TABS: Array<{
  id: ExperienceTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'lessons', label: 'Interactive lessons', icon: BookOpen },
  { id: 'challenges', label: 'Daily challenges', icon: Gamepad2 },
  { id: 'quizzes', label: 'Financial quizzes', icon: HelpCircle },
  { id: 'calculators', label: 'Calculators & simulators', icon: Calculator },
  { id: 'progress', label: 'Achievements & progress', icon: Trophy },
];

export const HomePage: React.FC = () => {
  const { overview, user } = useAuth();
  const brandName = overview?.branding.brandName || 'CoinEdu';

  const [activeExperience, setActiveExperience] = useState<ExperienceTabId>('lessons');
  const [miniSipAmount, setMiniSipAmount] = useState(2000);
  const [miniSipYears, setMiniSipYears] = useState(10);
  const miniSipResult = calculateMiniSip(miniSipAmount, 12, miniSipYears);

  const howSteps = [
    {
      number: '01',
      title: 'Discover',
      caption: 'Pick a real-world money topic that actually sparks your curiosity.',
      previewLabel: '6 Topics · Beginner Friendly',
      icon: Compass,
    },
    {
      number: '02',
      title: 'Play',
      caption: 'Test your instincts on daily scenarios, quizzes, and live calculators.',
      previewLabel: '30-Sec Scenarios & Tools',
      icon: Gamepad2,
    },
    {
      number: '03',
      title: 'Learn',
      caption: 'Move through bite-sized chapters with Read Aloud narration and flashcards.',
      previewLabel: 'Short Chapters · Audio Ready',
      icon: BookOpen,
    },
    {
      number: '04',
      title: 'Progress',
      caption: 'Build streaks, earn Coins, and track every concept you master.',
      previewLabel: 'Coins · Streaks · Levels',
      icon: Award,
    },
  ];

  return (
    <div className="bg-slate-50 text-slate-900">
      {/* ================================================================ */}
      {/* SECTION A — HERO                                                 */}
      {/* ================================================================ */}
      <section className="relative overflow-hidden border-b border-slate-800 bg-[#0A1124] text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 right-0 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-24 h-80 w-80 rounded-full bg-amber-400/5 blur-3xl"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Hero Copy */}
            <div className="lg:col-span-7">
              <motion.h1
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-black leading-[1.06] tracking-tight text-white text-balance"
              >
                Understand the money behind everything.
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
                className="mt-5 max-w-xl text-base sm:text-lg leading-relaxed text-slate-300"
              >
                Explore money, banking, business, taxes and finance through interactive lessons, challenges and experiences.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
                className="mt-8 flex flex-wrap items-center gap-4"
              >
                <Link
                  to={user ? '/student' : '/register'}
                  className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-6 py-3.5 text-sm font-bold text-slate-950 hover:bg-cyan-300 transition-all active:scale-[0.98]"
                >
                  <span>{user ? 'Continue Learning' : 'Get Started'}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>

                {!user ? (
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/60 px-5 py-3.5 text-sm font-semibold text-white hover:border-slate-500 hover:bg-slate-800/80 transition-colors"
                  >
                    <span>Sign In</span>
                  </Link>
                ) : (
                  <Link
                    to="/explore"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/60 px-5 py-3.5 text-sm font-semibold text-white hover:border-slate-500 hover:bg-slate-800/80 transition-colors"
                  >
                    <span>Explore Topics</span>
                  </Link>
                )}

                <a
                  href="#try-challenge"
                  className="text-xs font-semibold text-slate-300 hover:text-cyan-400 transition-colors px-1 py-2"
                >
                  Try a 30-sec challenge ↓
                </a>
              </motion.div>

              <p className="mt-7 text-xs text-slate-400">
                Free to start · Built for learners aged 15–21 & curious beginners · Interactive tools open right away
              </p>
            </div>

            {/* Compact Visual Preview of the Learning Experience */}
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-5 flex flex-col items-center lg:items-end"
            >
              <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl shadow-slate-950/60">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-cyan-400">Chapter 01 · Money & Inflation</span>
                  <span className="inline-flex items-center gap-1 text-amber-300 tabular-nums">
                    <Coins className="h-3.5 w-3.5" />
                    +25 Coins
                  </span>
                </div>

                <h2 className="mt-2 font-display text-lg font-bold text-white leading-snug">
                  Why ₹10,000 today buys less next year
                </h2>

                <div className="mt-5 space-y-2.5">
                  {[
                    { title: '1. Savings interest vs. rising prices', status: 'Done', done: true },
                    { title: '2. Real vs. nominal purchasing power', status: 'Done', done: true },
                    { title: '3. Quick check: Beat the bank', status: 'Play →', done: false },
                  ].map((lesson) => (
                    <div
                      key={lesson.title}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                        lesson.done
                          ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-200'
                          : 'border-cyan-400/35 bg-cyan-400/10 text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <CheckCircle2
                          className={`h-3.5 w-3.5 shrink-0 ${
                            lesson.done ? 'text-emerald-400' : 'text-cyan-400'
                          }`}
                        />
                        <span>{lesson.title}</span>
                      </span>
                      <span className="text-[11px] font-semibold shrink-0">{lesson.status}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-5 border-t border-slate-800 pt-4">
                  <div className="flex items-center gap-3">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
                      <div className="h-full w-2/3 rounded-full bg-cyan-400" />
                    </div>
                    <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                      2 / 3 lessons
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="inline-flex items-center gap-1.5 text-slate-300">
                      <Volume2 className="h-3.5 w-3.5 text-cyan-400" />
                      Read Aloud ready
                    </span>
                    <a
                      href="#try-challenge"
                      className="font-semibold text-cyan-400 hover:text-cyan-300"
                    >
                      Try question below →
                    </a>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* SECTION B — TRY SOMETHING INTERACTIVE                            */}
      {/* ================================================================ */}
      <RevealSection className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div id="try-challenge" className="scroll-mt-24">
          <div className="mb-8 text-center">
            <h2 className="font-display text-3xl sm:text-4xl font-black tracking-tight text-slate-900 text-balance">
              Test your instincts before you join.
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-slate-600 max-w-xl mx-auto">
              Real financial intuition starts with one question. Pick an option to see how {brandName} teaches.
            </p>
          </div>

          <PublicInteractiveChallenge isLoggedIn={Boolean(user)} />
        </div>
      </RevealSection>

      {/* ================================================================ */}
      {/* SECTION C — WHAT CAN YOU EXPLORE? (6 Clean Topic Cards)          */}
      {/* ================================================================ */}
      <section className="border-y border-slate-200 bg-white">
        <RevealSection className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="font-display text-3xl sm:text-4xl font-black tracking-tight text-slate-900 text-balance">
              Six pillars of real-world money.
            </h2>
            <Link
              to="/explore"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-700 hover:text-cyan-800 whitespace-nowrap"
            >
              <span>Browse all topics</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {PUBLIC_TOPICS.map((topic) => {
              const Icon = HOME_TOPIC_ICONS[topic.id] || Compass;
              return (
                <Link
                  key={topic.id}
                  to={`/explore?topic=${topic.id}`}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/50 p-6 transition-all hover:border-cyan-400 hover:bg-white hover:shadow-md"
                >
                  <div>
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0A1124] text-cyan-400 transition-transform group-hover:scale-105">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-5 font-display text-lg font-bold text-slate-900 group-hover:text-cyan-800">
                      {topic.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {topic.shortDescription}
                    </p>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-slate-200/70 pt-3.5 text-xs font-semibold text-slate-500 group-hover:text-cyan-700">
                    <span>Inside: {topic.exampleConcept}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </Link>
              );
            })}
          </div>
        </RevealSection>
      </section>

      {/* ================================================================ */}
      {/* SECTION D — HOW COINEDU WORKS (4 Visual Steps)                   */}
      {/* ================================================================ */}
      <RevealSection className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl sm:text-4xl font-black tracking-tight text-slate-900 text-balance">
            How {brandName} works.
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {howSteps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.number}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-cyan-700">
                      {step.number}
                    </span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-900">
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                  <h3 className="mt-5 font-display text-xl font-bold text-slate-900">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {step.caption}
                  </p>
                </div>
                <p className="mt-5 border-t border-slate-100 pt-3 text-[11px] font-semibold text-slate-500">
                  {step.previewLabel}
                </p>
              </div>
            );
          })}
        </div>
      </RevealSection>

      {/* ================================================================ */}
      {/* SECTION E — EXPLORE THE EXPERIENCE (Curated Interactive Tabs)    */}
      {/* ================================================================ */}
      <section className="border-y border-slate-800 bg-[#0A1124] text-white">
        <RevealSection className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl sm:text-4xl font-black tracking-tight text-white text-balance">
                Everything you need to build real money confidence.
              </h2>
            </div>
            <Link
              to="/tools"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-400 hover:text-cyan-300 whitespace-nowrap"
            >
              <span>Try public calculators now</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <SectionScroller
            items={EXPERIENCE_TABS.map((tab) => ({ id: tab.id, label: tab.label }))}
            activeId={activeExperience}
            onChange={(nextId) => setActiveExperience(nextId)}
            prevAriaLabel="Previous feature preview"
            nextAriaLabel="Next feature preview"
            className="mt-8"
          />

          {/* Curated Preview Surface */}
          <div className="mt-6 rounded-3xl border border-slate-800 bg-slate-900/70 p-6 sm:p-8">
            {activeExperience === 'lessons' && (
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-center">
                <div className="lg:col-span-6 space-y-4">
                  <h3 className="font-display text-2xl font-black text-white">
                    Short, visual lessons you can read or listen to.
                  </h3>
                  <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                    Every course breaks complex finance into clear 5-minute chapters with plain examples, real Indian rupee scenarios, and built-in Read Aloud audio.
                  </p>
                  <Link
                    to="/explore"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-400 hover:text-cyan-300"
                  >
                    <span>Preview course outlines</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
                <div className="lg:col-span-6 rounded-2xl border border-slate-800 bg-[#0A1124] p-5 space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-semibold text-white">Chapter 02 · Smart Banking & UPI</span>
                    <span className="inline-flex items-center gap-1 text-cyan-400">
                      <Volume2 className="h-3.5 w-3.5" /> Read Aloud
                    </span>
                  </div>
                  {[
                    { title: '1. Savings vs. Current vs. FD Accounts', done: true },
                    { title: '2. How Inflation Erodes Idle Cash', done: true },
                    { title: '3. Spotting UPI & Phishing Scams', done: false },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className={`flex items-center justify-between rounded-xl border px-4 py-3 text-xs font-medium ${
                        item.done
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                          : 'border-cyan-500/40 bg-cyan-500/10 text-white'
                      }`}
                    >
                      <span>{item.title}</span>
                      <span>{item.done ? 'Completed' : 'Up next →'}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeExperience === 'challenges' && (
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-center">
                <div className="lg:col-span-6 space-y-4">
                  <h3 className="font-display text-2xl font-black text-white">
                    Make a decision, see the real-world outcome.
                  </h3>
                  <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                    Practice real choices—like comparing credit cards, budgeting a first stipend, or evaluating an investment pitch—without risking a single rupee.
                  </p>
                  <Link
                    to={user ? '/student?tab=play' : '/register'}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-400 hover:text-cyan-300"
                  >
                    <span>{user ? 'Open Play Arena' : 'Start playing free'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
                <div className="lg:col-span-6 rounded-2xl border border-slate-800 bg-[#0A1124] p-5 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-amber-300">Daily Scenario · Streak Day 4</span>
                    <span className="font-semibold text-cyan-400 tabular-nums">+25 Coins</span>
                  </div>
                  <p className="text-sm font-semibold text-white">
                    “Your first internship pays ₹15,000/month. What is the strongest first step before buying stocks?”
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-xs">
                    <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-emerald-200 font-medium">
                      Build a 3-month emergency buffer first
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-slate-400">
                      Put 100% into a trending stock tip
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeExperience === 'quizzes' && (
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-center">
                <div className="lg:col-span-6 space-y-4">
                  <h3 className="font-display text-2xl font-black text-white">
                    Lock in concepts with quick checks and flashcards.
                  </h3>
                  <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                    Every quiz explains the “why” behind each answer, and spaced-repetition flashcards help you remember financial terms effortlessly.
                  </p>
                  <Link
                    to="/resources?tab=glossary"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-400 hover:text-cyan-300"
                  >
                    <span>Browse financial glossary</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
                <div className="lg:col-span-6 rounded-2xl border border-slate-800 bg-[#0A1124] p-5 space-y-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Flashcard Preview · Flip to review</span>
                    <span className="text-emerald-400 font-semibold">Mastered · 88%</span>
                  </div>
                  <div className="rounded-xl border border-cyan-500/30 bg-slate-900/90 p-4">
                    <p className="text-xs font-semibold text-cyan-400">Term: Compounding</p>
                    <p className="mt-1.5 text-sm text-slate-200">
                      Earning returns not only on your original money, but also on the returns you already earned—accelerating growth over time.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeExperience === 'calculators' && (
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-center">
                <div className="lg:col-span-5 space-y-4">
                  <h3 className="font-display text-2xl font-black text-white">
                    See the math behind saving, loans, and inflation.
                  </h3>
                  <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                    Move the sliders to see how a small monthly SIP grows at 12% estimated annual return—then try all 9 calculators anytime.
                  </p>
                  <Link
                    to="/tools"
                    className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-300 transition-colors"
                  >
                    <span>Open all 9 calculators</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
                <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-[#0A1124] p-5 space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block">
                      <div className="flex justify-between text-xs font-semibold text-slate-300">
                        <span>Monthly SIP</span>
                        <span className="text-cyan-400 tabular-nums">
                          ₹{miniSipAmount.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={500}
                        max={20000}
                        step={500}
                        value={miniSipAmount}
                        onChange={(e) => setMiniSipAmount(Number(e.target.value))}
                        className="mt-2 w-full accent-cyan-400 cursor-pointer"
                      />
                    </label>
                    <label className="block">
                      <div className="flex justify-between text-xs font-semibold text-slate-300">
                        <span>Time horizon</span>
                        <span className="text-cyan-400 tabular-nums">{miniSipYears} years</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={25}
                        step={1}
                        value={miniSipYears}
                        onChange={(e) => setMiniSipYears(Number(e.target.value))}
                        className="mt-2 w-full accent-cyan-400 cursor-pointer"
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-3 gap-3 border-t border-slate-800 pt-4 text-center">
                    <div>
                      <p className="text-[11px] text-slate-400">Invested</p>
                      <p className="mt-1 font-display text-base sm:text-lg font-bold text-white tabular-nums">
                        ₹{miniSipResult.invested.toLocaleString('en-IN')}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-400">Est. Gains (12%)</p>
                      <p className="mt-1 font-display text-base sm:text-lg font-bold text-emerald-400 tabular-nums">
                        ₹{miniSipResult.gains.toLocaleString('en-IN')}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-400">Total Value</p>
                      <p className="mt-1 font-display text-base sm:text-lg font-bold text-cyan-400 tabular-nums">
                        ₹{miniSipResult.estimatedValue.toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeExperience === 'progress' && (
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-center">
                <div className="lg:col-span-6 space-y-4">
                  <h3 className="font-display text-2xl font-black text-white">
                    Watch your financial skills level up over time.
                  </h3>
                  <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                    Every completed lesson, quiz, and daily challenge earns Coins and milestones—keeping consistency effortless without turning learning into clutter.
                  </p>
                  <Link
                    to={user ? '/student?tab=profile' : '/register'}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-400 hover:text-cyan-300"
                  >
                    <span>{user ? 'View your progress' : 'Create your free profile'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
                <div className="lg:col-span-6 rounded-2xl border border-slate-800 bg-[#0A1124] p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-slate-400">Learner Rank</p>
                      <p className="font-display text-lg font-bold text-white">
                        Level 4 · Smart Saver
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-400">Coins Earned</p>
                      <p className="font-display text-lg font-bold text-amber-400 tabular-nums">
                        420 Coins
                      </p>
                    </div>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-cyan-400 to-amber-400" />
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-semibold text-slate-300">
                    <div className="rounded-lg border border-slate-800 bg-slate-900 py-2">
                      First Lesson
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-slate-900 py-2">
                      Quiz Whiz
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-slate-900 py-2">
                      5-Day Streak
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </RevealSection>
      </section>

      {/* ================================================================ */}
      {/* SECTION F — FINAL CALL TO ACTION                                 */}
      {/* ================================================================ */}
      <section className="bg-white">
        <RevealSection className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24 text-center">
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-slate-900 text-balance">
            Ready to understand the world of money?
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate-600 max-w-xl mx-auto">
            Start learning with interactive lessons, real-world challenges, and financial tools—free and at your own pace.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              to={user ? '/student' : '/register'}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0A1124] px-7 py-3.5 text-sm font-bold text-white hover:bg-slate-800 transition-all active:scale-[0.98]"
            >
              <span>{user ? 'Open Student Portal' : 'Get Started'}</span>
              <ArrowRight className="h-4 w-4 text-cyan-400" />
            </Link>
            <Link
              to="/explore"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
            >
              <span>Explore Topics</span>
            </Link>
          </div>
        </RevealSection>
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

          {/* Category Scroller & Search Control */}
          <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <SectionScroller
              items={[
                { id: 'ALL', label: 'All Categories' },
                ...categories.map((cat) => ({ id: cat.id, label: cat.name })),
              ]}
              activeId={selectedCategory}
              onChange={(nextCat) => {
                if (nextCat === 'ALL') {
                  setSearchParams({});
                } else {
                  setSearchParams({ category: nextCat });
                }
              }}
              prevAriaLabel="Previous course category"
              nextAriaLabel="Next course category"
            />
            <div className="relative w-full md:w-80">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="search"
                aria-label="Search courses"
                placeholder="Search courses..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 pl-9 pr-3 py-2.5 text-xs text-white placeholder:text-slate-400 focus:border-cyan-400 focus:outline-hidden"
              />
            </div>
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
  const [activeArticleSpeech, setActiveArticleSpeech] = useState<string | null>(null);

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

                  <div className="mt-5">
                    <ReadAloudBar
                      sessionId={`article:${activeArticle.id}`}
                      title={activeArticle.title}
                      markdownContent={activeArticle.contentBody}
                      label="Listen to this guide"
                      onActiveSegmentTextChange={setActiveArticleSpeech}
                    />
                  </div>

                  <div className="mt-6">
                    <SafeMarkdown
                      content={activeArticle.contentBody}
                      activeSpeechText={activeArticleSpeech}
                    />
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
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-base font-bold text-slate-900">{item.term}</h3>
                    <SpeakButton
                      sessionId={`public-glossary:${item.id}`}
                      text={`${item.term}. ${item.definition} Example: ${item.example}`}
                      label="Listen"
                    />
                  </div>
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
  const { overview, user } = useAuth();
  const brandName = overview?.branding.brandName || 'CoinEdu';

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Compact Warm Hero */}
      <section className="border-b border-slate-800 bg-[#0A1124] py-14 sm:py-16 text-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white text-balance">
              Money shouldn’t feel like a secret club.
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-300 leading-relaxed">
              {brandName} is an interactive financial learning platform built to help teenagers, young adults, and everyday beginners understand how money actually works in real life.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 pt-12 sm:px-6 lg:px-8 space-y-8">
        {/* Why CoinEdu Exists */}
        <section className="rounded-3xl border border-slate-200 bg-white p-7 sm:p-9">
          <h2 className="font-display text-2xl font-black tracking-tight text-slate-900">
            Real-world money skills, explained clearly.
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
            Most people leave school knowing equations they rarely touch, yet nobody explains how bank interest, inflation, GST, EMIs, or compounding actually affect everyday life. {brandName} exists to close that gap—replacing intimidating jargon and dry textbooks with short interactive lessons, practical scenarios, and live calculators anyone can experiment with.
          </p>
        </section>

        {/* Who It Is For & What It Teaches */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <section className="rounded-3xl border border-slate-200 bg-white p-7">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0A1124] text-cyan-400">
              <GraduationCap className="h-5 w-5" />
            </div>
            <h2 className="mt-4 font-display text-xl font-bold text-slate-900">
              Who {brandName} is designed for
            </h2>
            <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
              Primarily teenagers and young adults aged <strong>15–21</strong>—high schoolers, college students, and first-time earners—as well as any beginner who wants a calm, honest, jargon-free starting point.
            </p>
            <p className="mt-3 text-xs text-slate-500">
              You can explore calculators, guides, and course previews with zero sign-up, or create a free student account to save progress and earn Coins.
            </p>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-7">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0A1124] text-cyan-400">
              <Compass className="h-5 w-5" />
            </div>
            <h2 className="mt-4 font-display text-xl font-bold text-slate-900">
              What you can learn here
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              {PUBLIC_TOPICS.map((topic) => (
                <li key={topic.id} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-cyan-600 mt-0.5" />
                  <span>
                    <strong className="text-slate-900">{topic.title}:</strong> {topic.shortDescription}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Educational Integrity & Youth Safety */}
        <section className="rounded-3xl border border-slate-200 bg-white p-7 sm:p-9">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
              <HeartHandshake className="h-5 w-5" />
            </div>
            <div className="space-y-3">
              <h2 className="font-display text-xl font-bold text-slate-900">
                Built for trust, safety, and honest education
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {brandName} is strictly an educational platform—never a broker, trading app, or financial advisor. We never sell student personal data, we run zero third-party ad trackers, and we encourage parents and learners under 18 to review our safety standards together.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-semibold">
                <Link
                  to="/privacy-policy#youth-safety"
                  className="text-cyan-700 hover:text-cyan-800 underline underline-offset-4"
                >
                  Privacy & Safety for Young Learners
                </Link>
                <Link
                  to="/terms-of-service#financial-disclaimer"
                  className="text-slate-700 hover:text-slate-900 underline underline-offset-4"
                >
                  Educational Disclaimer
                </Link>
                <a
                  href="mailto:support@coinedu.in"
                  className="text-slate-700 hover:text-slate-900 underline underline-offset-4"
                >
                  Contact support@coinedu.in
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Next Step CTA */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-800 bg-[#0A1124] p-7 text-white">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Ready to see what’s inside?
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Explore our 6 core topics or jump straight into a free student account.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/explore"
              className="rounded-xl border border-slate-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Explore Topics
            </Link>
            <Link
              to={user ? '/student' : '/register'}
              className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-400 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-300"
            >
              <span>{user ? 'Open Student Portal' : 'Get Started Free'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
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
