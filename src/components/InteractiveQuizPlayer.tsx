import React, { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  XCircle,
  Clock,
  ChevronLeft,
  ChevronRight,
  Award,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { AnimatedNumber } from './MotionPrimitives';
import { SpeakButton } from './ReadAloudBar';
import { playSoundEffect } from '../utils/soundEffects';
import type { Quiz, QuizAttempt } from '../types/models';

interface CheckedQuestionFeedback {
  questionId: string;
  selectedAnswerId: string;
  correctAnswerId: string;
  isCorrect: boolean;
  explanation: string;
}

interface QuizAttemptResult {
  attempt: QuizAttempt;
  passed: boolean;
  passingPercentage: number;
  questionBreakdown: {
    questionId: string;
    questionText: string;
    marks: number;
    selectedAnswerId: string;
    correctAnswerId: string;
    isCorrect: boolean;
    explanation: string;
  }[];
}

interface InteractiveQuizPlayerProps {
  quiz: Quiz;
  authFetch: (url: string, options?: RequestInit) => Promise<Response>;
  onAttemptCompleted?: (attempt: QuizAttempt) => void;
}

export const InteractiveQuizPlayer: React.FC<InteractiveQuizPlayerProps> = ({
  quiz,
  authFetch,
  onAttemptCompleted,
}) => {
  const [questionIdx, setQuestionIdx] = useState(0);
  const [direction, setDirection] = useState(1);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [checkedMap, setCheckedMap] = useState<Record<string, CheckedQuestionFeedback>>({});
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [quizResult, setQuizResult] = useState<QuizAttemptResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Optional Timed Quiz Mode (45 seconds per question)
  const totalTimerSeconds = Math.max(45, quiz.questions.length * 45);
  const [timedMode, setTimedMode] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(totalTimerSeconds);

  // Reset when switching to a different quiz
  useEffect(() => {
    setQuestionIdx(0);
    setDirection(1);
    setSelectedAnswers({});
    setCheckedMap({});
    setQuizResult(null);
    setError(null);
    setTimedMode(false);
    setSecondsLeft(Math.max(45, quiz.questions.length * 45));
  }, [quiz.id, quiz.questions.length]);

  const submitFinalAttempt = useCallback(async () => {
    if (submitting || quizResult) return;
    setError(null);
    try {
      setSubmitting(true);
      const res = await authFetch(`/api/student/quizzes/${quiz.id}/attempt`, {
        method: 'POST',
        body: JSON.stringify({ answers: selectedAnswers }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not submit quiz attempt.');
        return;
      }
      setQuizResult(data as QuizAttemptResult);
      setTimedMode(false);
      if (data.passed) {
        playSoundEffect('quizPass');
      } else {
        playSoundEffect('completeAction');
      }
      if (onAttemptCompleted && data.attempt) {
        onAttemptCompleted(data.attempt as QuizAttempt);
      }
    } catch {
      setError('Network error while grading quiz. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }, [submitting, quizResult, authFetch, quiz.id, selectedAnswers, onAttemptCompleted]);

  // Countdown tick when timedMode is active
  useEffect(() => {
    if (!timedMode || quizResult) return;
    if (secondsLeft <= 0) {
      void submitFinalAttempt();
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [timedMode, secondsLeft, quizResult, submitFinalAttempt]);

  const questions = quiz.questions || [];
  const currentQuestion = questions[questionIdx];
  const answeredCount = Object.keys(selectedAnswers).length;
  const progressPct =
    questions.length > 0 ? Math.round(((questionIdx + 1) / questions.length) * 100) : 0;

  const handleCheckCurrentAnswer = async () => {
    if (!currentQuestion) return;
    const answerId = selectedAnswers[currentQuestion.id];
    if (!answerId) {
      setError('Please select an answer option first.');
      return;
    }
    setError(null);
    try {
      setCheckingId(currentQuestion.id);
      const res = await authFetch(`/api/student/quizzes/${quiz.id}/check-answer`, {
        method: 'POST',
        body: JSON.stringify({
          questionId: currentQuestion.id,
          answerId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to verify answer.');
        return;
      }
      const feedback = data as CheckedQuestionFeedback;
      setCheckedMap((prev) => ({ ...prev, [currentQuestion.id]: feedback }));
      playSoundEffect(feedback.isCorrect ? 'correct' : 'incorrect');
    } catch {
      setError('Network error while checking answer.');
    } finally {
      setCheckingId(null);
    }
  };

  const handleRestart = () => {
    setQuestionIdx(0);
    setDirection(1);
    setSelectedAnswers({});
    setCheckedMap({});
    setQuizResult(null);
    setError(null);
    setTimedMode(false);
    setSecondsLeft(totalTimerSeconds);
  };

  const formatClock = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins}:${rem.toString().padStart(2, '0')}`;
  };

  if (questions.length === 0) {
    return (
      <p className="text-sm text-[#6E6A7C]">
        No questions have been added to this quiz yet.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header + Optional Timer Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#E6E3DC] pb-5">
        <div>
          <p className="text-xs font-medium text-[#6D28D9]">
            Course assessment · Passing score {quiz.passingPercentage}% · {questions.length} questions
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#15131B]">
            {quiz.title}
          </h2>
          {quiz.description && (
            <p className="mt-1.5 text-sm text-[#474454]">{quiz.description}</p>
          )}
        </div>

        {!quizResult && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setTimedMode((prev) => {
                  const next = !prev;
                  if (next) setSecondsLeft(totalTimerSeconds);
                  return next;
                });
              }}
              aria-pressed={timedMode}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-all active:scale-95 ${
                timedMode
                  ? 'border-[#6D28D9] bg-[#F5F3FF] text-[#6D28D9]'
                  : 'border-[#DDD9D0] bg-white text-[#474454] hover:bg-[#FAF9F6] hover:text-[#15131B]'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span className="font-mono tabular-nums">
                {timedMode ? `Timer ${formatClock(secondsLeft)}` : 'Enable timer'}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Animated Timer Bar when enabled */}
      {timedMode && !quizResult && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-mono tabular-nums">
            <span className="text-[#6E6A7C]">Time remaining</span>
            <span className={secondsLeft <= 15 ? 'font-semibold text-red-600' : 'font-semibold text-[#6D28D9]'}>
              {formatClock(secondsLeft)}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F3F1EC]">
            <motion.div
              className={secondsLeft <= 15 ? 'h-full bg-red-500' : 'h-full bg-[#6D28D9]'}
              animate={{ width: `${Math.round((secondsLeft / totalTimerSeconds) * 100)}%` }}
              transition={{ duration: 0.4, ease: 'linear' }}
            />
          </div>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Completion Summary Animation */}
      {quizResult ? (
        <motion.div
          key="quiz-completion-summary"
          initial={{ opacity: 0, scale: 0.98, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-6"
        >
          <div
            className={`rounded-xl border p-6 ${
              quizResult.passed
                ? 'border-emerald-300 bg-emerald-50/70'
                : 'border-amber-300 bg-amber-50/70'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <motion.div
                  initial={{ scale: 0.7, rotate: -10 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 280, damping: 18 }}
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${
                    quizResult.passed
                      ? 'bg-emerald-600 text-white'
                      : 'bg-amber-600 text-white'
                  }`}
                >
                  {quizResult.passed ? (
                    <Sparkles className="h-5 w-5" />
                  ) : (
                    <Award className="h-5 w-5" />
                  )}
                </motion.div>
                <div>
                  <p className="text-xs font-medium text-[#474454]">
                    {quizResult.passed ? 'Assessment passed' : 'Review recommended'}
                  </p>
                  <h3 className="font-display text-2xl font-semibold tracking-tight text-[#15131B]">
                    Score:{' '}
                    <AnimatedNumber
                      value={quizResult.attempt.scorePercentage}
                      format={(n) => `${n.toFixed(1)}%`}
                    />
                  </h3>
                  <p className="mt-0.5 text-xs text-[#474454] font-mono tabular-nums">
                    {quizResult.attempt.earnedMarks} / {quizResult.attempt.totalMarks} marks earned · Passing threshold {quizResult.passingPercentage}%
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#15131B] px-4 py-2.5 text-xs font-medium text-white hover:bg-[#2A2635] transition-all active:scale-[0.98] shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Attempt quiz again</span>
              </button>
            </div>
          </div>

          {/* Question-by-Question Review */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-[#15131B]">Question-by-question review</h4>
            <div className="divide-y divide-[#E6E3DC] rounded-xl border border-[#E6E3DC] bg-white">
              {quizResult.questionBreakdown.map((qb, i) => (
                <div key={qb.questionId} className="p-4 sm:p-5 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-medium text-[#15131B]">
                      <span className="font-mono text-xs text-[#6E6A7C] mr-2">Q{i + 1}</span>
                      {qb.questionText}
                    </p>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                        qb.isCorrect ? 'text-emerald-700' : 'text-red-600'
                      }`}
                    >
                      {qb.isCorrect ? (
                        <>
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Correct</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4" />
                          <span>Incorrect</span>
                        </>
                      )}
                    </span>
                  </div>
                  {qb.explanation && (
                    <p className="text-[13.5px] text-[#474454] leading-relaxed">
                      <strong className="font-semibold text-[#15131B]">Explanation:</strong>{' '}
                      {qb.explanation}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      ) : (
        /* Interactive Step-by-Step Question Flow */
        <div className="space-y-5">
          {/* Animated Progress Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[#6E6A7C]">
              <span>
                Question {questionIdx + 1} of {questions.length}
              </span>
              <span>
                {answeredCount} of {questions.length} answered
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F3F1EC]">
              <motion.div
                className="h-full bg-[#6D28D9]"
                initial={false}
                animate={{ width: `${progressPct}%` }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
          </div>

          {/* Animated Question Transition */}
          <AnimatePresence mode="wait" custom={direction}>
            {currentQuestion && (
              <motion.div
                key={currentQuestion.id}
                custom={direction}
                initial={{ opacity: 0, x: direction * 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction * -20 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="rounded-xl border border-[#E6E3DC] bg-white p-5 sm:p-7 space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E6A7C]">
                  <span className="font-mono font-medium text-[#6D28D9]">
                    Question {String(questionIdx + 1).padStart(2, '0')}
                  </span>
                  <div className="flex items-center gap-2.5">
                    <SpeakButton
                      sessionId={`quiz-q-${currentQuestion.id}`}
                      text={`${currentQuestion.questionText}. ${currentQuestion.answers.map((a, i) => `Option ${i + 1}: ${a.answerText}`).join('. ')}`}
                      label="Read question"
                    />
                    <span className="font-mono tabular-nums">{currentQuestion.marks} marks</span>
                  </div>
                </div>

                <p className="font-display text-lg font-semibold text-[#15131B] leading-snug">
                  {currentQuestion.questionText}
                </p>

                <div className="space-y-2.5 pt-1">
                  {currentQuestion.answers.map((ans) => {
                    const selected = selectedAnswers[currentQuestion.id] === ans.id;
                    const checked = checkedMap[currentQuestion.id];
                    const isCheckedCorrect =
                      checked && ans.id === checked.correctAnswerId;
                    const isCheckedWrongSelected =
                      checked && selected && !checked.isCorrect;

                    let optionStyle =
                      'border-[#E6E3DC] bg-white hover:bg-[#FAF9F6] hover:border-[#DDD9D0] text-[#2B2836]';
                    if (isCheckedCorrect) {
                      optionStyle =
                        'border-emerald-500 bg-emerald-50/80 text-emerald-950 font-medium';
                    } else if (isCheckedWrongSelected) {
                      optionStyle =
                        'border-red-400 bg-red-50/80 text-red-950 font-medium';
                    } else if (selected) {
                      optionStyle =
                        'border-[#6D28D9] bg-[#F5F3FF]/70 font-medium text-[#15131B] ring-1 ring-[#6D28D9]/25';
                    }

                    return (
                      <motion.label
                        key={ans.id}
                        whileTap={checked ? undefined : { scale: 0.995 }}
                        className={`flex items-center justify-between gap-3 rounded-xl border p-4 text-[15px] transition-colors ${
                          checked ? 'cursor-default' : 'cursor-pointer'
                        } ${optionStyle}`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <input
                            type="radio"
                            name={`question-${currentQuestion.id}`}
                            value={ans.id}
                            checked={selected}
                            disabled={Boolean(checked)}
                            onChange={() => {
                              setError(null);
                              playSoundEffect('selectAnswer');
                              setSelectedAnswers((prev) => ({
                                ...prev,
                                [currentQuestion.id]: ans.id,
                              }));
                            }}
                            className="h-4 w-4 accent-[#6D28D9] shrink-0"
                          />
                          <span>{ans.answerText}</span>
                        </div>

                        {isCheckedCorrect && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                            <CheckCircle2 className="h-4 w-4" />
                            <span>Correct</span>
                          </span>
                        )}
                        {isCheckedWrongSelected && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 shrink-0">
                            <XCircle className="h-4 w-4" />
                            <span>Incorrect</span>
                          </span>
                        )}
                      </motion.label>
                    );
                  })}
                </div>

                {/* Instant Verified Feedback Banner */}
                <AnimatePresence>
                  {checkedMap[currentQuestion.id] && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className={`rounded-xl border p-4 text-[13.5px] space-y-1.5 ${
                        checkedMap[currentQuestion.id].isCorrect
                          ? 'border-emerald-200 bg-emerald-50/80 text-emerald-950'
                          : 'border-red-200 bg-red-50/80 text-red-950'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="flex items-center gap-1.5 font-semibold">
                          {checkedMap[currentQuestion.id].isCorrect ? (
                            <>
                              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                              <span>Correct answer</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="h-4 w-4 text-red-600" />
                              <span>Not quite right — review the concept below.</span>
                            </>
                          )}
                        </p>
                        {checkedMap[currentQuestion.id].explanation && (
                          <SpeakButton
                            sessionId={`quiz-exp-${currentQuestion.id}`}
                            text={checkedMap[currentQuestion.id].explanation}
                            label="Read explanation"
                          />
                        )}
                      </div>
                      {checkedMap[currentQuestion.id].explanation && (
                        <p className="leading-relaxed opacity-90">
                          {checkedMap[currentQuestion.id].explanation}
                        </p>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Question Action Row */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E6E3DC]">
                  <button
                    type="button"
                    disabled={questionIdx === 0}
                    onClick={() => {
                      setDirection(-1);
                      setQuestionIdx((i) => Math.max(0, i - 1));
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#DDD9D0] bg-white px-3.5 py-2 text-xs font-medium text-[#474454] hover:bg-[#FAF9F6] hover:text-[#15131B] disabled:opacity-40 transition-all active:scale-95"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>Previous</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {!checkedMap[currentQuestion.id] && (
                      <button
                        type="button"
                        disabled={
                          !selectedAnswers[currentQuestion.id] ||
                          checkingId === currentQuestion.id
                        }
                        onClick={handleCheckCurrentAnswer}
                        className="rounded-lg border border-[#6D28D9]/40 bg-[#F5F3FF] px-4 py-2 text-xs font-semibold text-[#6D28D9] hover:bg-[#EDE9FE] disabled:opacity-40 transition-all active:scale-95"
                      >
                        {checkingId === currentQuestion.id
                          ? 'Checking...'
                          : 'Check answer'}
                      </button>
                    )}

                    {questionIdx < questions.length - 1 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setDirection(1);
                          setQuestionIdx((i) => Math.min(questions.length - 1, i + 1));
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#15131B] px-4 py-2 text-xs font-medium text-white hover:bg-[#2A2635] transition-all active:scale-95"
                      >
                        <span>Next question</span>
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => void submitFinalAttempt()}
                        className="rounded-lg bg-[#6D28D9] px-5 py-2 text-xs font-semibold text-white hover:bg-[#5B21B6] disabled:opacity-60 transition-all active:scale-95"
                      >
                        {submitting ? 'Calculating score...' : 'Submit quiz'}
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};
