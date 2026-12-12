import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { SectionScroller } from '../SectionScroller';
import { AdminSlideOver } from './AdminSlideOver';
import type { HydratedAdminCourse } from './AdminCourseWorkspace';
import type { Quiz, QuizQuestion, Flashcard } from '../../types/models';

interface AdminAssessmentsWorkspaceProps {
  courses: HydratedAdminCourse[];
  quizResultsHistory: any[];
  authFetch: (input: string, init?: RequestInit) => Promise<Response>;
  onRefresh: () => Promise<void>;
  notify: (msg: string) => void;
  notifyErr: (msg: string) => void;
}

export const AdminAssessmentsWorkspace: React.FC<AdminAssessmentsWorkspaceProps> = ({
  courses,
  quizResultsHistory,
  authFetch,
  onRefresh,
  notify,
  notifyErr,
}) => {
  const [subTab, setSubTab] = useState<'quizzes' | 'flashcards' | 'results'>('quizzes');
  const [courseFilter, setCourseFilter] = useState<string>('ALL');
  const [resultsPage, setResultsPage] = useState(1);
  const RESULTS_PER_PAGE = 10;

  const [drawer, setDrawer] = useState<null | 'quiz' | 'question' | 'flashcard'>(null);

  // Quiz state
  const [editingQuizId, setEditingQuizId] = useState<string | null>(null);
  const [quizCourseId, setQuizCourseId] = useState(courses[0]?.id || '');
  const [quizTitle, setQuizTitle] = useState('');
  const [quizDesc, setQuizDesc] = useState('');
  const [quizPass, setQuizPass] = useState(60);

  // Question state
  const [targetQuizId, setTargetQuizId] = useState('');
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [qText, setQText] = useState('');
  const [qExplanation, setQExplanation] = useState('');
  const [qMarks, setQMarks] = useState(5);
  const [qOption1, setQOption1] = useState('');
  const [qOption2, setQOption2] = useState('');
  const [qOption3, setQOption3] = useState('');
  const [qOption4, setQOption4] = useState('');
  const [qCorrectIdx, setQCorrectIdx] = useState(0);

  // Flashcard state
  const [editingFlashcardId, setEditingFlashcardId] = useState<string | null>(null);
  const [fcCourseId, setFcCourseId] = useState(courses[0]?.id || '');
  const [fcTopic, setFcTopic] = useState('');
  const [fcFront, setFcFront] = useState('');
  const [fcBack, setFcBack] = useState('');

  const visibleCourses = courses.filter(
    (c) => courseFilter === 'ALL' || c.id === courseFilter
  );
  const visibleQuizzes = visibleCourses.flatMap((c) =>
    c.quizzes.map((q) => ({ ...q, courseTitle: c.title }))
  );

  const openNewQuiz = () => {
    setEditingQuizId(null);
    setQuizCourseId(courseFilter !== 'ALL' ? courseFilter : courses[0]?.id || '');
    setQuizTitle('');
    setQuizDesc('');
    setQuizPass(60);
    setDrawer('quiz');
  };

  const openEditQuiz = (qz: Quiz) => {
    setEditingQuizId(qz.id);
    setQuizCourseId(qz.courseId);
    setQuizTitle(qz.title);
    setQuizDesc(qz.description || '');
    setQuizPass(qz.passingPercentage);
    setDrawer('quiz');
  };

  const handleSaveQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingQuizId ? `/api/admin/quizzes/${editingQuizId}` : '/api/admin/quizzes';
    const method = editingQuizId ? 'PUT' : 'POST';
    const res = await authFetch(url, {
      method,
      body: JSON.stringify({
        courseId: quizCourseId || courses[0]?.id,
        title: quizTitle,
        description: quizDesc,
        passingPercentage: quizPass,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notifyErr(data.error || 'Failed to save quiz.');
      return;
    }
    setDrawer(null);
    notify(editingQuizId ? `Updated quiz "${data.quiz.title}".` : `Created quiz "${data.quiz.title}".`);
    await onRefresh();
  };

  const handleDeleteQuiz = async (quiz: Quiz) => {
    const res = await authFetch(`/api/admin/quizzes/${quiz.id}`, { method: 'DELETE' });
    if (res.ok) {
      notify(`Deleted quiz "${quiz.title}".`);
      await onRefresh();
    } else {
      const data = await res.json().catch(() => ({}));
      notifyErr(data.error || 'Failed to delete quiz.');
    }
  };

  const openNewQuestion = (quizId: string) => {
    setEditingQuestionId(null);
    setTargetQuizId(quizId);
    setQText('');
    setQExplanation('');
    setQMarks(5);
    setQOption1('');
    setQOption2('');
    setQOption3('');
    setQOption4('');
    setQCorrectIdx(0);
    setDrawer('question');
  };

  const openEditQuestion = (question: QuizQuestion) => {
    setEditingQuestionId(question.id);
    setTargetQuizId(question.quizId);
    setQText(question.questionText);
    setQExplanation(question.explanation || '');
    setQMarks(question.marks || 5);
    const sorted = [...(question.answers || [])].sort((a, b) => a.displayOrder - b.displayOrder);
    setQOption1(sorted[0]?.answerText || '');
    setQOption2(sorted[1]?.answerText || '');
    setQOption3(sorted[2]?.answerText || '');
    setQOption4(sorted[3]?.answerText || '');
    const ci = sorted.findIndex((a) => a.isCorrect);
    setQCorrectIdx(ci >= 0 ? ci : 0);
    setDrawer('question');
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    const options = [qOption1, qOption2, qOption3, qOption4].filter((o) => o.trim().length > 0);
    if (options.length < 2) {
      notifyErr('Please provide at least 2 answer options.');
      return;
    }
    const url = editingQuestionId
      ? `/api/admin/questions/${editingQuestionId}`
      : `/api/admin/quizzes/${targetQuizId}/questions`;
    const method = editingQuestionId ? 'PUT' : 'POST';
    const res = await authFetch(url, {
      method,
      body: JSON.stringify({
        questionText: qText,
        explanation: qExplanation,
        marks: qMarks,
        options,
        correctIndex: Math.min(qCorrectIdx, options.length - 1),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notifyErr(data.error || 'Failed to save question.');
      return;
    }
    setDrawer(null);
    notify(editingQuestionId ? 'Updated quiz question.' : 'Added question to quiz.');
    await onRefresh();
  };

  const handleDeleteQuestion = async (questionId: string) => {
    const res = await authFetch(`/api/admin/questions/${questionId}`, { method: 'DELETE' });
    if (res.ok) {
      notify('Deleted quiz question.');
      await onRefresh();
    } else {
      const data = await res.json().catch(() => ({}));
      notifyErr(data.error || 'Failed to delete question.');
    }
  };

  const openNewFlashcard = () => {
    setEditingFlashcardId(null);
    setFcCourseId(courseFilter !== 'ALL' ? courseFilter : courses[0]?.id || '');
    setFcTopic('');
    setFcFront('');
    setFcBack('');
    setDrawer('flashcard');
  };

  const openEditFlashcard = (fc: Flashcard) => {
    setEditingFlashcardId(fc.id);
    setFcCourseId(fc.courseId);
    setFcTopic(fc.topicTag);
    setFcFront(fc.frontQuestion);
    setFcBack(fc.backAnswer);
    setDrawer('flashcard');
  };

  const handleSaveFlashcard = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingFlashcardId
      ? `/api/admin/flashcards/${editingFlashcardId}`
      : '/api/admin/flashcards';
    const method = editingFlashcardId ? 'PUT' : 'POST';
    const res = await authFetch(url, {
      method,
      body: JSON.stringify({
        courseId: fcCourseId || courses[0]?.id,
        frontQuestion: fcFront,
        backAnswer: fcBack,
        topicTag: fcTopic,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notifyErr(data.error || 'Failed to save flashcard.');
      return;
    }
    setDrawer(null);
    notify(editingFlashcardId ? 'Updated flashcard.' : 'Created flashcard.');
    await onRefresh();
  };

  const handleDeleteFlashcard = async (id: string) => {
    const res = await authFetch(`/api/admin/flashcards/${id}`, { method: 'DELETE' });
    if (res.ok) {
      notify('Deleted flashcard.');
      await onRefresh();
    }
  };

  const totalResultPages = Math.max(1, Math.ceil(quizResultsHistory.length / RESULTS_PER_PAGE));
  const pagedResults = quizResultsHistory.slice(
    (resultsPage - 1) * RESULTS_PER_PAGE,
    resultsPage * RESULTS_PER_PAGE
  );

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E6E3DC] bg-white px-5 py-4">
        <SectionScroller
          variant="light"
          items={[
            { id: 'quizzes' as const, label: 'Quizzes & Questions' },
            { id: 'flashcards' as const, label: 'Flashcards' },
            { id: 'results' as const, label: `Student Results (${quizResultsHistory.length})` },
          ]}
          activeId={subTab}
          onChange={setSubTab}
          prevAriaLabel="Previous assessments section"
          nextAriaLabel="Next assessments section"
        />

        <div className="flex flex-wrap items-center gap-2">
          {subTab !== 'results' && (
            <select
              aria-label="Filter by course"
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              className="rounded-lg border border-[#DDD9D0] bg-white px-3 py-2 text-xs font-medium text-[#15131B]"
            >
              <option value="ALL">All Courses</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          )}
          {subTab === 'quizzes' && (
            <button
              type="button"
              onClick={openNewQuiz}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#15131B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#262330] whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5 text-[#C4B5FD]" />
              <span>New Quiz</span>
            </button>
          )}
          {subTab === 'flashcards' && (
            <button
              type="button"
              onClick={openNewFlashcard}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#15131B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#262330] whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5 text-[#C4B5FD]" />
              <span>Add Flashcard</span>
            </button>
          )}
        </div>
      </div>

      {/* QUIZZES & QUESTIONS */}
      {subTab === 'quizzes' && (
        <div className="space-y-4">
          {visibleQuizzes.length === 0 ? (
            <div className="rounded-xl border border-[#E6E3DC] bg-white p-10 text-center text-xs text-[#6E6A7C]">
              No quizzes found for this filter. Click &ldquo;New Quiz&rdquo; to create one.
            </div>
          ) : (
            visibleQuizzes.map((qz) => (
              <div
                key={qz.id}
                className="rounded-xl border border-[#E6E3DC] bg-white p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold text-[#6D28D9]">
                      {qz.courseTitle} · Pass {qz.passingPercentage}% · {qz.questions.length} questions
                    </p>
                    <h3 className="mt-0.5 text-base font-semibold text-[#15131B]">{qz.title}</h3>
                    {qz.description && (
                      <p className="mt-0.5 text-xs text-[#6E6A7C]">{qz.description}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openNewQuestion(qz.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#6D28D9] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#5B21B6]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Question</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditQuiz(qz)}
                      className="rounded-lg border border-[#DDD9D0] px-3 py-1.5 text-xs font-semibold text-[#474454] hover:bg-[#FAF9F6]"
                    >
                      Edit Quiz
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteQuiz(qz)}
                      className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {qz.questions.length === 0 ? (
                  <p className="text-xs italic text-[#6E6A7C]">
                    No questions added to this quiz yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#E6E3DC] border-t border-[#E6E3DC]">
                    {qz.questions.map((question, qIdx) => (
                      <li key={question.id} className="py-3 text-xs space-y-1.5">
                        <div className="flex items-start justify-between gap-3">
                          <p className="font-semibold text-[#15131B]">
                            Q{qIdx + 1}. {question.questionText}{' '}
                            <span className="font-mono text-[#6E6A7C]">({question.marks} pts)</span>
                          </p>
                          <div className="flex items-center gap-2.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditQuestion(question)}
                              className="font-semibold text-[#6D28D9] hover:underline"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteQuestion(question.id)}
                              className="font-semibold text-red-600 hover:underline"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2 text-[11px]">
                          {question.answers.map((ans) => (
                            <span
                              key={ans.id}
                              className={`rounded px-2 py-0.5 ${
                                ans.isCorrect
                                  ? 'border border-emerald-200 bg-emerald-50 font-semibold text-emerald-800'
                                  : 'border border-[#E6E3DC] bg-[#FAF9F6] text-[#474454]'
                              }`}
                            >
                              {ans.answerText}
                              {ans.isCorrect ? ' ✓' : ''}
                            </span>
                          ))}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* FLASHCARDS */}
      {subTab === 'flashcards' && (
        <div className="space-y-4">
          {visibleCourses.map((c) => (
            <div key={c.id} className="rounded-xl border border-[#E6E3DC] bg-white p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#15131B]">
                  {c.title} ({c.flashcards.length} cards)
                </h3>
              </div>
              {c.flashcards.length === 0 ? (
                <p className="text-xs text-[#6E6A7C]">No flashcards in this course yet.</p>
              ) : (
                <div className="divide-y divide-[#E6E3DC]">
                  {c.flashcards.map((fc) => (
                    <div
                      key={fc.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-xs"
                    >
                      <div className="space-y-0.5">
                        <p className="text-[11px] font-semibold text-[#6D28D9]">{fc.topicTag}</p>
                        <p className="font-semibold text-[#15131B]">Q: {fc.frontQuestion}</p>
                        <p className="text-[#474454]">A: {fc.backAnswer}</p>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditFlashcard(fc)}
                          className="font-semibold text-[#6D28D9] hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteFlashcard(fc.id)}
                          className="font-semibold text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* STUDENT QUIZ RESULTS */}
      {subTab === 'results' && (
        <div className="rounded-xl border border-[#E6E3DC] bg-white overflow-hidden">
          {quizResultsHistory.length === 0 ? (
            <div className="p-10 text-center text-xs text-[#6E6A7C]">
              No student quiz attempts recorded yet.
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[#E6E3DC] text-left text-xs">
                  <thead className="bg-[#FAF9F6]">
                    <tr>
                      <th className="px-4 py-3 font-semibold text-[#474454]">Student</th>
                      <th className="px-4 py-3 font-semibold text-[#474454]">Quiz</th>
                      <th className="px-4 py-3 font-semibold text-[#474454] text-right">Marks</th>
                      <th className="px-4 py-3 font-semibold text-[#474454] text-right">Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E3DC]">
                    {pagedResults.map((r) => (
                      <tr key={r.id} className="hover:bg-[#FAF9F6]">
                        <td className="px-4 py-3">
                          <span className="font-semibold text-[#15131B]">{r.studentName}</span>{' '}
                          <span className="text-[#6E6A7C]">({r.studentEmail})</span>
                        </td>
                        <td className="px-4 py-3 text-[#474454]">{r.quizTitle}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">
                          {r.earnedMarks} / {r.totalMarks}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-[#6D28D9]">
                          {r.scorePercentage}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {totalResultPages > 1 && (
                <div className="flex items-center justify-between border-t border-[#E6E3DC] px-4 py-3 text-xs text-[#474454]">
                  <span className="font-mono tabular-nums">
                    Page {resultsPage} of {totalResultPages}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={resultsPage <= 1}
                      onClick={() => setResultsPage((p) => Math.max(1, p - 1))}
                      className="rounded-lg border border-[#DDD9D0] px-3 py-1 font-semibold disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={resultsPage >= totalResultPages}
                      onClick={() => setResultsPage((p) => Math.min(totalResultPages, p + 1))}
                      className="rounded-lg border border-[#DDD9D0] px-3 py-1 font-semibold disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* DRAWERS */}
      <AdminSlideOver
        open={drawer === 'quiz'}
        title={editingQuizId ? 'Edit Course Quiz' : 'Create Course Quiz'}
        onClose={() => setDrawer(null)}
      >
        <form onSubmit={handleSaveQuiz} className="space-y-4">
          {!editingQuizId && (
            <div>
              <label htmlFor="adm-qz-crs" className="block text-xs font-semibold text-slate-700">
                Course
              </label>
              <select
                id="adm-qz-crs"
                value={quizCourseId}
                onChange={(e) => setQuizCourseId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label htmlFor="adm-qz-title" className="block text-xs font-semibold text-slate-700">
              Quiz Title
            </label>
            <input
              id="adm-qz-title"
              type="text"
              required
              value={quizTitle}
              onChange={(e) => setQuizTitle(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label htmlFor="adm-qz-desc" className="block text-xs font-semibold text-slate-700">
              Description
            </label>
            <input
              id="adm-qz-desc"
              type="text"
              value={quizDesc}
              onChange={(e) => setQuizDesc(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label htmlFor="adm-qz-pass" className="block text-xs font-semibold text-slate-700">
              Passing Score (%)
            </label>
            <input
              id="adm-qz-pass"
              type="number"
              min={10}
              max={100}
              value={quizPass}
              onChange={(e) => setQuizPass(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
            />
          </div>
          <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
            <button
              type="submit"
              className="rounded-lg bg-[#15131B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#262330]"
            >
              {editingQuizId ? 'Save Quiz Changes' : 'Create Quiz'}
            </button>
            <button
              type="button"
              onClick={() => setDrawer(null)}
              className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
          </div>
        </form>
      </AdminSlideOver>

      <AdminSlideOver
        open={drawer === 'question'}
        title={editingQuestionId ? 'Edit Question' : 'Add Quiz Question'}
        onClose={() => setDrawer(null)}
      >
        <form onSubmit={handleSaveQuestion} className="space-y-4">
          <div>
            <label htmlFor="adm-q-text" className="block text-xs font-semibold text-slate-700">
              Question Prompt
            </label>
            <input
              id="adm-q-text"
              type="text"
              required
              value={qText}
              onChange={(e) => setQText(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700">Answer Options</p>
            <input
              type="text"
              required
              aria-label="Option 1"
              value={qOption1}
              onChange={(e) => setQOption1(e.target.value)}
              placeholder="Option 1"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              aria-label="Option 2"
              value={qOption2}
              onChange={(e) => setQOption2(e.target.value)}
              placeholder="Option 2"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              aria-label="Option 3"
              value={qOption3}
              onChange={(e) => setQOption3(e.target.value)}
              placeholder="Option 3 (optional)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              aria-label="Option 4"
              value={qOption4}
              onChange={(e) => setQOption4(e.target.value)}
              placeholder="Option 4 (optional)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="adm-q-corr" className="block text-xs font-semibold text-slate-700">
                Correct Option
              </label>
              <select
                id="adm-q-corr"
                value={qCorrectIdx}
                onChange={(e) => setQCorrectIdx(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                <option value={0}>Option 1</option>
                <option value={1}>Option 2</option>
                <option value={2}>Option 3</option>
                <option value={3}>Option 4</option>
              </select>
            </div>
            <div>
              <label htmlFor="adm-q-marks" className="block text-xs font-semibold text-slate-700">
                Marks
              </label>
              <input
                id="adm-q-marks"
                type="number"
                min={1}
                value={qMarks}
                onChange={(e) => setQMarks(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
              />
            </div>
          </div>
          <div>
            <label htmlFor="adm-q-exp" className="block text-xs font-semibold text-slate-700">
              Explanation
            </label>
            <textarea
              id="adm-q-exp"
              rows={3}
              value={qExplanation}
              onChange={(e) => setQExplanation(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
            <button
              type="submit"
              className="rounded-lg bg-[#15131B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#262330]"
            >
              {editingQuestionId ? 'Save Question' : 'Add Question'}
            </button>
            <button
              type="button"
              onClick={() => setDrawer(null)}
              className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
          </div>
        </form>
      </AdminSlideOver>

      <AdminSlideOver
        open={drawer === 'flashcard'}
        title={editingFlashcardId ? 'Edit Flashcard' : 'Create Flashcard'}
        onClose={() => setDrawer(null)}
      >
        <form onSubmit={handleSaveFlashcard} className="space-y-4">
          {!editingFlashcardId && (
            <div>
              <label htmlFor="adm-fc-crs" className="block text-xs font-semibold text-slate-700">
                Course
              </label>
              <select
                id="adm-fc-crs"
                value={fcCourseId}
                onChange={(e) => setFcCourseId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label htmlFor="adm-fc-topic" className="block text-xs font-semibold text-slate-700">
              Topic Label
            </label>
            <input
              id="adm-fc-topic"
              type="text"
              required
              value={fcTopic}
              onChange={(e) => setFcTopic(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label htmlFor="adm-fc-front" className="block text-xs font-semibold text-slate-700">
              Front Question
            </label>
            <input
              id="adm-fc-front"
              type="text"
              required
              value={fcFront}
              onChange={(e) => setFcFront(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label htmlFor="adm-fc-back" className="block text-xs font-semibold text-slate-700">
              Back Answer
            </label>
            <textarea
              id="adm-fc-back"
              rows={4}
              required
              value={fcBack}
              onChange={(e) => setFcBack(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
            <button
              type="submit"
              className="rounded-lg bg-[#15131B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#262330]"
            >
              {editingFlashcardId ? 'Save Flashcard' : 'Create Flashcard'}
            </button>
            <button
              type="button"
              onClick={() => setDrawer(null)}
              className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
          </div>
        </form>
      </AdminSlideOver>
    </div>
  );
};
