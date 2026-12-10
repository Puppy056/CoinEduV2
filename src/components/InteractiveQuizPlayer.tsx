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
      <p className="text-sm text-slate-600">
        No questions have been added to this quiz yet.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header + Optional Timer Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <p className="text-xs font-semibold text-cyan-700">
            Course Assessment · Passing Score: {quiz.passingPercentage}% · {questions.length} Questions
          </p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">{quiz.title}</h2>
          {quiz.description && (
            <p className="mt-1 text-xs text-slate-600">{quiz.description}</p>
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
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all active:scale-95 ${
                timedMode
                  ? 'border-cyan-600 bg-cyan-50 text-cyan-800'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>
                {timedMode ? `Timer: ${formatClock(secondsLeft)}` : 'Enable Timer'}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Animated Timer Bar when enabled */}
      {timedMode && !quizResult && (
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
            <span className="text-slate-600">Timed Assessment Remaining</span>
            <span className={secondsLeft <= 15 ? 'font-bold text-red-600' : 'font-semibold text-cyan-700'}>
              {formatClock(secondsLeft)}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
            <motion.div
              className={secondsLeft <= 15 ? 'h-full bg-red-500' : 'h-full bg-cyan-500'}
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
          initial={{ opacity: 0, scale: 0.97, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-6"
        >
          <div
            className={`rounded-2xl border p-6 ${
              quizResult.passed
                ? 'border-emerald-300 bg-emerald-50/70'
                : 'border-amber-300 bg-amber-50/70'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <motion.div
                  initial={{ scale: 0.7, rotate: -10 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 280, damping: 18 }}
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                    quizResult.passed
                      ? 'bg-emerald-600 text-white'
                      : 'bg-amber-600 text-white'
                  }`}
                >
                  {quizResult.passed ? (
                    <Sparkles className="h-6 w-6" />
                  ) : (
                    <Award className="h-6 w-6" />
                  )}
                </motion.div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                    {quizResult.passed ? 'Assessment Passed' : 'Review Recommended'}
                  </p>
                  <h3 className="text-xl font-bold text-slate-900">
                    Final Score:{' '}
                    <AnimatedNumber
                      value={quizResult.attempt.scorePercentage}
                      format={(n) => `${n.toFixed(1)}%`}
                    />
                  </h3>
                  <p className="text-xs text-slate-700 font-mono tabular-nums">
                    {quizResult.attempt.earnedMarks} / {quizResult.attempt.totalMarks} Marks Earned · Passing Threshold: {quizResult.passingPercentage}%
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0A1124] px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition-all active:scale-[0.98] shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Attempt Quiz Again</span>
              </button>
            </div>
          </div>

          {/* Question-by-Question Review */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-slate-900">Detailed Question Review</h4>
            {quizResult.questionBreakdown.map((qb, i) => (
              <div
                key={qb.questionId}
                className={`rounded-xl border p-4 text-xs space-y-1.5 ${
                  qb.isCorrect
                    ? 'border-emerald-200 bg-white'
                    : 'border-red-200 bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="font-semibold text-slate-900">
                    Q{i + 1}: {qb.questionText}
                  </p>
                  <span
                    className={`inline-flex items-center gap-1 font-bold shrink-0 ${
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
                  <p className="text-slate-600 leading-relaxed">
                    <strong className="text-slate-800">Explanation:</strong> {qb.explanation}
                  </p>
                )}
              </div>
            ))}
          </div>
        </motion.div>
      ) : (
        /* Interactive Step-by-Step Question Flow */
        <div className="space-y-5">
          {/* Animated Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-600">
              <span>
                Question {questionIdx + 1} of {questions.length}
              </span>
              <span>
                {answeredCount} of {questions.length} answered
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <motion.div
                className="h-full bg-cyan-500"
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
                className="rounded-xl border border-slate-200 p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-mono font-semibold text-cyan-700">
                    Question {String(questionIdx + 1).padStart(2, '0')}
                  </span>
                  <div className="flex items-center gap-2">
                    <SpeakButton
                      sessionId={`quiz-q-${currentQuestion.id}`}
                      text={`${currentQuestion.questionText}. ${currentQuestion.answers.map((a, i) => `Option ${i + 1}: ${a.answerText}`).join('. ')}`}
                      label="Read Question"
                    />
                    <span className="font-mono tabular-nums">{currentQuestion.marks} Marks</span>
                  </div>
                </div>

                <p className="text-base font-bold text-slate-900 leading-snug">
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
                      'border-slate-200 hover:bg-slate-50 text-slate-700';
                    if (isCheckedCorrect) {
                      optionStyle =
                        'border-emerald-500 bg-emerald-50 text-emerald-950 font-semibold';
                    } else if (isCheckedWrongSelected) {
                      optionStyle =
                        'border-red-500 bg-red-50 text-red-950 font-semibold';
                    } else if (selected) {
                      optionStyle =
                        'border-cyan-600 bg-cyan-50/70 font-semibold text-slate-900 ring-1 ring-cyan-500/30';
                    }

                    return (
                      <motion.label
                        key={ans.id}
                        whileTap={checked ? undefined : { scale: 0.99 }}
                        className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 text-sm transition-colors ${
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
                            className="h-4 w-4 text-cyan-600 shrink-0"
                          />
                          <span>{ans.answerText}</span>
                        </div>

                        {isCheckedCorrect && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 shrink-0">
                            <CheckCircle2 className="h-4 w-4" />
                            <span>Correct</span>
                          </span>
                        )}
                        {isCheckedWrongSelected && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-red-600 shrink-0">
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
                      className={`rounded-xl border p-4 text-xs space-y-1 ${
                        checkedMap[currentQuestion.id].isCorrect
                          ? 'border-emerald-200 bg-emerald-50/80 text-emerald-950'
                          : 'border-red-200 bg-red-50/80 text-red-950'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="flex items-center gap-1.5 font-bold">
                          {checkedMap[currentQuestion.id].isCorrect ? (
                            <>
                              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                              <span>Correct Answer!</span>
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
                            label="Read Explanation"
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
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    disabled={questionIdx === 0}
                    onClick={() => {
                      setDirection(-1);
                      setQuestionIdx((i) => Math.max(0, i - 1));
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-all active:scale-95"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>Previous</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    {!checkedMap[currentQuestion.id] && (
                      <button
                        type="button"
                        disabled={
                          !selectedAnswers[currentQuestion.id] ||
                          checkingId === currentQuestion.id
                        }
                        onClick={handleCheckCurrentAnswer}
                        className="rounded-lg border border-cyan-600 bg-cyan-50 px-4 py-2 text-xs font-semibold text-cyan-800 hover:bg-cyan-100 disabled:opacity-40 transition-all active:scale-95"
                      >
                        {checkingId === currentQuestion.id
                          ? 'Checking...'
                          : 'Check Answer'}
                      </button>
                    )}

                    {questionIdx < questions.length - 1 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setDirection(1);
                          setQuestionIdx((i) => Math.min(questions.length - 1, i + 1));
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0A1124] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-all active:scale-95"
                      >
                        <span>Next Question</span>
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => void submitFinalAttempt()}
                        className="rounded-lg bg-cyan-500 px-5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-60 transition-all active:scale-95"
                      >
                        {submitting ? 'Calculating Score...' : 'Submit Quiz Attempt'}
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
