import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  PlusCircle,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  UserCheck,
  ArrowRight,
  Save,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import type {
  Subject,
  TermCategory,
  SpecialistContribution,
  SpecialistApplication,
} from '../../types/models';

interface SpecialistDashboardData {
  profile: {
    fullName: string;
    email: string;
    college: string;
    courseOfStudy: string;
    specialistBio: string;
    specialistApprovedAt: string | null;
  };
  summary: {
    totalSubmissions: number;
    approvedCount: number;
    pendingCount: number;
    rejectedCount: number;
    publishedTermCount: number;
  };
  contributions: SpecialistContribution[];
  subjects: Subject[];
  categories: TermCategory[];
}

interface SpecialistWorkspaceProps {
  application: SpecialistApplication | null;
  onSubmitted?: () => void;
}

export const SpecialistWorkspace: React.FC<SpecialistWorkspaceProps> = ({
  application,
  onSubmitted,
}) => {
  const { user, authFetch, updateUser } = useAuth();
  const isApproved = Boolean(
    user?.isSpecialist || user?.roleName === 'ADMIN' || user?.roleName === 'SUPER_ADMIN'
  );

  const [tab, setTab] = useState<'overview' | 'submit' | 'history' | 'profile'>('overview');
  const [data, setData] = useState<SpecialistDashboardData | null>(null);
  const [loading, setLoading] = useState(false);

  // Submit term form
  const [termName, setTermName] = useState('');
  const [aliases, setAliases] = useState('');
  const [officialDefinition, setOfficialDefinition] = useState('');
  const [detailedExplanation, setDetailedExplanation] = useState('');
  const [practicalExamples, setPracticalExamples] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [subjectIds, setSubjectIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Specialist bio
  const [specialistBio, setSpecialistBio] = useState('');
  const [savingBio, setSavingBio] = useState(false);

  const loadDashboard = useCallback(async () => {
    if (!isApproved) return;
    setLoading(true);
    try {
      const res = await authFetch('/api/specialist/dashboard');
      if (res.ok) {
        const json = (await res.json()) as SpecialistDashboardData;
        setData(json);
        setSpecialistBio(json.profile.specialistBio || '');
        if (!categoryId && json.categories[0]) {
          setCategoryId(json.categories[0].id);
        }
        if (subjectIds.length === 0 && json.subjects[0]) {
          setSubjectIds([json.subjects[0].id]);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [isApproved, authFetch, categoryId, subjectIds.length]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (!isApproved) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 space-y-5">
        <div className="flex items-center gap-3">
          <Award className="h-7 w-7 text-[#00B8DB]" />
          <div>
            <h1 className="font-display text-2xl font-bold text-[#0B2F61]">
              CoinEdu Specialist Programme
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              Contribute verified financial dictionary terms for editorial approval.
            </p>
          </div>
        </div>

        {application ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0B2F61]">
              Your Application Status: <span className="text-[#00B8DB]">{application.status}</span>
            </p>
            <p className="text-xs text-slate-600">
              Submitted on {new Date(application.createdAt).toLocaleDateString()} for {application.courseOfStudy}.
            </p>
            {application.reviewNote && (
              <p className="text-xs text-black">
                <strong>Administrator Note:</strong> {application.reviewNote}
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-slate-700 leading-relaxed">
              Approved CoinEdu Specialists get access to a dedicated submission workspace to draft new financial terminology entries, practical examples, and video links. Every submission is reviewed by our editorial administrators prior to publication.
            </p>
            <Link
              to="/become-specialist"
              className="inline-flex items-center gap-2 rounded-lg bg-[#00B8DB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#009AB8]"
            >
              <span>Apply to Become a Specialist</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </div>
    );
  }

  const toggleSubject = (id: string) => {
    setSubjectIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmitTerm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await authFetch('/api/specialist/contributions', {
        method: 'POST',
        body: JSON.stringify({
          termName,
          aliases,
          officialDefinition,
          detailedExplanation,
          practicalExamples,
          videoUrl,
          categoryId,
          subjectIds,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Could not submit term.');
        return;
      }
      setFeedback(
        json.message ||
          'Submitted for administrator approval. Unapproved terms are never shown publicly.'
      );
      setTermName('');
      setAliases('');
      setOfficialDefinition('');
      setDetailedExplanation('');
      setPracticalExamples('');
      setVideoUrl('');
      await loadDashboard();
      onSubmitted?.();
      setTab('history');
    } catch {
      setError('Network error while submitting term.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveBio = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBio(true);
    setFeedback(null);
    try {
      const res = await authFetch('/api/specialist/profile', {
        method: 'PUT',
        body: JSON.stringify({ specialistBio }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.user) updateUser(json.user);
        setFeedback('Specialist profile updated.');
        await loadDashboard();
      }
    } finally {
      setSavingBio(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#00B8DB]">
            Verified Contributor Workspace
          </p>
          <h1 className="font-display text-2xl font-bold text-[#0B2F61]">
            CoinEdu Specialist Portal
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'overview', label: 'Dashboard' },
            { id: 'submit', label: 'Submit New Term' },
            { id: 'history', label: 'My Contributions' },
            { id: 'profile', label: 'Specialist Profile' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id as typeof tab);
                setError(null);
              }}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                tab === item.id
                  ? 'bg-[#0B2F61] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-lg border border-[#00B8DB] bg-[#E6F8FC] px-4 py-3 text-xs font-semibold text-[#0B2F61]">
          <CheckCircle2 className="h-4 w-4 text-[#00B8DB]" />
          <span>{feedback}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          <AlertCircle className="h-4 w-4" />
          <span>{error}</span>
        </div>
      )}

      {loading && !data ? (
        <div className="p-8 text-center text-xs text-slate-500">Loading specialist workspace...</div>
      ) : null}

      {tab === 'overview' && data && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-semibold text-slate-500">Total Submissions</p>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#0B2F61]">
                {data.summary.totalSubmissions}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-semibold text-slate-500">Approved & Published</p>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#00B8DB]">
                {data.summary.approvedCount}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-semibold text-slate-500">Pending Review</p>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-black">
                {data.summary.pendingCount}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-semibold text-slate-500">Rejected</p>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-600">
                {data.summary.rejectedCount}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0B2F61]">
                Ready to add a new financial term?
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Draft an official definition, clear explanation, and real-world examples. An administrator will verify and publish your submission.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTab('submit')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#00B8DB] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#009AB8] shrink-0 cursor-pointer"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Submit New Term</span>
            </button>
          </div>
        </div>
      )}

      {tab === 'submit' && data && (
        <form
          onSubmit={handleSubmitTerm}
          className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
        >
          <div className="border-b border-slate-100 pb-3">
            <h2 className="font-display text-lg font-bold text-[#0B2F61]">
              Submit a New Financial Term
            </h2>
            <p className="text-xs text-slate-600">
              All Specialist submissions enter an editorial queue and require administrator approval before appearing publicly.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sp-term-name" className="block text-xs font-semibold text-black">
                Financial Term Name *
              </label>
              <input
                id="sp-term-name"
                type="text"
                required
                value={termName}
                onChange={(e) => setTermName(e.target.value)}
                placeholder="e.g., Deferred Tax Asset"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="sp-term-aliases" className="block text-xs font-semibold text-black">
                Acronyms / Aliases (comma separated)
              </label>
              <input
                id="sp-term-aliases"
                type="text"
                value={aliases}
                onChange={(e) => setAliases(e.target.value)}
                placeholder="e.g., DTA, Future Tax Benefit"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="sp-term-def" className="block text-xs font-semibold text-black">
              Official Definition *
            </label>
            <textarea
              id="sp-term-def"
              rows={2}
              required
              value={officialDefinition}
              onChange={(e) => setOfficialDefinition(e.target.value)}
              placeholder="Concise, textbook-accurate official definition..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="sp-term-exp" className="block text-xs font-semibold text-black">
              Detailed Explanation *
            </label>
            <textarea
              id="sp-term-exp"
              rows={4}
              required
              value={detailedExplanation}
              onChange={(e) => setDetailedExplanation(e.target.value)}
              placeholder="Step-by-step conceptual breakdown, formulas, and relevance for exams..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="sp-term-ex" className="block text-xs font-semibold text-black">
              Practical Examples (one per line)
            </label>
            <textarea
              id="sp-term-ex"
              rows={3}
              value={practicalExamples}
              onChange={(e) => setPracticalExamples(e.target.value)}
              placeholder="Example 1: A company carries forward a business loss..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sp-term-cat" className="block text-xs font-semibold text-black">
                Category *
              </label>
              <select
                id="sp-term-cat"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
              >
                {data.categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="sp-term-video" className="block text-xs font-semibold text-black">
                Suggested Explanation Video URL (optional)
              </label>
              <input
                id="sp-term-video"
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-black mb-2">Related Subjects</p>
            <div className="flex flex-wrap gap-2">
              {data.subjects.map((s) => {
                const active = subjectIds.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => toggleSubject(s.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                      active
                        ? 'border-[#00B8DB] bg-[#E6F8FC] text-[#0B2F61]'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {s.name}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-[#00B8DB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#009AB8] disabled:opacity-60 cursor-pointer"
          >
            <PlusCircle className="h-4 w-4" />
            <span>{submitting ? 'Submitting...' : 'Submit Term for Admin Approval'}</span>
          </button>
        </form>
      )}

      {tab === 'history' && data && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="font-display text-base font-bold text-[#0B2F61]">
              My Contributions & Contribution History
            </h2>
          </div>
          {data.contributions.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-600">
              You have not submitted any financial terms yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.contributions.map((c) => (
                <div key={c.id} className="p-5 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#0B2F61]">{c.termName}</h3>
                    <p className="mt-1 text-xs text-slate-700">{c.officialDefinition}</p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Submitted {new Date(c.createdAt).toLocaleString()}
                    </p>
                    {c.reviewNote && (
                      <p className="mt-1.5 text-xs text-black">
                        <strong>Admin Review Note:</strong> {c.reviewNote}
                      </p>
                    )}
                  </div>
                  <div className="shrink-0">
                    {c.status === 'APPROVED' && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#00B8DB]">
                        <CheckCircle2 className="h-4 w-4" /> Approved & Published
                      </span>
                    )}
                    {c.status === 'PENDING' && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0B2F61]">
                        <Clock className="h-4 w-4" /> Pending Review
                      </span>
                    )}
                    {c.status === 'REJECTED' && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-red-700">
                        <XCircle className="h-4 w-4" /> Rejected
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'profile' && data && (
        <form onSubmit={handleSaveBio} className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#0B2F61]">
            <UserCheck className="h-5 w-5 text-[#00B8DB]" />
            <h2 className="font-display text-lg font-bold">Specialist Profile</h2>
          </div>
          <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3 bg-slate-50 rounded-lg p-4 border border-slate-200">
            <div>
              <p className="text-slate-500">Contributor Name</p>
              <p className="font-semibold text-black">{data.profile.fullName}</p>
            </div>
            <div>
              <p className="text-slate-500">Academic Background</p>
              <p className="font-semibold text-black">
                {data.profile.courseOfStudy || 'Finance Student'}
                {data.profile.college ? ` · ${data.profile.college}` : ''}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Approved Since</p>
              <p className="font-semibold text-black">
                {data.profile.specialistApprovedAt
                  ? new Date(data.profile.specialistApprovedAt).toLocaleDateString()
                  : 'Active'}
              </p>
            </div>
          </div>

          <div>
            <label htmlFor="sp-bio" className="block text-xs font-semibold text-black">
              Specialist Editorial Bio
            </label>
            <textarea
              id="sp-bio"
              rows={4}
              value={specialistBio}
              onChange={(e) => setSpecialistBio(e.target.value)}
              placeholder="Summarize your finance specialization, academic credentials, and editorial focus..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={savingBio}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0B2F61] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#082247] cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{savingBio ? 'Saving...' : 'Save Specialist Bio'}</span>
          </button>
        </form>
      )}
    </div>
  );
};
