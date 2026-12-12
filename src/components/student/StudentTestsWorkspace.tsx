import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardCheck,
  CheckCircle2,
  XCircle,
  Play,
  RotateCcw,
  History,
  BarChart3,
  AlertCircle,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Filter,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import type {
  AssessmentFormat,
  QuestionDifficulty,
  Subject,
  TermCategory,
  TestAttemptRecord,
} from '../../types/models';
import type { StudentTermMasteryBreakdown } from '../../utils/coineduLogic';

interface SanitizedQuestion {
  id: string;
  format: AssessmentFormat;
  prompt: string;
  scenarioText: string;
  allowMultiple: boolean;
  options: Array<{ id: string; text: string }>;
  caseSubQuestions: Array<{
    id: string;
    prompt: string;
    type: 'MCQ' | 'DESCRIPTIVE' | 'QNA';
    options?: Array<{ id: string; text: string }>;
  }>;
  difficulty: QuestionDifficulty;
  subjectId: string;
  categoryId: string;
  termIds: string[];
  linkedTerms: Array<{ id: string; slug: string; term: string }>;
}

function formatSubmittedAnswer(val: string | string[] | Record<string, string> | undefined): string {
  if (!val) return '(No answer submitted)';
  if (typeof val === 'string') return val.trim() || '(No answer submitted)';
  if (Array.isArray(val)) return val.length > 0 ? val.join(', ') : '(No answer submitted)';
  if (typeof val === 'object') {
    const entries = Object.entries(val).filter(([, v]) => Boolean(String(v || '').trim()));
    return entries.length > 0
      ? entries.map(([k, v], i) => `Part ${i + 1}: ${v}`).join('\n')
      : '(No answer submitted)';
  }
  return String(val);
}

interface TermOption {
  id: string;
  slug: string;
  term: string;
}

interface StudentTestsWorkspaceProps {
  subjects: Subject[];
  categories: TermCategory[];
  availableTerms: TermOption[];
  initialTermId?: string;
  onTestCompleted?: () => void;
}

const FORMAT_META: Array<{ id: AssessmentFormat; label: string }> = [
  { id: 'MCQ', label: 'Multiple Choice' },
  { id: 'QNA', label: 'Question & Answer' },
  { id: 'TRUE_FALSE', label: 'True or False' },
  { id: 'FILL_BLANK', label: 'Fill in the Blanks' },
  { id: 'CASE_STUDY', label: 'Case Study' },
];

export const StudentTestsWorkspace: React.FC<StudentTestsWorkspaceProps> = ({
  subjects,
  categories,
  availableTerms,
  initialTermId = '',
  onTestCompleted,
}) => {
  const { authFetch } = useAuth();
  const [subView, setSubView] = useState<'practice' | 'history' | 'performance'>('practice');

  // Filters
  const [format, setFormat] = useState<AssessmentFormat>('MCQ');
  const [subjectId, setSubjectId] = useState<string>('ALL');
  const [categoryId, setCategoryId] = useState<string>('ALL');
  const [difficulty, setDifficulty] = useState<string>('ALL');
  const [selectedTermId, setSelectedTermId] = useState<string>(initialTermId || 'ALL');

  // Questions & test state
  const [questions, setQuestions] = useState<SanitizedQuestion[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [testActive, setTestActive] = useState(false);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Result state
  const [latestResult, setLatestResult] = useState<TestAttemptRecord | null>(null);
  const [reviewOnlyIncorrect, setReviewOnlyIncorrect] = useState(false);

  // History & term performance
  const [attempts, setAttempts] = useState<TestAttemptRecord[]>([]);
  const [termPerformance, setTermPerformance] = useState<StudentTermMasteryBreakdown[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [expandedAttemptId, setExpandedAttemptId] = useState<string | null>(null);

  useEffect(() => {
    if (initialTermId) {
      setSelectedTermId(initialTermId);
    }
  }, [initialTermId]);

  const fetchMatchingQuestions = useCallback(async () => {
    setLoadingQuestions(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set('format', format);
      if (subjectId !== 'ALL') params.set('subjectId', subjectId);
      if (categoryId !== 'ALL') params.set('categoryId', categoryId);
      if (difficulty !== 'ALL') params.set('difficulty', difficulty);
      if (selectedTermId !== 'ALL') params.set('termIds', selectedTermId);

      const res = await authFetch(`/api/student/tests/questions?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setQuestions(Array.isArray(data.questions) ? data.questions : []);
      }
    } catch {
      setError('Could not load assessment questions.');
    } finally {
      setLoadingQuestions(false);
    }
  }, [authFetch, format, subjectId, categoryId, difficulty, selectedTermId]);

  const fetchHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const res = await authFetch('/api/student/tests/history');
      if (res.ok) {
        const data = await res.json();
        setAttempts(Array.isArray(data.attempts) ? data.attempts : []);
        setTermPerformance(Array.isArray(data.termPerformance) ? data.termPerformance : []);
      }
    } finally {
      setLoadingHistory(false);
    }
  }, [authFetch]);

  useEffect(() => {
    fetchMatchingQuestions();
  }, [fetchMatchingQuestions]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleStartTest = () => {
    if (questions.length === 0) return;
    setAnswers({});
    setLatestResult(null);
    setReviewOnlyIncorrect(false);
    setError(null);
    setTestActive(true);
  };

  const handleSelectOption = (questionId: string, optionId: string, allowMultiple: boolean) => {
    setAnswers((prev) => {
      if (!allowMultiple) {
        return { ...prev, [questionId]: optionId };
      }
      const existing = Array.isArray(prev[questionId]) ? (prev[questionId] as string[]) : [];
      const next = existing.includes(optionId)
        ? existing.filter((id) => id !== optionId)
        : [...existing, optionId];
      return { ...prev, [questionId]: next };
    });
  };

  const handleTextAnswer = (questionId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleCaseSubAnswer = (questionId: string, subId: string, value: string) => {
    setAnswers((prev) => {
      const curr =
        prev[questionId] && typeof prev[questionId] === 'object'
          ? { ...(prev[questionId] as Record<string, string>) }
          : {};
      curr[subId] = value;
      return { ...prev, [questionId]: curr };
    });
  };

  const handleSubmitTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (questions.length === 0) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await authFetch('/api/student/tests/submit', {
        method: 'POST',
        body: JSON.stringify({
          format,
          questionIds: questions.map((q) => q.id),
          answers,
          subjectId,
          categoryId,
          difficulty,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to submit test.');
        return;
      }
      setLatestResult(data.attempt);
      setTestActive(false);
      await fetchHistory();
      onTestCompleted?.();
    } catch {
      setError('Network error while submitting test answers.');
    } finally {
      setSubmitting(false);
    }
  };

  const formatLabel = (fmt: AssessmentFormat) =>
    FORMAT_META.find((m) => m.id === fmt)?.label || fmt;

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B2F61]">My Tests</h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600">
            Practise across five financial assessment formats and build verified mastery on individual terms.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubView('practice')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              subView === 'practice'
                ? 'bg-[#0B2F61] text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <ClipboardCheck className="h-3.5 w-3.5" />
            <span>Take a Test</span>
          </button>
          <button
            type="button"
            onClick={() => setSubView('history')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              subView === 'history'
                ? 'bg-[#0B2F61] text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            <span>Previous Attempts ({attempts.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubView('performance')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              subView === 'performance'
                ? 'bg-[#0B2F61] text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Term Performance</span>
          </button>
        </div>
      </div>

      {/* VIEW 1: TAKE A TEST */}
      {subView === 'practice' && (
        <div className="space-y-6">
          {/* Format Selector Cards */}
          {!testActive && (
            <>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#00B8DB]">
                  Step 1 · Select Test Format
                </p>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  {FORMAT_META.map((item) => {
                    const selected = format === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setFormat(item.id);
                          setLatestResult(null);
                        }}
                        className={`rounded-xl border p-4 text-left transition-all cursor-pointer ${
                          selected
                            ? 'border-[#00B8DB] bg-[#E6F8FC]/60 ring-1 ring-[#00B8DB]'
                            : 'border-slate-200 bg-white hover:border-[#0B2F61]'
                        }`}
                      >
                        <p className="font-display text-sm font-bold text-[#0B2F61]">
                          {item.label}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Filter Panel */}
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0B2F61]">
                  <Filter className="h-3.5 w-3.5 text-[#00B8DB]" />
                  <span>Step 2 · Configure Test Filters</span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label htmlFor="test-subject" className="block text-xs font-semibold text-black">
                      Subject
                    </label>
                    <select
                      id="test-subject"
                      value={subjectId}
                      onChange={(e) => setSubjectId(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-black focus:border-[#00B8DB] focus:outline-none"
                    >
                      <option value="ALL">All Subjects</option>
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="test-category" className="block text-xs font-semibold text-black">
                      Category
                    </label>
                    <select
                      id="test-category"
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-black focus:border-[#00B8DB] focus:outline-none"
                    >
                      <option value="ALL">All Categories</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="test-term" className="block text-xs font-semibold text-black">
                      Specific Financial Term
                    </label>
                    <select
                      id="test-term"
                      value={selectedTermId}
                      onChange={(e) => setSelectedTermId(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-black focus:border-[#00B8DB] focus:outline-none"
                    >
                      <option value="ALL">All Financial Terms</option>
                      {availableTerms.map((t) => (
                        <option key={t.id} value={t.id}>{t.term}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="test-difficulty" className="block text-xs font-semibold text-black">
                      Difficulty Level
                    </label>
                    <select
                      id="test-difficulty"
                      value={difficulty}
                      onChange={(e) => setDifficulty(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-black focus:border-[#00B8DB] focus:outline-none"
                    >
                      <option value="ALL">All Levels</option>
                      <option value="EASY">Easy</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HARD">Hard</option>
                    </select>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
                  <div className="text-xs text-slate-700">
                    {loadingQuestions ? (
                      <span>Finding matching questions...</span>
                    ) : (
                      <span>
                        <strong className="font-mono text-sm text-[#0B2F61] tabular-nums">
                          {questions.length}
                        </strong>{' '}
                        {formatLabel(format)} question{questions.length === 1 ? '' : 's'} ready for this selection
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {(subjectId !== 'ALL' || categoryId !== 'ALL' || difficulty !== 'ALL' || selectedTermId !== 'ALL') && (
                      <button
                        type="button"
                        onClick={() => {
                          setSubjectId('ALL');
                          setCategoryId('ALL');
                          setDifficulty('ALL');
                          setSelectedTermId('ALL');
                        }}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        Reset Filters
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={loadingQuestions || questions.length === 0}
                      onClick={handleStartTest}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#00B8DB] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#009AB8] disabled:opacity-50 cursor-pointer"
                    >
                      <Play className="h-4 w-4" />
                      <span>Start {formatLabel(format)} Test</span>
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}

          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* ACTIVE TEST RUNNER */}
          {testActive && (
            <form onSubmit={handleSubmitTest} className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#0B2F61] px-5 py-4 text-white">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#00B8DB]">
                    Active Assessment · {formatLabel(format)}
                  </p>
                  <p className="mt-0.5 text-sm font-medium">
                    Answer all {questions.length} question{questions.length === 1 ? '' : 's'} below and submit to evaluate your score.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTestActive(false)}
                  className="rounded-lg border border-white/30 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
                >
                  Cancel Test
                </button>
              </div>

              {questions.map((q, index) => (
                <div
                  key={q.id}
                  className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-bold text-[#00B8DB]">
                      Question {index + 1} of {questions.length}
                    </span>
                    <span className="text-slate-500">
                      Difficulty: <strong className="text-black">{q.difficulty}</strong>
                      {q.linkedTerms.length > 0
                        ? ` · Terms: ${q.linkedTerms.map((lt) => lt.term).join(', ')}`
                        : ''}
                    </span>
                  </div>

                  {/* Case Study Scenario Box */}
                  {q.format === 'CASE_STUDY' && q.scenarioText && (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-black">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#0B2F61] mb-1.5">
                        Financial Case Scenario
                      </p>
                      <p>{q.scenarioText}</p>
                    </div>
                  )}

                  <h3 className="font-display text-base font-bold text-[#0B2F61]">
                    {q.prompt}
                  </h3>

                  {/* MCQ or TRUE_FALSE */}
                  {(q.format === 'MCQ' || q.format === 'TRUE_FALSE') && (
                    <div className="space-y-2.5">
                      {q.options.map((opt) => {
                        const val = answers[q.id];
                        const isSelected = q.allowMultiple
                          ? Array.isArray(val) && val.includes(opt.id)
                          : val === opt.id;
                        return (
                          <label
                            key={opt.id}
                            className={`flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 text-sm transition-colors ${
                              isSelected
                                ? 'border-[#00B8DB] bg-[#E6F8FC]/60 font-medium text-[#0B2F61]'
                                : 'border-slate-200 bg-white text-black hover:border-slate-300'
                            }`}
                          >
                            <input
                              type={q.allowMultiple ? 'checkbox' : 'radio'}
                              name={`question_${q.id}`}
                              checked={isSelected}
                              onChange={() => handleSelectOption(q.id, opt.id, q.allowMultiple)}
                              className="h-4 w-4 accent-[#00B8DB]"
                            />
                            <span>{opt.text}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {/* FILL_BLANK */}
                  {q.format === 'FILL_BLANK' && (
                    <div>
                      <label htmlFor={`blank_${q.id}`} className="block text-xs font-semibold text-slate-700">
                        Enter the missing financial term or phrase:
                      </label>
                      <input
                        id={`blank_${q.id}`}
                        type="text"
                        value={typeof answers[q.id] === 'string' ? (answers[q.id] as string) : ''}
                        onChange={(e) => handleTextAnswer(q.id, e.target.value)}
                        placeholder="Type your answer..."
                        className="mt-1.5 w-full max-w-md rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
                      />
                    </div>
                  )}

                  {/* QNA */}
                  {q.format === 'QNA' && (
                    <div>
                      <label htmlFor={`qna_${q.id}`} className="block text-xs font-semibold text-slate-700">
                        Write your descriptive answer:
                      </label>
                      <textarea
                        id={`qna_${q.id}`}
                        rows={4}
                        value={typeof answers[q.id] === 'string' ? (answers[q.id] as string) : ''}
                        onChange={(e) => handleTextAnswer(q.id, e.target.value)}
                        placeholder="Explain the concept clearly using key financial terminology..."
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
                      />
                    </div>
                  )}

                  {/* CASE_STUDY Sub-questions */}
                  {q.format === 'CASE_STUDY' && (
                    <div className="space-y-4 border-t border-slate-100 pt-4">
                      {q.caseSubQuestions.map((sub, sIdx) => {
                        const subAnswers = (answers[q.id] as Record<string, string>) || {};
                        const currVal = subAnswers[sub.id] || '';
                        return (
                          <div key={sub.id} className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
                            <p className="text-sm font-semibold text-[#0B2F61]">
                              Part {sIdx + 1}: {sub.prompt}
                            </p>
                            {sub.type === 'MCQ' && sub.options ? (
                              <div className="space-y-2">
                                {sub.options.map((opt) => (
                                  <label
                                    key={opt.id}
                                    className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 text-xs sm:text-sm ${
                                      currVal === opt.id
                                        ? 'border-[#00B8DB] bg-[#E6F8FC] font-medium text-[#0B2F61]'
                                        : 'border-slate-200 bg-white text-black'
                                    }`}
                                  >
                                    <input
                                      type="radio"
                                      name={`case_${q.id}_${sub.id}`}
                                      checked={currVal === opt.id}
                                      onChange={() => handleCaseSubAnswer(q.id, sub.id, opt.id)}
                                      className="h-4 w-4 accent-[#00B8DB]"
                                    />
                                    <span>{opt.text}</span>
                                  </label>
                                ))}
                              </div>
                            ) : (
                              <textarea
                                rows={3}
                                value={currVal}
                                onChange={(e) => handleCaseSubAnswer(q.id, sub.id, e.target.value)}
                                placeholder="Write your case analysis response..."
                                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}

              <div className="flex items-center justify-end gap-3">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#00B8DB] px-6 py-3 text-sm font-semibold text-white hover:bg-[#009AB8] disabled:opacity-60 cursor-pointer"
                >
                  <ClipboardCheck className="h-4 w-4" />
                  <span>{submitting ? 'Evaluating Answers...' : 'Submit Answers'}</span>
                </button>
              </div>
            </form>
          )}

          {/* LATEST TEST RESULTS VIEW */}
          {latestResult && !testActive && (
            <div className="rounded-xl border border-[#00B8DB] bg-white p-6 space-y-6">
              <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#00B8DB]">
                    Test Results · {formatLabel(latestResult.format)}
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-extrabold text-[#0B2F61] tabular-nums">
                    Score: {latestResult.scorePercentage}% ({latestResult.correctCount} / {latestResult.totalQuestions} Correct)
                  </h2>
                  <p className="mt-1 text-xs text-slate-600">
                    Your attempt has been recorded and your Terms Mastered and Achievements have been updated automatically.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setReviewOnlyIncorrect((prev) => !prev)}
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer ${
                      reviewOnlyIncorrect
                        ? 'border-[#0B2F61] bg-[#0B2F61] text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {reviewOnlyIncorrect ? 'Showing Incorrect Only' : 'Filter Incorrect Answers'}
                  </button>
                  <button
                    type="button"
                    onClick={handleStartTest}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#00B8DB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#009AB8] cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Retake Test</span>
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                {latestResult.responses
                  .filter((r) => (!reviewOnlyIncorrect ? true : !r.isCorrect))
                  .map((resp, idx) => (
                    <div
                      key={`${resp.questionId}_${idx}`}
                      className={`rounded-xl border p-5 space-y-2.5 ${
                        resp.isCorrect
                          ? 'border-slate-200 bg-slate-50/70'
                          : 'border-red-200 bg-red-50/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-display text-sm font-bold text-[#0B2F61]">
                          {idx + 1}. {resp.prompt}
                        </h3>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-bold shrink-0 ${
                            resp.isCorrect ? 'text-[#00B8DB]' : 'text-red-700'
                          }`}
                        >
                          {resp.isCorrect ? (
                            <>
                              <CheckCircle2 className="h-4 w-4" /> Correct
                            </>
                          ) : (
                            <>
                              <XCircle className="h-4 w-4" /> Needs Review
                            </>
                          )}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                        <div className="rounded-lg bg-white border border-slate-200 p-3">
                          <p className="font-semibold text-slate-500">Your Answer</p>
                          <p className="mt-1 text-black whitespace-pre-line">
                            {formatSubmittedAnswer(resp.userAnswer)}
                          </p>
                        </div>
                        <div className="rounded-lg bg-white border border-slate-200 p-3">
                          <p className="font-semibold text-[#0B2F61]">Correct / Reference Answer</p>
                          <p className="mt-1 text-black whitespace-pre-line">{resp.correctAnswer}</p>
                        </div>
                      </div>

                      {resp.explanation && (
                        <p className="text-xs leading-relaxed text-slate-700 pt-1">
                          <strong className="text-[#0B2F61]">Explanation:</strong> {resp.explanation}
                        </p>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* VIEW 2: PREVIOUS ATTEMPTS */}
      {subView === 'history' && (
        <div className="rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="font-display text-base font-bold text-[#0B2F61]">
              Previous Test Attempts
            </h2>
          </div>

          {loadingHistory ? (
            <div className="p-8 text-center text-xs text-slate-500">Loading test history...</div>
          ) : attempts.length === 0 ? (
            <div className="p-10 text-center">
              <ClipboardCheck className="mx-auto h-8 w-8 text-[#0B2F61]" />
              <p className="mt-2 text-sm font-semibold text-[#0B2F61]">No test attempts recorded yet</p>
              <p className="mt-1 text-xs text-slate-600">
                Complete your first practice test to view your score history and explanations here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {attempts.map((att) => {
                const isExpanded = expandedAttemptId === att.id;
                return (
                  <div key={att.id} className="p-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="font-display text-sm font-bold text-[#0B2F61]">
                          {formatLabel(att.format)}
                          <span className="ml-2 font-normal text-xs text-slate-500">
                            · {new Date(att.completedAt).toLocaleString()}
                          </span>
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600">
                          Difficulty: {att.difficulty} · {att.correctCount} of {att.totalQuestions} correct
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="font-mono text-lg font-bold tabular-nums text-[#00B8DB]">
                          {att.scorePercentage}%
                        </span>
                        <button
                          type="button"
                          onClick={() => setExpandedAttemptId(isExpanded ? null : att.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#0B2F61] hover:bg-slate-50 cursor-pointer"
                        >
                          <span>{isExpanded ? 'Hide Review' : 'Review Answers'}</span>
                          {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                        {att.responses.map((r, i) => (
                          <div key={i} className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-1">
                            <div className="flex justify-between gap-2 font-semibold">
                              <span className="text-[#0B2F61]">{r.prompt}</span>
                              <span className={r.isCorrect ? 'text-[#00B8DB]' : 'text-red-700'}>
                                {r.isCorrect ? 'Correct' : 'Incorrect'}
                              </span>
                            </div>
                            <p className="text-slate-700">Your answer: {formatSubmittedAnswer(r.userAnswer)}</p>
                            <p className="text-black">Reference: {r.correctAnswer}</p>
                            {r.explanation && <p className="text-slate-600">{r.explanation}</p>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* VIEW 3: PER-TERM PERFORMANCE */}
      {subView === 'performance' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="font-display text-base font-bold text-[#0B2F61]">
              Performance by Financial Term
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Combine dictionary searches with high test accuracy to master each financial term.
            </p>
          </div>
          {termPerformance.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-600">
              Complete practice tests connected to financial terms to track per-term accuracy here.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Financial Term</th>
                    <th className="px-5 py-3 font-semibold text-right">Searches</th>
                    <th className="px-5 py-3 font-semibold text-right">Questions Attempted</th>
                    <th className="px-5 py-3 font-semibold text-right">Test Accuracy</th>
                    <th className="px-5 py-3 font-semibold text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {termPerformance.map((tp) => (
                    <tr key={tp.termId} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3 font-semibold text-[#0B2F61]">
                        <Link to={`/dictionary/${tp.slug}`} className="hover:text-[#00B8DB]">
                          {tp.termName}
                        </Link>
                      </td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums text-black">
                        {tp.searchCount}
                      </td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums text-black">
                        {tp.testQuestionsAttempted}
                      </td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums font-bold text-[#0B2F61]">
                        {tp.testAccuracyPercentage}%
                      </td>
                      <td className="px-5 py-3 text-right font-semibold">
                        {tp.isMastered ? (
                          <span className="text-[#00B8DB]">Mastered</span>
                        ) : (
                          <span className="text-slate-500">In Progress</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
