import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Zap,
  Trophy,
  Layers,
  Award,
  Coins,
  RotateCcw,
} from 'lucide-react';
import { SpeakButton } from './ReadAloudBar';
import { playSoundEffect } from '../utils/soundEffects';
import {
  FINANCIAL_PLAY_CHALLENGES,
  type DailyChallengeItem,
  type FinancialPlayChallenge,
  type StudentGamificationRecord,
} from '../utils/studentGamification';
import type { Course } from '../types/models';

interface EnrolledCourseEntry {
  enrolment: { id: string; status: string; enrolledAt: string };
  course: Course & { categoryName: string };
  progressPercentage: number;
  completedCount: number;
  totalContentCount: number;
}

interface StudentPlayHubProps {
  dailyChallenge: DailyChallengeItem;
  dailyCompletedToday: boolean;
  gamification: StudentGamificationRecord;
  enrolledCourses: EnrolledCourseEntry[];
  onCompleteDaily: () => void;
  onCompletePlayChallenge: (challenge: FinancialPlayChallenge) => void;
}

export const StudentPlayHub: React.FC<StudentPlayHubProps> = ({
  dailyChallenge,
  dailyCompletedToday,
  gamification,
  enrolledCourses,
  onCompleteDaily,
  onCompletePlayChallenge,
}) => {
  // Daily challenge interactive state
  const [dailySelected, setDailySelected] = useState<number | null>(null);
  const [dailySubmitted, setDailySubmitted] = useState(false);

  // Financial Play Challenges interactive state
  const [activeChallengeId, setActiveChallengeId] = useState<string | null>(null);
  const [challengeSelected, setChallengeSelected] = useState<number | null>(null);
  const [challengeSubmitted, setChallengeSubmitted] = useState(false);

  const activeChallenge =
    FINANCIAL_PLAY_CHALLENGES.find((c) => c.id === activeChallengeId) || null;

  const handleDailySelect = (idx: number) => {
    if (dailySubmitted || dailyCompletedToday) return;
    setDailySelected(idx);
    playSoundEffect('selectAnswer');
  };

  const handleDailySubmit = () => {
    if (dailySelected === null || dailySubmitted) return;
    setDailySubmitted(true);
    const isRight = dailySelected === dailyChallenge.correctIndex;
    if (isRight) {
      playSoundEffect('dailyChallengeComplete');
      onCompleteDaily();
    } else {
      playSoundEffect('incorrect');
    }
  };

  const handleOpenChallenge = (challenge: FinancialPlayChallenge) => {
    setActiveChallengeId(challenge.id);
    setChallengeSelected(null);
    setChallengeSubmitted(false);
    playSoundEffect('startChallenge');
  };

  const handleSelectChallengeOption = (idx: number) => {
    if (challengeSubmitted) return;
    setChallengeSelected(idx);
    playSoundEffect('selectAnswer');
  };

  const handleSubmitChallenge = () => {
    if (!activeChallenge || challengeSelected === null || challengeSubmitted) return;
    setChallengeSubmitted(true);
    const isWin = challengeSelected === activeChallenge.correctIndex;
    if (isWin) {
      playSoundEffect('winChallenge');
      onCompletePlayChallenge(activeChallenge);
    } else {
      playSoundEffect('loseChallenge');
    }
  };

  return (
    <div className="space-y-10">
      {/* 1. Today's Daily Challenge */}
      <section className="rounded-2xl border border-[#E6E3DC] bg-white p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E6E3DC] pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium text-[#6D28D9]">
              <Zap className="h-3.5 w-3.5 text-amber-500" />
              <span>Daily learning check</span>
              <span className="text-[#DDD9D0]">·</span>
              <span className="text-[#6E6A7C]">{dailyChallenge.topic}</span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#15131B]">
              Today&apos;s real-world money check
            </h2>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <SpeakButton
              sessionId={`daily-${dailyChallenge.id}`}
              text={`${dailyChallenge.prompt} ${dailyChallenge.options.map((o, i) => `Option ${i + 1}: ${o}`).join('. ')}`}
              label="Read question"
            />
            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-xs font-semibold text-amber-700">
              <Coins className="h-3.5 w-3.5 text-amber-500" />
              +{dailyChallenge.coinReward} Coins
            </span>
          </div>
        </div>

        <p className="text-[15.5px] font-medium text-[#15131B] leading-relaxed">
          {dailyChallenge.prompt}
        </p>

        {dailyCompletedToday && !dailySubmitted ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-emerald-950">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold">Today&apos;s daily check completed</p>
                <p className="mt-1 text-emerald-900/90 leading-relaxed text-[13.5px]">
                  {dailyChallenge.explanation}
                </p>
              </div>
            </div>
            <span className="font-mono text-xs font-semibold text-emerald-800 shrink-0">
              +{dailyChallenge.coinReward} Coins earned
            </span>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-2.5">
              {dailyChallenge.options.map((opt, idx) => {
                const isSelected = dailySelected === idx;
                const isCorrect = dailySubmitted && idx === dailyChallenge.correctIndex;
                const isWrongSelected =
                  dailySubmitted && isSelected && idx !== dailyChallenge.correctIndex;

                let cls =
                  'border-[#E6E3DC] bg-white hover:border-[#DDD9D0] hover:bg-[#FAF9F6] text-[#2B2836]';
                if (isCorrect) {
                  cls = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-medium';
                } else if (isWrongSelected) {
                  cls = 'border-red-400 bg-red-50 text-red-950 font-medium';
                } else if (isSelected) {
                  cls =
                    'border-[#6D28D9] bg-[#F5F3FF]/70 text-[#15131B] font-medium ring-1 ring-[#6D28D9]/25';
                }

                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={dailySubmitted}
                    onClick={() => handleDailySelect(idx)}
                    className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-[15px] transition-colors ${cls}`}
                  >
                    <span>{opt}</span>
                    {isCorrect && <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />}
                    {isWrongSelected && <XCircle className="h-4 w-4 text-red-600 shrink-0" />}
                  </button>
                );
              })}
            </div>

            {!dailySubmitted ? (
              <div className="pt-1 flex justify-end">
                <button
                  type="button"
                  disabled={dailySelected === null}
                  onClick={handleDailySubmit}
                  className="rounded-lg bg-[#15131B] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#2A2635] disabled:opacity-40 transition-colors"
                >
                  Check daily answer
                </button>
              </div>
            ) : (
              <div
                className={`rounded-xl border p-4 text-[13.5px] space-y-2 ${
                  dailySelected === dailyChallenge.correctIndex
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                    : 'border-amber-200 bg-amber-50 text-amber-950'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold">
                    {dailySelected === dailyChallenge.correctIndex
                      ? `Spot on — +${dailyChallenge.coinReward} Coins added to your balance.`
                      : 'Good try — here is the key principle:'}
                  </p>
                  <SpeakButton
                    sessionId={`daily-exp-${dailyChallenge.id}`}
                    text={dailyChallenge.explanation}
                    label="Listen"
                  />
                </div>
                <p className="leading-relaxed">{dailyChallenge.explanation}</p>
                {dailySelected !== dailyChallenge.correctIndex && (
                  <button
                    type="button"
                    onClick={() => {
                      setDailySelected(null);
                      setDailySubmitted(false);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15131B] hover:underline pt-1"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Try again to claim +{dailyChallenge.coinReward} Coins</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 2. Interactive Financial Decision Challenges */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#E6E3DC] pb-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#15131B]">
              Financial decision scenarios
            </h2>
            <p className="mt-1 text-sm text-[#474454]">
              Practice everyday money choices built for young adults and earn Coins for sound reasoning.
            </p>
          </div>
          <p className="font-mono tabular-nums text-xs font-medium text-[#6E6A7C]">
            {gamification.completedChallengeIds.length} / {FINANCIAL_PLAY_CHALLENGES.length} completed
          </p>
        </div>

        {/* Active Challenge Inline Stage */}
        {activeChallenge && (
          <div className="rounded-2xl border border-[#15131B] bg-white p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E6E3DC] pb-4">
              <div>
                <p className="text-xs font-medium text-[#6D28D9]">
                  {activeChallenge.category} · {activeChallenge.difficulty} · +{activeChallenge.coinReward} Coins
                </p>
                <h3 className="mt-1 font-display text-xl font-semibold text-[#15131B]">
                  {activeChallenge.title}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <SpeakButton
                  sessionId={`challenge-${activeChallenge.id}`}
                  text={`${activeChallenge.scenario} ${activeChallenge.question}`}
                  label="Read scenario"
                />
                <button
                  type="button"
                  onClick={() => setActiveChallengeId(null)}
                  className="rounded-lg border border-[#DDD9D0] bg-white px-3 py-1.5 text-xs font-medium text-[#474454] hover:bg-[#FAF9F6]"
                >
                  Close
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] p-4 sm:p-5 text-[15px] text-[#2B2836] leading-relaxed">
              {activeChallenge.scenario}
            </div>

            <p className="text-[15.5px] font-semibold text-[#15131B]">{activeChallenge.question}</p>

            <div className="space-y-2.5">
              {activeChallenge.options.map((opt, idx) => {
                const selected = challengeSelected === idx;
                const isCorrect = challengeSubmitted && idx === activeChallenge.correctIndex;
                const isWrong =
                  challengeSubmitted && selected && idx !== activeChallenge.correctIndex;

                let cls = 'border-[#E6E3DC] bg-white hover:bg-[#FAF9F6]';
                if (isCorrect) cls = 'border-emerald-500 bg-emerald-50';
                else if (isWrong) cls = 'border-red-400 bg-red-50';
                else if (selected)
                  cls = 'border-[#6D28D9] bg-[#F5F3FF]/70 ring-1 ring-[#6D28D9]/25';

                return (
                  <button
                    key={opt.label}
                    type="button"
                    disabled={challengeSubmitted}
                    onClick={() => handleSelectChallengeOption(idx)}
                    className={`w-full rounded-xl border p-4 text-left transition-colors ${cls}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-[#15131B]">{opt.label}</p>
                        <p className="mt-1 text-xs text-[#474454] leading-relaxed">{opt.detail}</p>
                      </div>
                      {isCorrect && <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />}
                      {isWrong && <XCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />}
                    </div>
                  </button>
                );
              })}
            </div>

            {!challengeSubmitted ? (
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={challengeSelected === null}
                  onClick={handleSubmitChallenge}
                  className="rounded-lg bg-[#6D28D9] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#5B21B6] disabled:opacity-40 transition-colors"
                >
                  Lock in decision
                </button>
              </div>
            ) : (
              <div
                className={`rounded-xl border p-4 text-[13.5px] space-y-2.5 ${
                  challengeSelected === activeChallenge.correctIndex
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                    : 'border-amber-200 bg-amber-50 text-amber-950'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold">
                    {challengeSelected === activeChallenge.correctIndex
                      ? `Smart call — you earned +${activeChallenge.coinReward} Coins.`
                      : 'Not the optimal choice — review the takeaway:'}
                  </p>
                  <SpeakButton
                    sessionId={`challenge-takeaway-${activeChallenge.id}`}
                    text={activeChallenge.takeaway}
                    label="Listen"
                  />
                </div>
                <p className="leading-relaxed">{activeChallenge.takeaway}</p>
                <div className="pt-1 flex flex-wrap items-center gap-3">
                  {challengeSelected !== activeChallenge.correctIndex && (
                    <button
                      type="button"
                      onClick={() => {
                        setChallengeSelected(null);
                        setChallengeSubmitted(false);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#15131B] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#2A2635]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Retry scenario</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveChallengeId(null)}
                    className="rounded-lg border border-[#DDD9D0] bg-white px-3.5 py-2 text-xs font-medium text-[#15131B] hover:bg-[#FAF9F6]"
                  >
                    Back to all scenarios
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Scenarios Editorial List */}
        <div className="divide-y divide-[#E6E3DC] rounded-2xl border border-[#E6E3DC] bg-white">
          {FINANCIAL_PLAY_CHALLENGES.map((ch) => {
            const done = gamification.completedChallengeIds.includes(ch.id);
            const isOpen = activeChallengeId === ch.id;
            return (
              <div
                key={ch.id}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:px-6 transition-colors ${
                  isOpen ? 'bg-[#F5F3FF]/50' : 'hover:bg-[#FAF9F6]/70'
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-medium text-[#6D28D9]">{ch.category}</span>
                    <span className="text-[#DDD9D0]">·</span>
                    <span className="text-[#6E6A7C]">{ch.difficulty}</span>
                  </div>
                  <h3 className="text-base font-semibold text-[#15131B]">{ch.title}</h3>
                  <p className="text-sm text-[#474454] line-clamp-2 leading-relaxed">
                    {ch.scenario}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pt-2 sm:pt-0">
                  <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-xs font-semibold">
                    {done ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="text-emerald-700">Completed</span>
                      </>
                    ) : (
                      <>
                        <Coins className="h-3.5 w-3.5 text-amber-500" />
                        <span className="text-amber-700">+{ch.coinReward} Coins</span>
                      </>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleOpenChallenge(ch)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#15131B] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#2A2635] transition-colors"
                  >
                    <span>{done ? 'Replay' : 'Play'}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Course Quizzes & Flashcard Drills */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-2xl border border-[#E6E3DC] bg-white p-6 sm:p-7 space-y-4">
          <div className="flex items-start justify-between gap-3 border-b border-[#E6E3DC] pb-4">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-semibold text-[#15131B]">
                Course quizzes &amp; flashcard drills
              </h2>
              <p className="mt-0.5 text-sm text-[#474454]">
                Jump straight into graded quizzes and 3D active-recall decks from your enrolled courses.
              </p>
            </div>
            <Award className="h-5 w-5 text-[#6D28D9] shrink-0 mt-1" />
          </div>

          {enrolledCourses.length === 0 ? (
            <div className="rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] p-6 text-center space-y-3">
              <p className="text-sm font-medium text-[#15131B]">
                Enrol in a free course to unlock course quizzes and flashcards.
              </p>
              <Link
                to="/courses"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#15131B] px-4 py-2 text-xs font-medium text-white hover:bg-[#2A2635]"
              >
                <span>Browse courses</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#E6E3DC]">
              {enrolledCourses.map((item) => (
                <div
                  key={item.course.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#6D28D9]">{item.course.categoryName}</p>
                    <p className="text-[15px] font-semibold text-[#15131B] truncate">
                      {item.course.title}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link
                      to={`/student/courses/${item.course.id}?mode=quiz`}
                      onClick={() => playSoundEffect('openActivity')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#6D28D9] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#5B21B6] transition-colors"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Take quiz</span>
                    </Link>
                    <Link
                      to={`/student/courses/${item.course.id}?mode=flashcards`}
                      onClick={() => playSoundEffect('openActivity')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDD9D0] bg-white px-3.5 py-2 text-xs font-medium text-[#15131B] hover:bg-[#FAF9F6] transition-colors"
                    >
                      <Layers className="h-3.5 w-3.5 text-[#6D28D9]" />
                      <span>Flashcards</span>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Arena Note */}
        <div className="lg:col-span-4 rounded-2xl border border-[#262330] bg-[#14121A] p-6 sm:p-7 text-white flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#C4B5FD]">
              <Trophy className="h-4 w-4" />
              <span>Coming next in Play</span>
            </div>
            <h3 className="font-display text-xl font-semibold text-white">
              Peer quiz leagues &amp; weekly sprints
            </h3>
            <p className="text-sm text-[#B8B4C4] leading-relaxed">
              Earn Coins from courses, daily checks, and scenarios today. Timed head-to-head finance sprints and weekly leagues are being built to join this space next.
            </p>
          </div>
          <div className="border-t border-[#262330] pt-4 text-xs text-[#918CA0]">
            Your streak and Coin balance stay linked to your CoinEdu account.
          </div>
        </div>
      </section>
    </div>
  );
};
