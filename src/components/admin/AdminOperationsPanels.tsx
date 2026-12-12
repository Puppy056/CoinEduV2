import React, { useState } from 'react';
import {
  Search,
  UserX,
  UserCheck,
  KeyRound,
  CheckCircle2,
  XCircle,
  Plus,
  Trash2,
  Save,
  ShieldCheck,
  Mail,
  Activity,
  AlertCircle,
  Copy,
  Award,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useAuth } from '../../context/AuthContext';
import type {
  SafeUser,
  SpecialistApplication,
  SpecialistContribution,
  AchievementDefinition,
  AchievementMetricKey,
  ActivityLog,
  ContactSubmission,
  PlatformSettings,
} from '../../types/models';

export interface AdminStudentSummary extends SafeUser {
  stats: {
    knownTerms: number;
    searchedTerms: number;
    termsMastered: number;
    totalTestsCompleted: number;
    averageTestScore: number;
    savedTermsCount: number;
  };
  recentSearches: Array<{
    id: string;
    rawQuery: string;
    termName: string;
    searchedAt: string;
  }>;
}

export interface SpecialistPerformanceRow {
  userId: string;
  fullName: string;
  email: string;
  college: string;
  courseOfStudy: string;
  approvedAt: string | null;
  totalSubmissions: number;
  approvedCount: number;
  pendingCount: number;
  rejectedCount: number;
}

export interface AdminAnalyticsData {
  mostSearchedTerms: Array<{
    id: string;
    term: string;
    slug: string;
    searches: number;
    views: number;
    saves: number;
  }>;
  mostPopularCategories: Array<{
    id: string;
    name: string;
    termCount: number;
    activity: number;
  }>;
  mostViewedVideos: Array<{
    id: string;
    term: string;
    videoUrl: string;
    videoViews: number;
  }>;
  testAnalyticsByFormat: Array<{
    format: string;
    attempts: number;
    averageScore: number;
  }>;
  specialistPerformance: SpecialistPerformanceRow[];
  totalSearchesInWindow: number;
  totalAttemptsInWindow: number;
  avgTestScoreInWindow: number;
}

// ============================================================================
// 1. STUDENT MANAGEMENT PANEL
// ============================================================================
export const AdminStudentsPanel: React.FC<{
  students: AdminStudentSummary[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}> = ({ students, onRefresh, onToast }) => {
  const { authFetch } = useAuth();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'SUSPENDED'>('ALL');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [resetLinkInfo, setResetLinkInfo] = useState<{ email: string; url: string } | null>(null);

  const filtered = students.filter((s) => {
    if (statusFilter === 'ACTIVE' && !s.isActive) return false;
    if (statusFilter === 'SUSPENDED' && s.isActive) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      s.fullName.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      (s.college || '').toLowerCase().includes(q) ||
      (s.courseOfStudy || '').toLowerCase().includes(q)
    );
  });

  const selectedStudent = students.find((s) => s.id === selectedStudentId) || null;

  const toggleAccess = async (student: AdminStudentSummary) => {
    const res = await authFetch(`/api/admin/students/${encodeURIComponent(student.id)}/access`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !student.isActive }),
    });
    if (res.ok) {
      onToast(
        !student.isActive
          ? `Activated account for ${student.fullName}.`
          : `Suspended account for ${student.fullName}.`
      );
      await onRefresh();
    }
  };

  const generateResetLink = async (student: AdminStudentSummary) => {
    const res = await authFetch(
      `/api/admin/users/${encodeURIComponent(student.id)}/password-reset-link`,
      { method: 'POST' }
    );
    if (res.ok) {
      const json = await res.json();
      setResetLinkInfo({ email: student.email, url: json.resetUrl || json.resetPath || '' });
      onToast(`Generated single-use password reset link for ${student.email}.`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="font-display text-2xl font-bold text-[#0B2F61]">Student Management</h1>
        <p className="mt-1 text-xs sm:text-sm text-slate-600">
          Inspect student profiles, dictionary search activity, test performance, mastery statistics, and manage account access.
        </p>
      </div>

      {resetLinkInfo && (
        <div className="rounded-xl border border-[#00B8DB] bg-[#E6F8FC] p-4 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <strong className="text-[#0B2F61]">
              One-Time Password Reset Link for {resetLinkInfo.email} (valid 30 min)
            </strong>
            <button
              type="button"
              onClick={() => setResetLinkInfo(null)}
              className="font-semibold text-slate-600 hover:text-black cursor-pointer"
            >
              Dismiss
            </button>
          </div>
          <div className="flex items-center gap-2">
            <code className="flex-1 overflow-x-auto rounded bg-white px-3 py-2 font-mono text-[11px] text-black">
              {resetLinkInfo.url}
            </code>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(resetLinkInfo.url);
                onToast('Reset link copied.');
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-[#0B2F61] px-3 py-2 font-semibold text-white cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" /> Copy
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, college, or course..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-black focus:border-[#00B8DB] focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          aria-label="Filter students by status"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-black"
        >
          <option value="ALL">All Students ({students.length})</option>
          <option value="ACTIVE">Active</option>
          <option value="SUSPENDED">Suspended</option>
        </select>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
              <tr>
                <th className="px-4 py-3 font-semibold">Student</th>
                <th className="px-4 py-3 font-semibold">Course / College</th>
                <th className="px-4 py-3 font-semibold text-right">Known</th>
                <th className="px-4 py-3 font-semibold text-right">Searched</th>
                <th className="px-4 py-3 font-semibold text-right">Mastered</th>
                <th className="px-4 py-3 font-semibold text-right">Tests / Avg</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                    No matching students found.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => setSelectedStudentId(selectedStudentId === s.id ? null : s.id)}
                        className="text-left cursor-pointer"
                      >
                        <p className="font-semibold text-[#0B2F61] hover:text-[#00B8DB]">
                          {s.fullName || 'Unnamed Student'}
                          {s.isSpecialist ? ' · Specialist' : ''}
                        </p>
                        <p className="text-[11px] text-slate-500">{s.email}</p>
                      </button>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {s.courseOfStudy || '—'}
                      {s.college ? <span className="block text-[11px] text-slate-500">{s.college}</span> : null}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-black">{s.stats.knownTerms}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-black">{s.stats.searchedTerms}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-bold text-[#00B8DB]">{s.stats.termsMastered}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-black">
                      {s.stats.totalTestsCompleted} ({s.stats.averageTestScore}%)
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      <span className={s.isActive ? 'text-[#00B8DB]' : 'text-red-700'}>
                        {s.isActive ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => generateResetLink(s)}
                          title="Generate Password Reset Link"
                          className="rounded-md border border-slate-200 p-1.5 text-[#0B2F61] hover:border-[#00B8DB] cursor-pointer"
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleAccess(s)}
                          title={s.isActive ? 'Suspend account' : 'Activate account'}
                          className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:border-red-300 hover:text-red-700 cursor-pointer"
                        >
                          {s.isActive ? <UserX className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected Student Activity Drawer Card */}
      {selectedStudent && (
        <div className="rounded-xl border border-[#00B8DB] bg-white p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="font-display text-base font-bold text-[#0B2F61]">
                {selectedStudent.fullName} — Activity & Search Log
              </h2>
              <p className="text-xs text-slate-600">
                {selectedStudent.email} · Joined {new Date(selectedStudent.createdAt).toLocaleDateString()} · {selectedStudent.stats.savedTermsCount} saved terms
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedStudentId(null)}
              className="text-xs font-semibold text-slate-500 hover:text-black cursor-pointer"
            >
              Close
            </button>
          </div>
          {selectedStudent.recentSearches.length === 0 ? (
            <p className="text-xs text-slate-500">No recorded term searches for this student yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100 text-xs">
              {selectedStudent.recentSearches.map((rs) => (
                <li key={rs.id} className="flex items-center justify-between py-2">
                  <span>
                    <strong className="text-[#0B2F61]">{rs.termName}</strong>{' '}
                    <span className="text-slate-500">(query: “{rs.rawQuery}”)</span>
                  </span>
                  <span className="text-slate-500">{new Date(rs.searchedAt).toLocaleString()}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 2. SPECIALIST MANAGEMENT PANEL
// ============================================================================
export const AdminSpecialistsPanel: React.FC<{
  specialists: SpecialistPerformanceRow[];
  applications: SpecialistApplication[];
  contributions: SpecialistContribution[];
  students: AdminStudentSummary[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}> = ({ specialists, applications, contributions, students, onRefresh, onToast }) => {
  const { authFetch } = useAuth();
  const [tab, setTab] = useState<'applications' | 'contributions' | 'specialists'>('applications');
  const [grantUserId, setGrantUserId] = useState('');

  const handleAppDecision = async (id: string, decision: 'APPROVED' | 'REJECTED') => {
    const res = await authFetch(`/api/admin/specialists/applications/${encodeURIComponent(id)}/decision`, {
      method: 'POST',
      body: JSON.stringify({
        decision,
        reviewNote: decision === 'APPROVED' ? 'Welcome to the CoinEdu Specialist team.' : 'Application declined at this time.',
      }),
    });
    if (res.ok) {
      onToast(`Application ${decision.toLowerCase()}.`);
      await onRefresh();
    }
  };

  const handleContribDecision = async (id: string, decision: 'APPROVED' | 'REJECTED') => {
    const res = await authFetch(`/api/admin/specialists/contributions/${encodeURIComponent(id)}/decision`, {
      method: 'POST',
      body: JSON.stringify({
        decision,
        reviewNote: decision === 'APPROVED' ? 'Approved and published to CoinEdu Financial Dictionary.' : 'Requires additional verification.',
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      onToast(json.error || 'Could not update contribution.');
      return;
    }
    onToast(decision === 'APPROVED' ? 'Term approved and published!' : 'Submission rejected.');
    await onRefresh();
  };

  const setSpecialistStatus = async (userId: string, enable: boolean) => {
    const res = await authFetch(`/api/admin/specialists/users/${encodeURIComponent(userId)}/status`, {
      method: 'POST',
      body: JSON.stringify({ isSpecialist: enable }),
    });
    if (res.ok) {
      onToast(enable ? 'Specialist status granted.' : 'Specialist status revoked.');
      setGrantUserId('');
      await onRefresh();
    }
  };

  const nonSpecialists = students.filter((s) => !s.isSpecialist);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B2F61]">Specialist Management</h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600">
            Review Specialist applications, approve or reject submitted financial terms, and manage verified contributor privileges.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'applications', label: `Applications (${applications.filter((a) => a.status === 'PENDING').length} pending)` },
            { id: 'contributions', label: `Submitted Terms (${contributions.filter((c) => c.status === 'PENDING').length} pending)` },
            { id: 'specialists', label: `Active Specialists (${specialists.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                tab === t.id
                  ? 'bg-[#0B2F61] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'applications' && (
        <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
          {applications.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">No specialist applications yet.</div>
          ) : (
            applications.map((app) => (
              <div key={app.id} className="p-5 space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#0B2F61]">
                      {app.fullName} · <span className="text-xs font-medium text-slate-600">{app.email}</span>
                    </h3>
                    <p className="text-xs text-slate-600">
                      {app.courseOfStudy} {app.college ? `· ${app.college}` : ''} · Applied {new Date(app.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {app.status === 'PENDING' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleAppDecision(app.id, 'APPROVED')}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#00B8DB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#009AB8] cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAppDecision(app.id, 'REJECTED')}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 cursor-pointer"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Reject
                        </button>
                      </>
                    ) : (
                      <span className={`text-xs font-bold ${app.status === 'APPROVED' ? 'text-[#00B8DB]' : 'text-red-700'}`}>
                        {app.status}
                      </span>
                    )}
                  </div>
                </div>
                {app.sampleTermTopic && (
                  <p className="text-xs text-slate-700">
                    <strong>Sample Topic:</strong> {app.sampleTermTopic}
                  </p>
                )}
                <p className="text-xs text-slate-700">{app.motivation}</p>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'contributions' && (
        <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
          {contributions.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">No specialist term submissions yet.</div>
          ) : (
            contributions.map((c) => (
              <div key={c.id} className="p-5 space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#0B2F61]">{c.termName}</h3>
                    <p className="text-xs text-slate-500">
                      By {c.specialistName} · {new Date(c.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {c.status === 'PENDING' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleContribDecision(c.id, 'APPROVED')}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#00B8DB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#009AB8] cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Approve & Publish
                        </button>
                        <button
                          type="button"
                          onClick={() => handleContribDecision(c.id, 'REJECTED')}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 cursor-pointer"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Reject
                        </button>
                      </>
                    ) : (
                      <span className={`text-xs font-bold ${c.status === 'APPROVED' ? 'text-[#00B8DB]' : 'text-red-700'}`}>
                        {c.status}
                      </span>
                    )}
                  </div>
                </div>
                <p className="text-xs text-black">
                  <strong>Official Definition:</strong> {c.officialDefinition}
                </p>
                <p className="text-xs text-slate-700">{c.detailedExplanation}</p>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'specialists' && (
        <div className="space-y-5">
          {nonSpecialists.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-xs font-semibold text-[#0B2F61]">Grant Specialist Status Directly:</span>
              <select
                value={grantUserId}
                onChange={(e) => setGrantUserId(e.target.value)}
                aria-label="Select student to grant Specialist status"
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-black"
              >
                <option value="">Select a student...</option>
                {nonSpecialists.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} ({s.email})
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!grantUserId}
                onClick={() => setSpecialistStatus(grantUserId, true)}
                className="rounded-lg bg-[#00B8DB] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#009AB8] disabled:opacity-50 cursor-pointer"
              >
                Grant Specialist
              </button>
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                <tr>
                  <th className="px-4 py-3 font-semibold">Specialist</th>
                  <th className="px-4 py-3 font-semibold text-right">Total</th>
                  <th className="px-4 py-3 font-semibold text-right">Approved</th>
                  <th className="px-4 py-3 font-semibold text-right">Pending</th>
                  <th className="px-4 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {specialists.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                      No active specialists yet.
                    </td>
                  </tr>
                ) : (
                  specialists.map((sp) => (
                    <tr key={sp.userId}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#0B2F61]">{sp.fullName}</p>
                        <p className="text-[11px] text-slate-500">{sp.email}</p>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{sp.totalSubmissions}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#00B8DB] font-bold">{sp.approvedCount}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{sp.pendingCount}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setSpecialistStatus(sp.userId, false)}
                          className="rounded-lg border border-red-200 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          Revoke
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 3. ACHIEVEMENTS MANAGEMENT PANEL
// ============================================================================
const METRIC_LABELS: Array<{ key: AchievementMetricKey; label: string }> = [
  { key: 'KNOWN_TERMS_SEARCHES', label: 'Known Terms (Total Searches)' },
  { key: 'SEARCHED_UNIQUE_TERMS', label: 'Searched Terms (Unique Terms)' },
  { key: 'SAVED_TERMS', label: 'Saved Terms in My Notes' },
  { key: 'PERSONAL_NOTES', label: 'Personal Meanings Written' },
  { key: 'TESTS_COMPLETED', label: 'Tests Completed' },
  { key: 'PERFECT_TEST_SCORE', label: 'Perfect 100% Test Score Count' },
  { key: 'TERMS_MASTERED', label: 'Terms Mastered Count' },
  { key: 'ACTIVE_STUDY_DAYS', label: 'Active Study Days' },
  { key: 'APPROVED_CONTRIBUTIONS', label: 'Approved Specialist Contributions' },
];

export const AdminAchievementsPanel: React.FC<{
  achievements: AchievementDefinition[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}> = ({ achievements, onRefresh, onToast }) => {
  const { authFetch } = useAuth();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [metricKey, setMetricKey] = useState<AchievementMetricKey>('TERMS_MASTERED');
  const [threshold, setThreshold] = useState(5);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/achievements', {
      method: 'POST',
      body: JSON.stringify({ title, description, metricKey, threshold, badgeIcon: 'award' }),
    });
    if (res.ok) {
      setTitle('');
      setDescription('');
      setThreshold(5);
      onToast('Achievement created.');
      await onRefresh();
    }
  };

  const handleToggleActive = async (ach: AchievementDefinition) => {
    const res = await authFetch(`/api/admin/achievements/${encodeURIComponent(ach.id)}`, {
      method: 'PUT',
      body: JSON.stringify({ isActive: !ach.isActive }),
    });
    if (res.ok) {
      onToast(`Achievement "${ach.title}" ${!ach.isActive ? 'enabled' : 'disabled'}.`);
      await onRefresh();
    }
  };

  const handleDelete = async (id: string) => {
    const res = await authFetch(`/api/admin/achievements/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      onToast('Achievement removed.');
      await onRefresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="font-display text-2xl font-bold text-[#0B2F61]">Achievements Management</h1>
        <p className="mt-1 text-xs sm:text-sm text-slate-600">
          Configure student badges and milestones evaluated automatically from verified activity metrics.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form onSubmit={handleCreate} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 lg:col-span-4 h-fit">
          <h2 className="font-display text-base font-bold text-[#0B2F61]">Create Achievement</h2>
          <div>
            <label className="block text-xs font-semibold text-black">Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Valuation Scholar"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-black"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-black">Description *</label>
            <textarea
              rows={2}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-black"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-black">Trigger Metric</label>
            <select
              value={metricKey}
              onChange={(e) => setMetricKey(e.target.value as AchievementMetricKey)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-black"
            >
              {METRIC_LABELS.map((m) => (
                <option key={m.key} value={m.key}>{m.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-black">Threshold Required</label>
            <input
              type="number"
              min={1}
              value={threshold}
              onChange={(e) => setThreshold(Math.max(1, Number(e.target.value) || 1))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-black"
            />
          </div>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#00B8DB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#009AB8] cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Create Achievement
          </button>
        </form>

        <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 lg:col-span-8">
          {achievements.map((ach) => (
            <div key={ach.id} className="flex items-start justify-between gap-4 p-4">
              <div className="flex items-start gap-3">
                <Award className="mt-0.5 h-5 w-5 shrink-0 text-[#00B8DB]" />
                <div>
                  <h3 className="font-display text-sm font-bold text-[#0B2F61]">{ach.title}</h3>
                  <p className="text-xs text-slate-600">{ach.description}</p>
                  <p className="mt-1 text-[11px] font-mono text-slate-500">
                    Rule: {ach.metricKey} &gt;= {ach.threshold} · {ach.isActive ? 'Active' : 'Disabled'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggleActive(ach)}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-[#0B2F61] hover:bg-slate-50 cursor-pointer"
                >
                  {ach.isActive ? 'Disable' : 'Enable'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(ach.id)}
                  className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-red-300 hover:text-red-700 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 4. ANALYTICS & REPORTS PANEL
// ============================================================================
export const AdminAnalyticsPanel: React.FC<{
  analytics: AdminAnalyticsData;
  kpis: {
    dailyActiveStudents: number;
    monthlyActiveStudents: number;
    totalRegisteredStudents: number;
  };
  daysWindow: number;
  onChangeDays: (days: number) => void;
}> = ({ analytics, kpis, daysWindow, onChangeDays }) => {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B2F61]">Analytics & Reports</h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600">
            Real platform engagement across dictionary searches, categories, explanation videos, tests, and specialist contributions.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {[
            { days: 7, label: 'Last 7 Days' },
            { days: 30, label: 'Last 30 Days' },
            { days: 0, label: 'All Time' },
          ].map((opt) => (
            <button
              key={opt.days}
              type="button"
              onClick={() => onChangeDays(opt.days)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                daysWindow === opt.days
                  ? 'bg-[#0B2F61] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Top Active Metrics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">Daily Active Students</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0B2F61]">{kpis.dailyActiveStudents}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">Monthly Active Students</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#00B8DB]">{kpis.monthlyActiveStudents}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">Searches in Period</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-black">{analytics.totalSearchesInWindow}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">Avg Test Score</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#00B8DB]">
            {analytics.avgTestScoreInWindow}%
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-display text-base font-bold text-[#0B2F61] mb-4">
            Most Searched Financial Terms
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.mostSearchedTerms} margin={{ top: 8, right: 12, left: -12, bottom: 24 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="term" tick={{ fontSize: 10, fill: '#0B2F61' }} interval={0} angle={-20} textAnchor="end" />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="searches" name="Searches" fill="#00B8DB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-display text-base font-bold text-[#0B2F61] mb-4">
            Test Participation & Average Score by Format
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.testAnalyticsByFormat} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="format" tick={{ fontSize: 10, fill: '#0B2F61' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Bar dataKey="attempts" name="Attempts" fill="#0B2F61" radius={[4, 4, 0, 0]} />
                <Bar dataKey="averageScore" name="Avg Score %" fill="#00B8DB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Categories & Videos */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-display text-base font-bold text-[#0B2F61]">Most Popular Categories</h2>
          <div className="mt-3 divide-y divide-slate-100 text-xs">
            {analytics.mostPopularCategories.map((cat) => (
              <div key={cat.id} className="flex items-center justify-between py-2.5">
                <span className="font-semibold text-black">{cat.name}</span>
                <span className="font-mono tabular-nums text-slate-600">
                  {cat.termCount} terms · {cat.activity} interactions
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-display text-base font-bold text-[#0B2F61]">Most Viewed Explanation Videos</h2>
          <div className="mt-3 divide-y divide-slate-100 text-xs">
            {analytics.mostViewedVideos.length === 0 ? (
              <p className="py-4 text-slate-500">No video views recorded yet.</p>
            ) : (
              analytics.mostViewedVideos.map((v) => (
                <div key={v.id} className="flex items-center justify-between py-2.5">
                  <span className="font-semibold text-black">{v.term}</span>
                  <span className="font-mono tabular-nums text-[#00B8DB] font-bold">
                    {v.videoViews} views
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 5. ADMIN & PERMISSIONS + CONTACT INBOX + ACTIVITY LOGS PANEL
// ============================================================================
const PERMISSION_FLAGS: Array<{ key: string; label: string }> = [
  { key: 'canManageDictionary', label: 'Dictionary' },
  { key: 'canManageQuizzes', label: 'Tests' },
  { key: 'canManageStudents', label: 'Students' },
  { key: 'canManageSpecialists', label: 'Specialists' },
  { key: 'canManageAchievements', label: 'Achievements' },
  { key: 'canManageSettings', label: 'Settings' },
  { key: 'canManageAdmins', label: 'Admins' },
];

export const AdminPermissionsPanel: React.FC<{
  admins: SafeUser[];
  activityLogs: ActivityLog[];
  contactSubmissions: ContactSubmission[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}> = ({ admins, activityLogs, contactSubmissions, onRefresh, onToast }) => {
  const { user, authFetch } = useAuth();
  const [tab, setTab] = useState<'admins' | 'logs' | 'contacts'>('admins');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await authFetch('/api/admin/administrators', {
      method: 'POST',
      body: JSON.stringify({ fullName, email, password }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Could not add administrator.');
      return;
    }
    setFullName('');
    setEmail('');
    setPassword('');
    onToast('Administrator created.');
    await onRefresh();
  };

  const togglePermission = async (admin: SafeUser, key: string, nextValue: boolean) => {
    const res = await authFetch(`/api/admin/coinedu-permissions/${encodeURIComponent(admin.id)}`, {
      method: 'PUT',
      body: JSON.stringify({ [key]: nextValue }),
    });
    if (res.ok) {
      onToast(`Updated permission for ${admin.fullName}.`);
      await onRefresh();
    }
  };

  const removeAdmin = async (adminId: string) => {
    const res = await authFetch(`/api/admin/administrators/${encodeURIComponent(adminId)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      onToast('Administrator removed.');
      await onRefresh();
    }
  };

  const updateContactStatus = async (id: string, status: 'REVIEWED' | 'RESOLVED') => {
    const res = await authFetch(`/api/admin/contacts/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      onToast(`Inquiry marked as ${status}.`);
      await onRefresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B2F61]">
            Admin, Permissions & Support Inbox
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600">
            Manage authorized administrators, granular RBAC permissions, security audit logs, and Contact Us messages.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('admins')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
              tab === 'admins' ? 'bg-[#0B2F61] text-white' : 'border border-slate-200 bg-white text-slate-700'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" /> Administrators ({admins.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('contacts')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
              tab === 'contacts' ? 'bg-[#0B2F61] text-white' : 'border border-slate-200 bg-white text-slate-700'
            }`}
          >
            <Mail className="h-3.5 w-3.5" /> Contact Inbox ({contactSubmissions.filter((c) => c.status === 'NEW').length} new)
          </button>
          <button
            type="button"
            onClick={() => setTab('logs')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
              tab === 'logs' ? 'bg-[#0B2F61] text-white' : 'border border-slate-200 bg-white text-slate-700'
            }`}
          >
            <Activity className="h-3.5 w-3.5" /> Activity Logs
          </button>
        </div>
      </div>

      {tab === 'admins' && (
        <div className="space-y-6">
          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              <AlertCircle className="h-4 w-4" /> <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleCreateAdmin} className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="font-display text-base font-bold text-[#0B2F61]">Add New Administrator</h2>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-4">
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name"
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs text-black"
              />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@coinedu.in"
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs text-black"
              />
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Temporary password (8+ chars)"
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs text-black"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#00B8DB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#009AB8] cursor-pointer"
              >
                Add Administrator
              </button>
            </div>
          </form>

          <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
            {admins.map((adm) => {
              const isSuper = adm.roleName === 'SUPER_ADMIN';
              return (
                <div key={adm.id} className="p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-display text-sm font-bold text-[#0B2F61]">
                        {adm.fullName}{' '}
                        <span className="font-mono text-[11px] text-[#00B8DB]">({adm.roleName})</span>
                      </p>
                      <p className="text-xs text-slate-500">{adm.email}</p>
                    </div>
                    {!isSuper && adm.id !== user?.id && (
                      <button
                        type="button"
                        onClick={() => removeAdmin(adm.id)}
                        className="rounded-lg border border-red-200 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        Remove Admin
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {PERMISSION_FLAGS.map((flag) => {
                      const val = isSuper
                        ? true
                        : Boolean((adm.permissions as Record<string, unknown> | undefined)?.[flag.key]);
                      return (
                        <label
                          key={flag.key}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs ${
                            val
                              ? 'border-[#00B8DB] bg-[#E6F8FC]/60 text-[#0B2F61] font-semibold'
                              : 'border-slate-200 bg-slate-50 text-slate-600'
                          }`}
                        >
                          <input
                            type="checkbox"
                            disabled={isSuper}
                            checked={val}
                            onChange={(e) => togglePermission(adm, flag.key, e.target.checked)}
                            className="h-3.5 w-3.5 accent-[#00B8DB]"
                          />
                          <span>{flag.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'contacts' && (
        <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
          {contactSubmissions.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">No Contact Us submissions yet.</div>
          ) : (
            contactSubmissions.map((c) => (
              <div key={c.id} className="p-5 space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#0B2F61]">{c.subject}</h3>
                    <p className="text-xs text-slate-500">
                      From {c.name} ({c.email}) · {new Date(c.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#00B8DB]">{c.status}</span>
                    {c.status !== 'RESOLVED' && (
                      <button
                        type="button"
                        onClick={() => updateContactStatus(c.id, 'RESOLVED')}
                        className="rounded-lg bg-[#0B2F61] px-3 py-1 text-xs font-semibold text-white cursor-pointer"
                      >
                        Mark Resolved
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-black">{c.message}</p>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'logs' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                <tr>
                  <th className="px-4 py-3 font-semibold">Timestamp</th>
                  <th className="px-4 py-3 font-semibold">Actor</th>
                  <th className="px-4 py-3 font-semibold">Action</th>
                  <th className="px-4 py-3 font-semibold">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activityLogs.slice(0, 40).map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-2.5 whitespace-nowrap text-slate-500">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 text-black">{log.actorEmail}</td>
                    <td className="px-4 py-2.5 font-mono text-[11px] font-semibold text-[#0B2F61]">
                      {log.action}
                    </td>
                    <td className="px-4 py-2.5 text-slate-700">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 6. PLATFORM SETTINGS PANEL
// ============================================================================
export const AdminSettingsPanel: React.FC<{
  settings: PlatformSettings;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}> = ({ settings, onRefresh, onToast }) => {
  const { authFetch } = useAuth();
  const [siteName, setSiteName] = useState(settings.siteName);
  const [supportEmail, setSupportEmail] = useState(settings.supportEmail);
  const [supportPhone, setSupportPhone] = useState(settings.supportPhone || '');
  const [masteryPercentageThreshold, setMasteryPercentageThreshold] = useState(
    settings.masteryPercentageThreshold
  );
  const [minSearchFrequencyForMastery, setMinSearchFrequencyForMastery] = useState(
    settings.minSearchFrequencyForMastery
  );
  const [defaultTestQuestionCount, setDefaultTestQuestionCount] = useState(
    settings.defaultTestQuestionCount
  );
  const [qnaMinKeywordMatchPercent, setQnaMinKeywordMatchPercent] = useState(
    settings.qnaMinKeywordMatchPercent
  );
  const [allowStudentRegistration, setAllowStudentRegistration] = useState(
    settings.allowStudentRegistration
  );
  const [allowSpecialistApplications, setAllowSpecialistApplications] = useState(
    settings.allowSpecialistApplications
  );
  const [videoAutoEmbed, setVideoAutoEmbed] = useState(settings.videoAutoEmbed);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await authFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          siteName,
          supportEmail,
          supportPhone,
          masteryPercentageThreshold,
          minSearchFrequencyForMastery,
          defaultTestQuestionCount,
          qnaMinKeywordMatchPercent,
          allowStudentRegistration,
          allowSpecialistApplications,
          videoAutoEmbed,
        }),
      });
      if (res.ok) {
        onToast('Platform settings saved. Mastery rules updated platform-wide.');
        await onRefresh();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="font-display text-2xl font-bold text-[#0B2F61]">Platform Settings</h1>
        <p className="mt-1 text-xs sm:text-sm text-slate-600">
          Configure CoinEdu general details, Terms Mastered calculation thresholds, test grading parameters, and account access rules.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* General Settings */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-[#0B2F61]">General Settings</h2>
          <div>
            <label htmlFor="set-sitename" className="block text-xs font-semibold text-black">
              Platform Name
            </label>
            <input
              id="set-sitename"
              type="text"
              value={siteName}
              onChange={(e) => setSiteName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-black"
            />
          </div>
          <div>
            <label htmlFor="set-email" className="block text-xs font-semibold text-black">
              Support Email
            </label>
            <input
              id="set-email"
              type="email"
              value={supportEmail}
              onChange={(e) => setSupportEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-black"
            />
          </div>
          <div>
            <label htmlFor="set-phone" className="block text-xs font-semibold text-black">
              Support Phone (optional)
            </label>
            <input
              id="set-phone"
              type="text"
              value={supportPhone}
              onChange={(e) => setSupportPhone(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-black"
            />
          </div>
        </div>

        {/* Mastery Threshold Configuration */}
        <div className="rounded-xl border border-[#00B8DB] bg-white p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-[#0B2F61]">
            Terms Mastered Calculation Rules
          </h2>
          <p className="text-xs text-slate-600">
            A financial term is marked as Mastered only when a student satisfies BOTH criteria below.
          </p>
          <div>
            <label htmlFor="set-mastery-pct" className="block text-xs font-semibold text-black">
              Minimum Test Percentage Required for Mastery (%)
            </label>
            <input
              id="set-mastery-pct"
              type="number"
              min={10}
              max={100}
              value={masteryPercentageThreshold}
              onChange={(e) => setMasteryPercentageThreshold(Number(e.target.value) || 80)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-black"
            />
          </div>
          <div>
            <label htmlFor="set-mastery-search" className="block text-xs font-semibold text-black">
              Minimum Search Frequency Required per Term
            </label>
            <input
              id="set-mastery-search"
              type="number"
              min={1}
              max={50}
              value={minSearchFrequencyForMastery}
              onChange={(e) => setMinSearchFrequencyForMastery(Number(e.target.value) || 2)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-black"
            />
          </div>
        </div>

        {/* Test & Video Settings */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-[#0B2F61]">Test & Video Settings</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-qcount" className="block text-xs font-semibold text-black">
                Default Questions per Test
              </label>
              <input
                id="set-qcount"
                type="number"
                min={1}
                max={50}
                value={defaultTestQuestionCount}
                onChange={(e) => setDefaultTestQuestionCount(Number(e.target.value) || 5)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-black"
              />
            </div>
            <div>
              <label htmlFor="set-qna-pct" className="block text-xs font-semibold text-black">
                QnA Key-Concept Pass %
              </label>
              <input
                id="set-qna-pct"
                type="number"
                min={20}
                max={100}
                value={qnaMinKeywordMatchPercent}
                onChange={(e) => setQnaMinKeywordMatchPercent(Number(e.target.value) || 50)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-black"
              />
            </div>
          </div>
          <label className="flex items-center gap-2.5 text-xs font-medium text-black cursor-pointer">
            <input
              type="checkbox"
              checked={videoAutoEmbed}
              onChange={(e) => setVideoAutoEmbed(e.target.checked)}
              className="h-4 w-4 accent-[#00B8DB]"
            />
            <span>Auto-embed YouTube & Vimeo explanation videos on dictionary term pages</span>
          </label>
        </div>

        {/* Account & Programme Access */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-[#0B2F61]">Account & Programme Access</h2>
          <label className="flex items-center gap-2.5 text-xs font-medium text-black cursor-pointer">
            <input
              type="checkbox"
              checked={allowStudentRegistration}
              onChange={(e) => setAllowStudentRegistration(e.target.checked)}
              className="h-4 w-4 accent-[#00B8DB]"
            />
            <span>Allow new student account registrations</span>
          </label>
          <label className="flex items-center gap-2.5 text-xs font-medium text-black cursor-pointer">
            <input
              type="checkbox"
              checked={allowSpecialistApplications}
              onChange={(e) => setAllowSpecialistApplications(e.target.checked)}
              className="h-4 w-4 accent-[#00B8DB]"
            />
            <span>Accept public CoinEdu Specialist applications</span>
          </label>
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 rounded-lg bg-[#00B8DB] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#009AB8] disabled:opacity-60 cursor-pointer"
      >
        <Save className="h-4 w-4" />
        <span>{saving ? 'Saving Settings...' : 'Save Platform Settings'}</span>
      </button>
    </form>
  );
};
