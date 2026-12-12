import React, { useState } from 'react';
import { Plus, Trash2, Edit3, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import type {
  AssessmentQuestion,
  AssessmentFormat,
  QuestionDifficulty,
  Subject,
  TermCategory,
} from '../../types/models';
import type { HydratedTerm } from '../../pages/DictionaryPages';

interface AdminTestsManagerProps {
  questions: AssessmentQuestion[];
  terms: HydratedTerm[];
  subjects: Subject[];
  categories: TermCategory[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

const FORMATS: Array<{ id: AssessmentFormat; label: string }> = [
  { id: 'MCQ', label: 'Multiple Choice' },
  { id: 'QNA', label: 'Question & Answer' },
  { id: 'TRUE_FALSE', label: 'True or False' },
  { id: 'FILL_BLANK', label: 'Fill in the Blanks' },
  { id: 'CASE_STUDY', label: 'Case Study' },
];

export const AdminTestsManager: React.FC<AdminTestsManagerProps> = ({
  questions,
  terms,
  subjects,
  categories,
  onRefresh,
  onToast,
}) => {
  const { authFetch } = useAuth();
  const [formatFilter, setFormatFilter] = useState<string>('ALL');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('ALL');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Form fields
  const [format, setFormat] = useState<AssessmentFormat>('MCQ');
  const [prompt, setPrompt] = useState('');
  const [scenarioText, setScenarioText] = useState('');
  const [difficulty, setDifficulty] = useState<QuestionDifficulty>('MEDIUM');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || '');
  const [termIds, setTermIds] = useState<string[]>([]);
  const [explanation, setExplanation] = useState('');
  const [status, setStatus] = useState<'ACTIVE' | 'DRAFT'>('ACTIVE');

  // MCQ / TF options
  const [options, setOptions] = useState<Array<{ id: string; text: string; isCorrect: boolean }>>([
    { id: 'opt_1', text: '', isCorrect: true },
    { id: 'opt_2', text: '', isCorrect: false },
    { id: 'opt_3', text: '', isCorrect: false },
    { id: 'opt_4', text: '', isCorrect: false },
  ]);

  // Fill blank / QnA
  const [acceptedAnswers, setAcceptedAnswers] = useState('');
  const [referenceAnswer, setReferenceAnswer] = useState('');
  const [keyConcepts, setKeyConcepts] = useState('');

  // Case study sub-question (simple builder for 2 parts)
  const [casePart1Prompt, setCasePart1Prompt] = useState('');
  const [casePart1OptA, setCasePart1OptA] = useState('');
  const [casePart1OptB, setCasePart1OptB] = useState('');
  const [casePart1Correct, setCasePart1Correct] = useState<'a' | 'b'>('a');
  const [casePart2Prompt, setCasePart2Prompt] = useState('');
  const [casePart2Ref, setCasePart2Ref] = useState('');
  const [casePart2Keys, setCasePart2Keys] = useState('');

  const resetForm = (nextFmt: AssessmentFormat = 'MCQ') => {
    setEditingId(null);
    setFormat(nextFmt);
    setPrompt('');
    setScenarioText('');
    setDifficulty('MEDIUM');
    setSubjectId(subjects[0]?.id || '');
    setCategoryId(categories[0]?.id || '');
    setTermIds([]);
    setExplanation('');
    setStatus('ACTIVE');
    if (nextFmt === 'TRUE_FALSE') {
      setOptions([
        { id: 'true', text: 'True', isCorrect: true },
        { id: 'false', text: 'False', isCorrect: false },
      ]);
    } else {
      setOptions([
        { id: 'opt_1', text: '', isCorrect: true },
        { id: 'opt_2', text: '', isCorrect: false },
        { id: 'opt_3', text: '', isCorrect: false },
        { id: 'opt_4', text: '', isCorrect: false },
      ]);
    }
    setAcceptedAnswers('');
    setReferenceAnswer('');
    setKeyConcepts('');
    setCasePart1Prompt('');
    setCasePart1OptA('');
    setCasePart1OptB('');
    setCasePart1Correct('a');
    setCasePart2Prompt('');
    setCasePart2Ref('');
    setCasePart2Keys('');
    setError(null);
    setShowForm(true);
  };

  const openEdit = (q: AssessmentQuestion) => {
    setEditingId(q.id);
    setFormat(q.format);
    setPrompt(q.prompt);
    setScenarioText(q.scenarioText || '');
    setDifficulty(q.difficulty);
    setSubjectId(q.subjectId || subjects[0]?.id || '');
    setCategoryId(q.categoryId || categories[0]?.id || '');
    setTermIds(q.termIds || []);
    setExplanation(q.explanation || '');
    setStatus(q.status);
    setOptions(
      q.options && q.options.length > 0
        ? q.options
        : [
            { id: 'opt_1', text: '', isCorrect: true },
            { id: 'opt_2', text: '', isCorrect: false },
          ]
    );
    setAcceptedAnswers((q.acceptedAnswers || []).join(', '));
    setReferenceAnswer(q.referenceAnswer || '');
    setKeyConcepts((q.keyConcepts || []).join(', '));
    setError(null);
    setShowForm(true);
  };

  const handleFormatSwitch = (nextFmt: AssessmentFormat) => {
    setFormat(nextFmt);
    if (nextFmt === 'TRUE_FALSE') {
      setOptions([
        { id: 'true', text: 'True', isCorrect: true },
        { id: 'false', text: 'False', isCorrect: false },
      ]);
    } else if (nextFmt === 'MCQ' && options.length < 3) {
      setOptions([
        { id: 'opt_1', text: '', isCorrect: true },
        { id: 'opt_2', text: '', isCorrect: false },
        { id: 'opt_3', text: '', isCorrect: false },
        { id: 'opt_4', text: '', isCorrect: false },
      ]);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const caseSubQuestions =
        format === 'CASE_STUDY'
          ? [
              ...(casePart1Prompt.trim()
                ? [
                    {
                      id: 'sub_1',
                      prompt: casePart1Prompt.trim(),
                      type: 'MCQ' as const,
                      options: [
                        { id: 'a', text: casePart1OptA.trim() || 'Option A', isCorrect: casePart1Correct === 'a' },
                        { id: 'b', text: casePart1OptB.trim() || 'Option B', isCorrect: casePart1Correct === 'b' },
                      ],
                    },
                  ]
                : []),
              ...(casePart2Prompt.trim()
                ? [
                    {
                      id: 'sub_2',
                      prompt: casePart2Prompt.trim(),
                      type: 'QNA' as const,
                      referenceAnswer: casePart2Ref.trim(),
                      keyConcepts: casePart2Keys
                        .split(',')
                        .map((k) => k.trim())
                        .filter(Boolean),
                    },
                  ]
                : []),
            ]
          : [];

      const payload = {
        format,
        prompt,
        scenarioText,
        difficulty,
        subjectId,
        categoryId,
        termIds,
        explanation,
        status,
        options: format === 'MCQ' || format === 'TRUE_FALSE' ? options.filter((o) => o.text.trim()) : [],
        acceptedAnswers: format === 'FILL_BLANK' ? acceptedAnswers : '',
        referenceAnswer: format === 'QNA' ? referenceAnswer : '',
        keyConcepts: format === 'QNA' ? keyConcepts : '',
        ...(caseSubQuestions.length > 0 ? { caseSubQuestions } : {}),
      };

      const url = editingId
        ? `/api/admin/tests/questions/${encodeURIComponent(editingId)}`
        : '/api/admin/tests/questions';
      const method = editingId ? 'PUT' : 'POST';

      const res = await authFetch(url, { method, body: JSON.stringify(payload) });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Could not save question.');
        return;
      }
      setShowForm(false);
      onToast(editingId ? 'Question updated.' : 'Assessment question created.');
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await authFetch(`/api/admin/tests/questions/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      onToast('Question deleted.');
      await onRefresh();
    }
  };

  const filtered = questions.filter((q) => {
    if (formatFilter !== 'ALL' && q.format !== formatFilter) return false;
    if (difficultyFilter !== 'ALL' && q.difficulty !== difficultyFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B2F61]">Test Management</h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600">
            Create and manage MCQ, QnA, True or False, Fill in the Blanks, and Case Study questions connected to financial terms.
          </p>
        </div>
        <button
          type="button"
          onClick={() => resetForm('MCQ')}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#00B8DB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#009AB8] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Create Question</span>
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          <AlertCircle className="h-4 w-4" />
          <span>{error}</span>
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSave} className="rounded-xl border border-[#00B8DB] bg-white p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-display text-lg font-bold text-[#0B2F61]">
              {editingId ? 'Edit Assessment Question' : 'New Assessment Question'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs font-semibold text-slate-500 hover:text-black cursor-pointer"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-black">Test Format</label>
              <select
                value={format}
                onChange={(e) => handleFormatSwitch(e.target.value as AssessmentFormat)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-black"
              >
                {FORMATS.map((f) => (
                  <option key={f.id} value={f.id}>{f.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-black">Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as QuestionDifficulty)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-black"
              >
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-black">Subject</label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-black"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-black">Category</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-black"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          {format === 'CASE_STUDY' && (
            <div>
              <label className="block text-xs font-semibold text-black">Business / Financial Scenario *</label>
              <textarea
                rows={3}
                required
                value={scenarioText}
                onChange={(e) => setScenarioText(e.target.value)}
                placeholder="Describe the company balance sheet, cash flows, or policy scenario..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-black"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-black">Question Prompt *</label>
            <textarea
              rows={2}
              required
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                format === 'FILL_BLANK'
                  ? 'Use ______ for the blank, e.g., Current Assets minus Current Liabilities equals ______.'
                  : 'Enter the question prompt...'
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-black"
            />
          </div>

          {(format === 'MCQ' || format === 'TRUE_FALSE') && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-black">Options (select the correct answer)</p>
              {options.map((opt, idx) => (
                <div key={opt.id} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="correct_opt"
                    checked={opt.isCorrect}
                    onChange={() =>
                      setOptions((prev) =>
                        prev.map((o, i) => ({ ...o, isCorrect: i === idx }))
                      )
                    }
                    className="h-4 w-4 accent-[#00B8DB]"
                  />
                  <input
                    type="text"
                    value={opt.text}
                    readOnly={format === 'TRUE_FALSE'}
                    onChange={(e) =>
                      setOptions((prev) =>
                        prev.map((o, i) => (i === idx ? { ...o, text: e.target.value } : o))
                      )
                    }
                    placeholder={`Option ${idx + 1}`}
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-black"
                  />
                </div>
              ))}
            </div>
          )}

          {format === 'FILL_BLANK' && (
            <div>
              <label className="block text-xs font-semibold text-black">
                Accepted Answers (comma separated) *
              </label>
              <input
                type="text"
                required
                value={acceptedAnswers}
                onChange={(e) => setAcceptedAnswers(e.target.value)}
                placeholder="e.g., Working Capital, Net Working Capital, NWC"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-black"
              />
            </div>
          )}

          {format === 'QNA' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-black">Reference Answer *</label>
                <textarea
                  rows={3}
                  required
                  value={referenceAnswer}
                  onChange={(e) => setReferenceAnswer(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-black"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-black">
                  Key Evaluation Concepts (comma separated)
                </label>
                <textarea
                  rows={3}
                  value={keyConcepts}
                  onChange={(e) => setKeyConcepts(e.target.value)}
                  placeholder="e.g., current assets, current liabilities, liquidity"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-black"
                />
              </div>
            </div>
          )}

          {format === 'CASE_STUDY' && !editingId && (
            <div className="grid grid-cols-1 gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#0B2F61]">Part 1 (MCQ Sub-question)</p>
                <input
                  type="text"
                  value={casePart1Prompt}
                  onChange={(e) => setCasePart1Prompt(e.target.value)}
                  placeholder="Sub-question 1 prompt"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={casePart1OptA}
                  onChange={(e) => setCasePart1OptA(e.target.value)}
                  placeholder="Option A"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={casePart1OptB}
                  onChange={(e) => setCasePart1OptB(e.target.value)}
                  placeholder="Option B"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                />
                <select
                  value={casePart1Correct}
                  onChange={(e) => setCasePart1Correct(e.target.value as 'a' | 'b')}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="a">Option A is correct</option>
                  <option value="b">Option B is correct</option>
                </select>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#0B2F61]">Part 2 (Descriptive Sub-question)</p>
                <input
                  type="text"
                  value={casePart2Prompt}
                  onChange={(e) => setCasePart2Prompt(e.target.value)}
                  placeholder="Sub-question 2 prompt"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={casePart2Ref}
                  onChange={(e) => setCasePart2Ref(e.target.value)}
                  placeholder="Reference explanation"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={casePart2Keys}
                  onChange={(e) => setCasePart2Keys(e.target.value)}
                  placeholder="Key terms (comma separated)"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-black">Explanation Shown After Submission</label>
            <textarea
              rows={2}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-black"
            />
          </div>

          <div>
            <p className="text-xs font-semibold text-black mb-1.5">
              Connect to Financial Terms (used for Terms Mastered calculation)
            </p>
            <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto rounded-lg border border-slate-200 p-2">
              {terms.map((t) => {
                const active = termIds.includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() =>
                      setTermIds((prev) =>
                        prev.includes(t.id) ? prev.filter((x) => x !== t.id) : [...prev, t.id]
                      )
                    }
                    className={`rounded-md border px-2 py-1 text-[11px] cursor-pointer ${
                      active
                        ? 'border-[#00B8DB] bg-[#E6F8FC] text-[#0B2F61] font-semibold'
                        : 'border-slate-200 bg-slate-50 text-slate-700'
                    }`}
                  >
                    {t.term}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as 'ACTIVE' | 'DRAFT')}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-black"
            >
              <option value="ACTIVE">Active (Available in Student Tests)</option>
              <option value="DRAFT">Draft</option>
            </select>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[#00B8DB] px-5 py-2 text-xs font-semibold text-white hover:bg-[#009AB8] cursor-pointer"
              >
                {saving ? 'Saving...' : editingId ? 'Update Question' : 'Save Question'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={formatFilter}
          onChange={(e) => setFormatFilter(e.target.value)}
          aria-label="Filter questions by format"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-black"
        >
          <option value="ALL">All Formats ({questions.length})</option>
          {FORMATS.map((f) => (
            <option key={f.id} value={f.id}>
              {f.label} ({questions.filter((q) => q.format === f.id).length})
            </option>
          ))}
        </select>

        <select
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value)}
          aria-label="Filter questions by difficulty"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-black"
        >
          <option value="ALL">All Difficulties</option>
          <option value="EASY">Easy</option>
          <option value="MEDIUM">Medium</option>
          <option value="HARD">Hard</option>
        </select>
      </div>

      {/* Question List */}
      <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
        {filtered.map((q) => (
          <div key={q.id} className="flex items-start justify-between gap-4 p-4">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#00B8DB]">
                {q.format} · {q.difficulty} · {q.status}
              </p>
              <p className="mt-1 text-sm font-semibold text-[#0B2F61]">{q.prompt}</p>
              {q.termIds.length > 0 && (
                <p className="mt-1 text-[11px] text-slate-500">
                  Linked Terms:{' '}
                  {q.termIds
                    .map((tid) => terms.find((t) => t.id === tid)?.term || tid)
                    .join(', ')}
                </p>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => openEdit(q)}
                title="Edit question"
                className="rounded-md border border-slate-200 p-1.5 text-[#0B2F61] hover:border-[#00B8DB] cursor-pointer"
              >
                <Edit3 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleDelete(q.id)}
                title="Delete question"
                className="rounded-md border border-slate-200 p-1.5 text-slate-500 hover:border-red-300 hover:text-red-700 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
