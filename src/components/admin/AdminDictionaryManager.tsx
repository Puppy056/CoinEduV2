import React, { useState } from 'react';
import {
  Plus,
  Edit3,
  Trash2,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  Search,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import type { HydratedTerm } from '../../pages/DictionaryPages';
import type { Subject, TermCategory, SpecialistContribution } from '../../types/models';

interface AdminDictionaryManagerProps {
  terms: HydratedTerm[];
  categories: TermCategory[];
  subjects: Subject[];
  pendingContributions: SpecialistContribution[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export const AdminDictionaryManager: React.FC<AdminDictionaryManagerProps> = ({
  terms,
  categories,
  subjects,
  pendingContributions,
  onRefresh,
  onToast,
}) => {
  const { authFetch } = useAuth();
  const [subTab, setSubTab] = useState<'terms' | 'categories' | 'subjects' | 'pending'>('terms');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [error, setError] = useState<string | null>(null);

  // Term form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [termName, setTermName] = useState('');
  const [aliases, setAliases] = useState('');
  const [officialDefinition, setOfficialDefinition] = useState('');
  const [detailedExplanation, setDetailedExplanation] = useState('');
  const [practicalExamples, setPracticalExamples] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || '');
  const [subjectIds, setSubjectIds] = useState<string[]>([]);
  const [relatedTermIds, setRelatedTermIds] = useState<string[]>([]);
  const [status, setStatus] = useState<'PUBLISHED' | 'DRAFT'>('PUBLISHED');
  const [saving, setSaving] = useState(false);

  // Category & Subject forms
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [subjName, setSubjName] = useState('');
  const [subjDesc, setSubjDesc] = useState('');

  const openCreateForm = () => {
    setEditingId(null);
    setTermName('');
    setAliases('');
    setOfficialDefinition('');
    setDetailedExplanation('');
    setPracticalExamples('');
    setVideoUrl('');
    setCategoryId(categories[0]?.id || '');
    setSubjectIds(subjects[0] ? [subjects[0].id] : []);
    setRelatedTermIds([]);
    setStatus('PUBLISHED');
    setError(null);
    setShowForm(true);
  };

  const openEditForm = (t: HydratedTerm) => {
    setEditingId(t.id);
    setTermName(t.term);
    setAliases((t.aliases || []).join(', '));
    setOfficialDefinition(t.officialDefinition);
    setDetailedExplanation(t.detailedExplanation);
    setPracticalExamples((t.practicalExamples || []).join('\n'));
    setVideoUrl(t.videoUrl || '');
    setCategoryId(t.categoryId || categories[0]?.id || '');
    setSubjectIds(t.subjectIds || []);
    setRelatedTermIds(t.relatedTermIds || []);
    setStatus(t.status === 'DRAFT' ? 'DRAFT' : 'PUBLISHED');
    setError(null);
    setShowForm(true);
  };

  const handleSaveTerm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        term: termName,
        aliases,
        officialDefinition,
        detailedExplanation,
        practicalExamples,
        videoUrl,
        categoryId,
        subjectIds,
        relatedTermIds,
        status,
      };
      const url = editingId
        ? `/api/admin/dictionary/terms/${encodeURIComponent(editingId)}`
        : '/api/admin/dictionary/terms';
      const method = editingId ? 'PUT' : 'POST';

      const res = await authFetch(url, { method, body: JSON.stringify(payload) });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Could not save term.');
        return;
      }
      setShowForm(false);
      onToast(editingId ? 'Financial term updated.' : 'New financial term added.');
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (t: HydratedTerm) => {
    const nextStatus = t.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    const res = await authFetch(`/api/admin/dictionary/terms/${encodeURIComponent(t.id)}`, {
      method: 'PUT',
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      onToast(`"${t.term}" is now ${nextStatus === 'PUBLISHED' ? 'Published' : 'Unpublished (Draft)'}.`);
      await onRefresh();
    }
  };

  const handleDeleteTerm = async (t: HydratedTerm) => {
    const res = await authFetch(`/api/admin/dictionary/terms/${encodeURIComponent(t.id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      onToast(`Deleted "${t.term}".`);
      await onRefresh();
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/dictionary/categories', {
      method: 'POST',
      body: JSON.stringify({ name: catName, description: catDesc }),
    });
    if (res.ok) {
      setCatName('');
      setCatDesc('');
      onToast('Category added.');
      await onRefresh();
    }
  };

  const handleDeleteCategory = async (id: string) => {
    const res = await authFetch(`/api/admin/dictionary/categories/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      onToast('Category removed.');
      await onRefresh();
    }
  };

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/dictionary/subjects', {
      method: 'POST',
      body: JSON.stringify({ name: subjName, description: subjDesc }),
    });
    if (res.ok) {
      setSubjName('');
      setSubjDesc('');
      onToast('Subject added.');
      await onRefresh();
    }
  };

  const handleDeleteSubject = async (id: string) => {
    const res = await authFetch(`/api/admin/dictionary/subjects/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      onToast('Subject removed.');
      await onRefresh();
    }
  };

  const handleContributionDecision = async (id: string, decision: 'APPROVED' | 'REJECTED') => {
    const res = await authFetch(
      `/api/admin/specialists/contributions/${encodeURIComponent(id)}/decision`,
      {
        method: 'POST',
        body: JSON.stringify({
          decision,
          reviewNote: decision === 'APPROVED' ? 'Verified and published to CoinEdu Dictionary.' : 'Needs further academic detail.',
        }),
      }
    );
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Action failed.');
      return;
    }
    onToast(decision === 'APPROVED' ? 'Term approved & published to Dictionary!' : 'Submission rejected.');
    await onRefresh();
  };

  const filteredTerms = terms.filter((t) => {
    if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      t.term.toLowerCase().includes(q) ||
      t.officialDefinition.toLowerCase().includes(q) ||
      t.categoryName.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B2F61]">Dictionary Management</h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600">
            Add, edit, publish, and organize financial terms, videos, categories, subjects, and specialist submissions.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'terms', label: `Terms (${terms.length})` },
            { id: 'categories', label: `Categories (${categories.length})` },
            { id: 'subjects', label: `Subjects (${subjects.length})` },
            { id: 'pending', label: `Pending Review (${pendingContributions.length})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id as typeof subTab)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                subTab === item.id
                  ? 'bg-[#0B2F61] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* TERMS TAB */}
      {subTab === 'terms' && (
        <div className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 flex-wrap items-center gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search dictionary terms..."
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-black focus:border-[#00B8DB] focus:outline-none"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter terms by status"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-black focus:border-[#00B8DB] focus:outline-none"
              >
                <option value="ALL">All Statuses</option>
                <option value="PUBLISHED">Published</option>
                <option value="DRAFT">Draft / Unpublished</option>
              </select>
            </div>
            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#00B8DB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#009AB8] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add New Term</span>
            </button>
          </div>

          {showForm && (
            <form
              onSubmit={handleSaveTerm}
              className="rounded-xl border border-[#00B8DB] bg-white p-6 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="font-display text-lg font-bold text-[#0B2F61]">
                  {editingId ? 'Edit Financial Term' : 'Add New Financial Term'}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="text-xs font-semibold text-slate-500 hover:text-black cursor-pointer"
                >
                  Close
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-black">Term Name *</label>
                  <input
                    type="text"
                    required
                    value={termName}
                    onChange={(e) => setTermName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-black">Aliases / Acronyms (comma separated)</label>
                  <input
                    type="text"
                    value={aliases}
                    onChange={(e) => setAliases(e.target.value)}
                    placeholder="e.g., NWC, Net Working Capital"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-black">Official Definition *</label>
                <textarea
                  rows={2}
                  required
                  value={officialDefinition}
                  onChange={(e) => setOfficialDefinition(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-black">Detailed Explanation</label>
                <textarea
                  rows={4}
                  value={detailedExplanation}
                  onChange={(e) => setDetailedExplanation(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-black">Practical Examples (one per line)</label>
                <textarea
                  rows={3}
                  value={practicalExamples}
                  onChange={(e) => setPracticalExamples(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
                <div>
                  <label className="block text-xs font-semibold text-black">Explanation Video URL</label>
                  <input
                    type="url"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-black">Publication Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as 'PUBLISHED' | 'DRAFT')}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-black"
                  >
                    <option value="PUBLISHED">Published</option>
                    <option value="DRAFT">Draft (Unpublished)</option>
                  </select>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-black mb-1.5">Related Subjects</p>
                <div className="flex flex-wrap gap-2">
                  {subjects.map((s) => {
                    const active = subjectIds.includes(s.id);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() =>
                          setSubjectIds((prev) =>
                            prev.includes(s.id) ? prev.filter((x) => x !== s.id) : [...prev, s.id]
                          )
                        }
                        className={`rounded-lg border px-2.5 py-1 text-xs cursor-pointer ${
                          active
                            ? 'border-[#00B8DB] bg-[#E6F8FC] text-[#0B2F61] font-semibold'
                            : 'border-slate-200 bg-white text-slate-700'
                        }`}
                      >
                        {s.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-black mb-1.5">Related Terms</p>
                <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto rounded-lg border border-slate-200 p-2">
                  {terms
                    .filter((t) => t.id !== editingId)
                    .map((t) => {
                      const active = relatedTermIds.includes(t.id);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() =>
                            setRelatedTermIds((prev) =>
                              prev.includes(t.id) ? prev.filter((x) => x !== t.id) : [...prev, t.id]
                            )
                          }
                          className={`rounded-md border px-2 py-1 text-[11px] cursor-pointer ${
                            active
                              ? 'border-[#0B2F61] bg-[#0B2F61] text-white'
                              : 'border-slate-200 bg-slate-50 text-slate-700'
                          }`}
                        >
                          {t.term}
                        </button>
                      );
                    })}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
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
                  className="rounded-lg bg-[#00B8DB] px-5 py-2 text-xs font-semibold text-white hover:bg-[#009AB8] disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : editingId ? 'Update Term' : 'Create Term'}
                </button>
              </div>
            </form>
          )}

          {/* Terms Table */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Term</th>
                    <th className="px-4 py-3 font-semibold">Category</th>
                    <th className="px-4 py-3 font-semibold text-right">Searches</th>
                    <th className="px-4 py-3 font-semibold text-right">Views</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTerms.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-display font-bold text-[#0B2F61]">{t.term}</p>
                        <p className="line-clamp-1 text-[11px] text-slate-500 max-w-md">
                          {t.officialDefinition}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{t.categoryName}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-black">{t.searchCount}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-black">{t.viewCount}</td>
                      <td className="px-4 py-3 font-semibold">
                        <span className={t.status === 'PUBLISHED' ? 'text-[#00B8DB]' : 'text-slate-500'}>
                          {t.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleTogglePublish(t)}
                            title={t.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                            className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:border-[#0B2F61] hover:text-[#0B2F61] cursor-pointer"
                          >
                            {t.status === 'PUBLISHED' ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditForm(t)}
                            title="Edit term"
                            className="rounded-md border border-slate-200 p-1.5 text-[#0B2F61] hover:border-[#00B8DB] cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTerm(t)}
                            title="Delete term"
                            className="rounded-md border border-slate-200 p-1.5 text-slate-500 hover:border-red-300 hover:text-red-700 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* CATEGORIES TAB */}
      {subTab === 'categories' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form onSubmit={handleCreateCategory} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 lg:col-span-4 h-fit">
            <h2 className="font-display text-base font-bold text-[#0B2F61]">Add Term Category</h2>
            <div>
              <label className="block text-xs font-semibold text-black">Category Name *</label>
              <input
                type="text"
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-black"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-black">Description</label>
              <textarea
                rows={3}
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-black"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-[#00B8DB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#009AB8] cursor-pointer"
            >
              Add Category
            </button>
          </form>

          <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 lg:col-span-8">
            {categories.map((cat) => (
              <div key={cat.id} className="flex items-start justify-between gap-4 p-4">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#0B2F61]">{cat.name}</h3>
                  <p className="mt-0.5 text-xs text-slate-600">{cat.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteCategory(cat.id)}
                  className="rounded-md border border-slate-200 p-1.5 text-slate-500 hover:border-red-300 hover:text-red-700 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBJECTS TAB */}
      {subTab === 'subjects' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form onSubmit={handleCreateSubject} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 lg:col-span-4 h-fit">
            <h2 className="font-display text-base font-bold text-[#0B2F61]">Add Finance Subject</h2>
            <div>
              <label className="block text-xs font-semibold text-black">Subject Name *</label>
              <input
                type="text"
                required
                value={subjName}
                onChange={(e) => setSubjName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-black"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-black">Description</label>
              <textarea
                rows={3}
                value={subjDesc}
                onChange={(e) => setSubjDesc(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-black"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-[#00B8DB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#009AB8] cursor-pointer"
            >
              Add Subject
            </button>
          </form>

          <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 lg:col-span-8">
            {subjects.map((subj) => (
              <div key={subj.id} className="flex items-start justify-between gap-4 p-4">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#0B2F61]">{subj.name}</h3>
                  <p className="mt-0.5 text-xs text-slate-600">{subj.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteSubject(subj.id)}
                  className="rounded-md border border-slate-200 p-1.5 text-slate-500 hover:border-red-300 hover:text-red-700 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PENDING SPECIALIST TERMS TAB */}
      {subTab === 'pending' && (
        <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
          {pendingContributions.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-600">
              No pending specialist term submissions awaiting review.
            </div>
          ) : (
            pendingContributions.map((c) => (
              <div key={c.id} className="p-5 space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#0B2F61]">{c.termName}</h3>
                    <p className="text-xs text-slate-500">
                      Submitted by {c.specialistName} · {new Date(c.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleContributionDecision(c.id, 'APPROVED')}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#00B8DB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#009AB8] cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve & Publish
                    </button>
                    <button
                      type="button"
                      onClick={() => handleContributionDecision(c.id, 'REJECTED')}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </button>
                  </div>
                </div>
                <p className="text-xs text-black">
                  <strong>Definition:</strong> {c.officialDefinition}
                </p>
                <p className="text-xs text-slate-700">{c.detailedExplanation}</p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
