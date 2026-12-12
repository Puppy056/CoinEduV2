import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  LayoutDashboard,
  NotebookPen,
  ClipboardCheck,
  Award,
  BarChart3,
  User,
  Sparkles,
  BookOpen,
  LogOut,
  Menu,
  X,
  Search,
  Bookmark,
  BookmarkCheck,
  Clock,
  TrendingUp,
  Trash2,
  Save,
  CheckCircle2,
  Lock,
  AlertCircle,
  ExternalLink,
  KeyRound,
  FolderOpen,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from '../components/BrandLogo';
import { TermSearchBar } from '../components/TermSearchBar';
import { StudentTestsWorkspace } from '../components/student/StudentTestsWorkspace';
import { SpecialistWorkspace } from '../components/student/SpecialistWorkspace';
import type { HydratedTerm } from './DictionaryPages';
import type {
  SafeUser,
  Subject,
  TermCategory,
  TestAttemptRecord,
  SpecialistApplication,
  AchievementDefinition,
} from '../types/models';
import type { StudentStatisticsSummary } from '../utils/coineduLogic';

type StudentSection =
  | 'dashboard'
  | 'notes'
  | 'tests'
  | 'achievements'
  | 'statistics'
  | 'profile'
  | 'specialist';

interface SavedTermEntry {
  id: string;
  userId: string;
  termId: string;
  personalMeaning: string;
  folderTag: string;
  savedAt: string;
  updatedAt: string;
  term: HydratedTerm;
}

interface RecentlyViewedEntry {
  id: string;
  userId: string;
  termId: string;
  viewedAt: string;
  viewCount: number;
  term: HydratedTerm;
}

interface EvaluatedAchievementItem {
  achievement: AchievementDefinition;
  currentValue: number;
  targetValue: number;
  progressPercent: number;
  isEarned: boolean;
  earnedAt: string | null;
}

interface StudentDashboardResponse {
  user: SafeUser;
  statistics: StudentStatisticsSummary;
  savedTerms: SavedTermEntry[];
  recentlyViewed: RecentlyViewedEntry[];
  popularTerms: HydratedTerm[];
  recentAttempts: TestAttemptRecord[];
  achievements: EvaluatedAchievementItem[];
  specialistApplication: SpecialistApplication | null;
  subjects: Subject[];
  categories: TermCategory[];
}

const COURSE_OPTIONS = [
  'B.Com',
  'B.Com ACCA',
  'BBA',
  'MBA Finance',
  'CA (Chartered Accountancy)',
  'CMA (Cost & Management Accountancy)',
  'B.A. / M.A. Economics',
  'Banking and Finance',
  'Other Finance Programme',
];

export const CoinEduStudentPortal: React.FC = () => {
  const { user, sessionLoading, authFetch, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = (searchParams.get('tab') as StudentSection) || 'dashboard';
  const initialTermId = searchParams.get('termId') || '';

  const [activeTab, setActiveTab] = useState<StudentSection>(
    ['dashboard', 'notes', 'tests', 'achievements', 'statistics', 'profile', 'specialist'].includes(initialTab)
      ? initialTab
      : 'dashboard'
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [dashboard, setDashboard] = useState<StudentDashboardResponse | null>(null);
  const [allTermsList, setAllTermsList] = useState<Array<{ id: string; slug: string; term: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  // My Notes state
  const [notesSubTab, setNotesSubTab] = useState<'saved' | 'recent' | 'popular'>('saved');
  const [savedSearch, setSavedSearch] = useState('');
  const [selectedFolder, setSelectedFolder] = useState('ALL');
  const [editingTermId, setEditingTermId] = useState<string | null>(null);
  const [draftMeaning, setDraftMeaning] = useState('');
  const [draftFolder, setDraftFolder] = useState('General');
  const [savingNoteId, setSavingNoteId] = useState<string | null>(null);

  // Profile form state
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');
  const [college, setCollege] = useState('');
  const [courseOfStudy, setCourseOfStudy] = useState('');
  const [yearOfStudy, setYearOfStudy] = useState('');
  const [profilePictureUrl, setProfilePictureUrl] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    const paramTab = searchParams.get('tab') as StudentSection | null;
    if (
      paramTab &&
      ['dashboard', 'notes', 'tests', 'achievements', 'statistics', 'profile', 'specialist'].includes(paramTab)
    ) {
      setActiveTab(paramTab);
    }
  }, [searchParams]);

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [dashRes, termsRes] = await Promise.all([
        authFetch('/api/student/dictionary-dashboard'),
        fetch('/api/dictionary/search?limit=200'),
      ]);
      if (dashRes.ok) {
        const json = (await dashRes.json()) as StudentDashboardResponse;
        setDashboard(json);
        setFullName(json.user.fullName || '');
        setUsername(json.user.username || '');
        setPhone(json.user.phone || '');
        setBio(json.user.bio || '');
        setCollege(json.user.college || '');
        setCourseOfStudy(json.user.courseOfStudy || '');
        setYearOfStudy(json.user.yearOfStudy || '');
        setProfilePictureUrl(json.user.profilePictureUrl || '');
      }
      if (termsRes.ok) {
        const tJson = await termsRes.json();
        setAllTermsList(
          (Array.isArray(tJson.terms) ? tJson.terms : []).map((t: HydratedTerm) => ({
            id: t.id,
            slug: t.slug,
            term: t.term,
          }))
        );
      }
    } finally {
      setLoading(false);
    }
  }, [user, authFetch]);

  useEffect(() => {
    if (!sessionLoading && !user) {
      navigate('/login?redirect=/student', { replace: true });
      return;
    }
    if (user) {
      loadDashboard();
    }
  }, [sessionLoading, user, navigate, loadDashboard]);

  const switchTab = (next: StudentSection) => {
    setActiveTab(next);
    setMobileMenuOpen(false);
    setSearchParams(next === 'dashboard' ? {} : { tab: next });
  };

  const savedTermIds = useMemo(
    () => new Set((dashboard?.savedTerms || []).map((s) => s.termId)),
    [dashboard]
  );

  const folders = useMemo(() => {
    const set = new Set<string>();
    for (const s of dashboard?.savedTerms || []) {
      set.add(s.folderTag || 'General');
    }
    return ['ALL', ...Array.from(set).sort()];
  }, [dashboard]);

  const filteredSavedTerms = useMemo(() => {
    const q = savedSearch.trim().toLowerCase();
    return (dashboard?.savedTerms || []).filter((item) => {
      if (selectedFolder !== 'ALL' && (item.folderTag || 'General') !== selectedFolder) {
        return false;
      }
      if (!q) return true;
      return (
        item.term.term.toLowerCase().includes(q) ||
        item.term.officialDefinition.toLowerCase().includes(q) ||
        (item.personalMeaning || '').toLowerCase().includes(q)
      );
    });
  }, [dashboard, savedSearch, selectedFolder]);

  const handleSaveQuickTerm = async (termId: string) => {
    const res = await authFetch('/api/student/notes/save', {
      method: 'POST',
      body: JSON.stringify({ termId, folderTag: 'General' }),
    });
    if (res.ok) {
      showToast('Term saved to your notebook.');
      await loadDashboard();
    }
  };

  const handleRemoveSavedTerm = async (termId: string) => {
    const res = await authFetch(`/api/student/notes/${encodeURIComponent(termId)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      showToast('Removed term from My Notes.');
      if (editingTermId === termId) setEditingTermId(null);
      await loadDashboard();
    }
  };

  const handleUpdatePersonalMeaning = async (termId: string) => {
    setSavingNoteId(termId);
    try {
      const res = await authFetch(`/api/student/notes/${encodeURIComponent(termId)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          personalMeaning: draftMeaning,
          folderTag: draftFolder.trim() || 'General',
        }),
      });
      if (res.ok) {
        setEditingTermId(null);
        showToast('Personal meaning updated privately.');
        await loadDashboard();
      }
    } finally {
      setSavingNoteId(null);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileError(null);
    try {
      const res = await authFetch('/api/student/academic-profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName,
          username,
          phone,
          bio,
          college,
          courseOfStudy,
          yearOfStudy,
          profilePictureUrl,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setProfileError(json.error || 'Could not update profile.');
        return;
      }
      if (json.user) updateUser(json.user);
      showToast('Profile and academic details saved.');
      await loadDashboard();
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    if (newPassword !== confirmPassword) {
      setPwError('New password and confirmation do not match.');
      return;
    }
    setPwSaving(true);
    try {
      const res = await authFetch('/api/student/change-password', {
        method: 'PUT',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const json = await res.json();
      if (!res.ok) {
        setPwError(json.error || 'Could not change password.');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Password updated successfully.');
    } finally {
      setPwSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  if (sessionLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        Loading Student Portal...
      </div>
    );
  }

  const stats = dashboard?.statistics;
  const earnedAchievements = (dashboard?.achievements || []).filter((a) => a.isEarned);
  const lockedAchievements = (dashboard?.achievements || []).filter((a) => !a.isEarned);

  const navItems: Array<{ id: StudentSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'notes', label: 'My Notes', icon: NotebookPen },
    { id: 'tests', label: 'My Tests', icon: ClipboardCheck },
    { id: 'achievements', label: 'My Achievements', icon: Award },
    { id: 'statistics', label: 'My Statistics', icon: BarChart3 },
    { id: 'profile', label: 'My Profile', icon: User },
    { id: 'specialist', label: user.isSpecialist ? 'Specialist Workspace' : 'Specialist Programme', icon: Sparkles },
  ];

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-[#0B2F61] text-white">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
        <Link to="/" className="inline-flex items-center gap-2.5">
          <BrandLogo size="sm" />
          <span className="font-display text-lg font-extrabold tracking-tight text-white">
            CoinEdu
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close portal menu"
          className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Student Identity */}
      <div className="border-b border-white/10 px-5 py-4">
        <div className="flex items-center gap-3">
          {user.profilePictureUrl ? (
            <img
              src={user.profilePictureUrl}
              alt={user.fullName}
              className="h-10 w-10 rounded-full object-cover border border-[#00B8DB]"
            />
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#00B8DB] font-display text-sm font-bold text-white">
              {(user.fullName || user.email).slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-white">{user.fullName || 'CoinEdu Student'}</p>
            <p className="truncate text-xs text-slate-300">
              {user.courseOfStudy || 'Student Portal'}
              {user.isSpecialist ? ' · Specialist' : ''}
            </p>
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Student Portal Navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => switchTab(item.id)}
              className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[#00B8DB] text-white font-semibold'
                  : 'text-slate-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}

        <div className="pt-4 mt-4 border-t border-white/10 space-y-1">
          <Link
            to="/dictionary"
            className="flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white"
          >
            <BookOpen className="h-4 w-4 shrink-0 text-[#00B8DB]" />
            <span>Public Dictionary</span>
          </Link>
          {(user.roleName === 'ADMIN' || user.roleName === 'SUPER_ADMIN') && (
            <Link
              to="/admin"
              className="flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white"
            >
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#00B8DB]" />
              <span>Admin Portal</span>
            </Link>
          )}
        </div>
      </nav>

      {/* Sign Out */}
      <div className="border-t border-white/10 p-3">
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-black">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Slide-Out Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-72 max-w-[85vw] shrink-0 shadow-xl">{renderSidebarContent()}</div>
          <button
            type="button"
            aria-label="Close menu backdrop"
            onClick={() => setMobileMenuOpen(false)}
            className="flex-1 bg-black/50"
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-white/10 bg-[#0B2F61] px-4 text-white lg:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open Student Portal menu"
            className="inline-flex items-center gap-2 rounded-lg p-1.5 text-white hover:bg-white/10"
          >
            <Menu className="h-5 w-5" />
            <span className="font-display text-sm font-bold">Student Portal</span>
          </button>
          <Link to="/dictionary" className="text-xs font-semibold text-[#00B8DB]">
            Dictionary
          </Link>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {toast && (
            <div
              role="status"
              className="mb-5 flex items-center gap-2 rounded-xl border border-[#00B8DB] bg-[#E6F8FC] px-4 py-3 text-xs sm:text-sm font-semibold text-[#0B2F61]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#00B8DB]" />
              <span>{toast}</span>
            </div>
          )}

          {/* ============================================================== */}
          {/* 1. DASHBOARD */}
          {/* ============================================================== */}
          {activeTab === 'dashboard' && (
            <div className="space-y-7">
              {/* Prominent Dictionary Search Header */}
              <section className="rounded-2xl bg-[#0B2F61] p-6 sm:p-8 text-white">
                <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
                  Welcome back, {user.fullName || 'Student'}
                </h1>
                <div className="mt-5 max-w-3xl">
                  <TermSearchBar
                    size="lg"
                    variant="onDark"
                    onTermTracked={loadDashboard}
                    placeholder="Search any financial term (e.g., Working Capital, EBITDA, WACC, GDP, Repo Rate)..."
                  />
                </div>
              </section>

              {/* Core 3 Real Statistics */}
              <section aria-label="Student Statistics Summary">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Known Terms
                    </p>
                    <p
                      data-testid="stat-known-terms"
                      className="mt-2 font-mono text-3xl font-extrabold tabular-nums text-[#0B2F61]"
                    >
                      {stats?.knownTerms ?? 0}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      Total financial term searches recorded (including repeat searches)
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#00B8DB]">
                      Terms Mastered
                    </p>
                    <p
                      data-testid="stat-terms-mastered"
                      className="mt-2 font-mono text-3xl font-extrabold tabular-nums text-[#00B8DB]"
                    >
                      {stats?.termsMastered ?? 0}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      Unique terms with ≥{stats?.minSearchFrequencyForMastery ?? 2} searches & ≥{stats?.masteryPercentageThreshold ?? 80}% test score
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Searched Terms
                    </p>
                    <p
                      data-testid="stat-searched-terms"
                      className="mt-2 font-mono text-3xl font-extrabold tabular-nums text-black"
                    >
                      {stats?.searchedTerms ?? 0}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      Unique financial terms discovered across the dictionary
                    </p>
                  </div>
                </div>
              </section>

              {/* Focused Quick Sections Grid */}
              <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <button
                  type="button"
                  onClick={() => switchTab('notes')}
                  className="rounded-xl border border-slate-200 bg-white p-5 text-left transition-all hover:border-[#00B8DB] hover:shadow-sm cursor-pointer"
                >
                  <NotebookPen className="h-5 w-5 text-[#00B8DB]" />
                  <h2 className="mt-3 font-display text-base font-bold text-[#0B2F61]">My Notes</h2>
                  <p className="mt-1 text-xs text-slate-600">
                    {dashboard?.savedTerms.length ?? 0} saved{' '}
                    {(dashboard?.savedTerms.length ?? 0) === 1 ? 'term' : 'terms'} with private personal meanings
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => switchTab('tests')}
                  className="rounded-xl border border-slate-200 bg-white p-5 text-left transition-all hover:border-[#00B8DB] hover:shadow-sm cursor-pointer"
                >
                  <ClipboardCheck className="h-5 w-5 text-[#00B8DB]" />
                  <h2 className="mt-3 font-display text-base font-bold text-[#0B2F61]">My Tests</h2>
                  <p className="mt-1 text-xs text-slate-600">
                    {stats?.totalTestsCompleted ?? 0} attempts · Avg {stats?.averageTestScore ?? 0}%
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => switchTab('achievements')}
                  className="rounded-xl border border-slate-200 bg-white p-5 text-left transition-all hover:border-[#00B8DB] hover:shadow-sm cursor-pointer"
                >
                  <Award className="h-5 w-5 text-[#00B8DB]" />
                  <h2 className="mt-3 font-display text-base font-bold text-[#0B2F61]">My Achievements</h2>
                  <p className="mt-1 text-xs text-slate-600">
                    {earnedAchievements.length} earned · {lockedAchievements.length} locked
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => switchTab('statistics')}
                  className="rounded-xl border border-slate-200 bg-white p-5 text-left transition-all hover:border-[#00B8DB] hover:shadow-sm cursor-pointer"
                >
                  <BarChart3 className="h-5 w-5 text-[#00B8DB]" />
                  <h2 className="mt-3 font-display text-base font-bold text-[#0B2F61]">My Statistics</h2>
                  <p className="mt-1 text-xs text-slate-600">
                    Inspect mastery progress for every term you have studied
                  </p>
                </button>
              </section>

              {/* Recently Viewed & Saved Terms Preview */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h2 className="font-display text-base font-bold text-[#0B2F61]">
                      Recently Viewed Terms
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setNotesSubTab('recent');
                        switchTab('notes');
                      }}
                      className="text-xs font-semibold text-[#00B8DB] hover:text-[#0B2F61] cursor-pointer"
                    >
                      View all
                    </button>
                  </div>
                  {(dashboard?.recentlyViewed || []).length === 0 ? (
                    <p className="py-6 text-xs text-slate-500">
                      Open any financial term from the search bar above to see your viewing history here.
                    </p>
                  ) : (
                    <ul className="mt-3 divide-y divide-slate-100">
                      {(dashboard?.recentlyViewed || []).slice(0, 5).map((rv) => (
                        <li key={rv.id} className="flex items-center justify-between gap-3 py-2.5">
                          <Link
                            to={`/dictionary/${rv.term.slug}`}
                            className="font-display text-sm font-semibold text-[#0B2F61] hover:text-[#00B8DB]"
                          >
                            {rv.term.term}
                          </Link>
                          <span className="text-[11px] text-slate-500">
                            {new Date(rv.viewedAt).toLocaleString()}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h2 className="font-display text-base font-bold text-[#0B2F61]">
                      Recent Notebook Entries
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setNotesSubTab('saved');
                        switchTab('notes');
                      }}
                      className="text-xs font-semibold text-[#00B8DB] hover:text-[#0B2F61] cursor-pointer"
                    >
                      Open My Notes
                    </button>
                  </div>
                  {(dashboard?.savedTerms || []).length === 0 ? (
                    <p className="py-6 text-xs text-slate-500">
                      Save financial terms to start building your private notebook with your own personal meanings.
                    </p>
                  ) : (
                    <ul className="mt-3 divide-y divide-slate-100">
                      {(dashboard?.savedTerms || []).slice(0, 4).map((st) => (
                        <li key={st.id} className="py-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <Link
                              to={`/dictionary/${st.term.slug}`}
                              className="font-display text-sm font-semibold text-[#0B2F61] hover:text-[#00B8DB]"
                            >
                              {st.term.term}
                            </Link>
                            <span className="text-[11px] font-medium text-slate-500">{st.folderTag}</span>
                          </div>
                          <p className="mt-0.5 line-clamp-1 text-xs text-slate-600">
                            {st.personalMeaning || st.term.officialDefinition}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 2. MY NOTES (Saved Terms + Personal Meaning, Recently Viewed, Popular) */}
          {/* ============================================================== */}
          {activeTab === 'notes' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#0B2F61]">My Notes</h1>
                  <p className="mt-1 text-xs sm:text-sm text-slate-600">
                    Your private financial notebook. Official definitions remain untouched while your personal meanings are stored privately.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { id: 'saved', label: `Saved Terms (${dashboard?.savedTerms.length ?? 0})`, icon: BookmarkCheck },
                    { id: 'recent', label: `Recently Viewed (${dashboard?.recentlyViewed.length ?? 0})`, icon: Clock },
                    { id: 'popular', label: 'Popular Terms', icon: TrendingUp },
                  ].map((t) => {
                    const Icon = t.icon;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setNotesSubTab(t.id as typeof notesSubTab)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                          notesSubTab === t.id
                            ? 'bg-[#0B2F61] text-white'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* SUBTAB 1: SAVED TERMS */}
              {notesSubTab === 'saved' && (
                <div className="space-y-5">
                  <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="relative flex-1 max-w-md">
                      <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <input
                        type="search"
                        value={savedSearch}
                        onChange={(e) => setSavedSearch(e.target.value)}
                        placeholder="Search saved terms or your personal meanings..."
                        aria-label="Search saved terms"
                        className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs text-black focus:border-[#00B8DB] focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <FolderOpen className="h-4 w-4 text-slate-500" />
                      <select
                        aria-label="Filter saved terms by folder"
                        value={selectedFolder}
                        onChange={(e) => setSelectedFolder(e.target.value)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-black focus:border-[#00B8DB] focus:outline-none"
                      >
                        {folders.map((f) => (
                          <option key={f} value={f}>
                            {f === 'ALL' ? 'All Notebook Folders' : f}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {filteredSavedTerms.length === 0 ? (
                    <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
                      <NotebookPen className="mx-auto h-8 w-8 text-[#0B2F61]" />
                      <h2 className="mt-3 font-display text-lg font-bold text-[#0B2F61]">
                        {dashboard?.savedTerms.length === 0
                          ? 'Your notebook is empty'
                          : 'No saved terms match your search'}
                      </h2>
                      <p className="mt-1 text-xs text-slate-600">
                        Open any financial term in the Dictionary or switch to Popular Terms to save your first term.
                      </p>
                      <button
                        type="button"
                        onClick={() => setNotesSubTab('popular')}
                        className="mt-4 rounded-lg bg-[#00B8DB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#009AB8] cursor-pointer"
                      >
                        Browse Popular Terms
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {filteredSavedTerms.map((entry) => {
                        const isEditing = editingTermId === entry.termId;
                        return (
                          <article
                            key={entry.id}
                            className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <p className="text-xs font-semibold text-[#00B8DB]">
                                  {entry.term.categoryName} · Folder: {entry.folderTag || 'General'}
                                </p>
                                <h2 className="mt-1 font-display text-xl font-bold text-[#0B2F61]">
                                  <Link
                                    to={`/dictionary/${entry.term.slug}`}
                                    className="hover:text-[#00B8DB]"
                                  >
                                    {entry.term.term}
                                  </Link>
                                </h2>
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <Link
                                  to={`/dictionary/${entry.term.slug}`}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#0B2F61] hover:bg-slate-50"
                                >
                                  <span>Open Term</span>
                                  <ExternalLink className="h-3 w-3" />
                                </Link>
                                {!isEditing && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingTermId(entry.termId);
                                      setDraftMeaning(entry.personalMeaning || '');
                                      setDraftFolder(entry.folderTag || 'General');
                                    }}
                                    className="rounded-lg bg-[#00B8DB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#009AB8] cursor-pointer"
                                  >
                                    {entry.personalMeaning ? 'Edit Personal Meaning' : 'Add Personal Meaning'}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleRemoveSavedTerm(entry.termId)}
                                  aria-label={`Remove ${entry.term.term} from saved terms`}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:border-red-300 hover:text-red-700 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  <span>Remove</span>
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                              {/* Official Definition — Read Only */}
                              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                  Official Definition (Read-Only)
                                </p>
                                <p className="mt-1.5 text-sm leading-relaxed text-black">
                                  {entry.term.officialDefinition}
                                </p>
                              </div>

                              {/* Private Personal Meaning */}
                              <div className="rounded-lg border border-[#00B8DB]/50 bg-[#E6F8FC]/30 p-4">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-[#0B2F61]">
                                  My Personal Meaning (Private)
                                </p>
                                {isEditing ? (
                                  <div className="mt-2 space-y-3">
                                    <textarea
                                      rows={3}
                                      value={draftMeaning}
                                      onChange={(e) => setDraftMeaning(e.target.value)}
                                      placeholder="Write your own plain-language explanation..."
                                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
                                    />
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <input
                                        type="text"
                                        value={draftFolder}
                                        onChange={(e) => setDraftFolder(e.target.value)}
                                        placeholder="Folder tag (e.g. Exam Prep)"
                                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-black focus:border-[#00B8DB] focus:outline-none"
                                      />
                                      <div className="flex items-center gap-2">
                                        <button
                                          type="button"
                                          onClick={() => setEditingTermId(null)}
                                          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer"
                                        >
                                          Cancel
                                        </button>
                                        <button
                                          type="button"
                                          disabled={savingNoteId === entry.termId}
                                          onClick={() => handleUpdatePersonalMeaning(entry.termId)}
                                          className="inline-flex items-center gap-1 rounded-lg bg-[#0B2F61] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#082247] cursor-pointer"
                                        >
                                          <Save className="h-3.5 w-3.5" />
                                          <span>Save Note</span>
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                ) : entry.personalMeaning ? (
                                  <p className="mt-1.5 text-sm leading-relaxed text-black">
                                    {entry.personalMeaning}
                                  </p>
                                ) : (
                                  <p className="mt-1.5 text-xs italic text-slate-500">
                                    No personal meaning written yet. Click “Add Personal Meaning” to store your own explanation privately.
                                  </p>
                                )}
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* SUBTAB 2: RECENTLY VIEWED TERMS */}
              {notesSubTab === 'recent' && (
                <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  {(dashboard?.recentlyViewed || []).length === 0 ? (
                    <div className="p-10 text-center text-xs text-slate-600">
                      No recently viewed financial terms yet.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {(dashboard?.recentlyViewed || []).map((rv) => {
                        const alreadySaved = savedTermIds.has(rv.termId);
                        return (
                          <div
                            key={rv.id}
                            className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="min-w-0">
                              <Link
                                to={`/dictionary/${rv.term.slug}`}
                                className="font-display text-base font-bold text-[#0B2F61] hover:text-[#00B8DB]"
                              >
                                {rv.term.term}
                              </Link>
                              <p className="mt-0.5 line-clamp-1 text-xs text-slate-600">
                                {rv.term.officialDefinition}
                              </p>
                              <p className="mt-1 text-[11px] text-slate-500">
                                Last visited: {new Date(rv.viewedAt).toLocaleString()} · {rv.viewCount} visit{rv.viewCount === 1 ? '' : 's'}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <Link
                                to={`/dictionary/${rv.term.slug}`}
                                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#0B2F61] hover:bg-slate-50"
                              >
                                Open
                              </Link>
                              {!alreadySaved ? (
                                <button
                                  type="button"
                                  onClick={() => handleSaveQuickTerm(rv.termId)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#00B8DB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#009AB8] cursor-pointer"
                                >
                                  <Bookmark className="h-3.5 w-3.5" />
                                  <span>Save</span>
                                </button>
                              ) : (
                                <span className="text-xs font-semibold text-[#00B8DB]">Saved</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* SUBTAB 3: POPULAR TERMS */}
              {notesSubTab === 'popular' && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {(dashboard?.popularTerms || []).map((term) => {
                    const alreadySaved = savedTermIds.has(term.id);
                    return (
                      <div
                        key={term.id}
                        className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
                      >
                        <div>
                          <p className="text-xs font-semibold text-[#00B8DB]">
                            {term.categoryName} · {term.searchCount} searches
                          </p>
                          <Link
                            to={`/dictionary/${term.slug}`}
                            className="mt-1 block font-display text-lg font-bold text-[#0B2F61] hover:text-[#00B8DB]"
                          >
                            {term.term}
                          </Link>
                          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-700">
                            {term.officialDefinition}
                          </p>
                        </div>
                        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                          <Link
                            to={`/dictionary/${term.slug}`}
                            className="text-xs font-semibold text-[#0B2F61] hover:text-[#00B8DB]"
                          >
                            Read explanation
                          </Link>
                          {alreadySaved ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#00B8DB]">
                              <BookmarkCheck className="h-3.5 w-3.5" /> Saved
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleSaveQuickTerm(term.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#00B8DB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#009AB8] cursor-pointer"
                            >
                              <Bookmark className="h-3.5 w-3.5" />
                              <span>Save Term</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* 3. MY TESTS */}
          {/* ============================================================== */}
          {activeTab === 'tests' && (
            <StudentTestsWorkspace
              subjects={dashboard?.subjects || []}
              categories={dashboard?.categories || []}
              availableTerms={allTermsList}
              initialTermId={initialTermId}
              onTestCompleted={loadDashboard}
            />
          )}

          {/* ============================================================== */}
          {/* 4. MY ACHIEVEMENTS */}
          {/* ============================================================== */}
          {activeTab === 'achievements' && (
            <div className="space-y-6">
              <div className="border-b border-slate-200 pb-4">
                <h1 className="font-display text-2xl font-bold text-[#0B2F61]">My Achievements</h1>
                <p className="mt-1 text-xs sm:text-sm text-slate-600">
                  Every badge and milestone is earned automatically from your verified searches, saved notes, tests, and mastered terms.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-semibold text-slate-500">Earned Achievements</p>
                  <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-[#00B8DB]">
                    {earnedAchievements.length}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-semibold text-slate-500">Locked Milestones</p>
                  <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-[#0B2F61]">
                    {lockedAchievements.length}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-semibold text-slate-500">Completion Rate</p>
                  <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-black">
                    {(dashboard?.achievements.length || 0) > 0
                      ? Math.round((earnedAchievements.length / (dashboard?.achievements.length || 1)) * 100)
                      : 0}
                    %
                  </p>
                </div>
              </div>

              {/* Earned */}
              <section>
                <h2 className="font-display text-lg font-bold text-[#0B2F61]">
                  Earned Achievements ({earnedAchievements.length})
                </h2>
                {earnedAchievements.length === 0 ? (
                  <p className="mt-2 rounded-xl border border-slate-200 bg-white p-6 text-xs text-slate-600">
                    Search your first financial term, save a term to My Notes, or complete a test to unlock your first achievement.
                  </p>
                ) : (
                  <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {earnedAchievements.map((item) => (
                      <div
                        key={item.achievement.id}
                        className="rounded-xl border border-[#00B8DB] bg-white p-5 space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <Award className="h-5 w-5 text-[#00B8DB]" />
                          <span className="text-[11px] font-bold text-[#00B8DB]">EARNED</span>
                        </div>
                        <h3 className="font-display text-base font-bold text-[#0B2F61]">
                          {item.achievement.title}
                        </h3>
                        <p className="text-xs text-slate-600">{item.achievement.description}</p>
                        <p className="text-[11px] font-mono text-slate-500">
                          {item.earnedAt
                            ? `Unlocked ${new Date(item.earnedAt).toLocaleDateString()}`
                            : 'Verified'}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Locked */}
              <section>
                <h2 className="font-display text-lg font-bold text-[#0B2F61]">
                  Locked Achievements ({lockedAchievements.length})
                </h2>
                <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {lockedAchievements.map((item) => (
                    <div
                      key={item.achievement.id}
                      className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <Lock className="h-4 w-4 text-slate-400" />
                        <span className="font-mono text-xs font-semibold tabular-nums text-slate-600">
                          {item.currentValue} / {item.targetValue}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-display text-base font-bold text-slate-800">
                          {item.achievement.title}
                        </h3>
                        <p className="mt-1 text-xs text-slate-600">{item.achievement.description}</p>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-[#00B8DB]"
                          style={{ width: `${item.progressPercent}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* ============================================================== */}
          {/* 5. MY STATISTICS */}
          {/* ============================================================== */}
          {activeTab === 'statistics' && stats && (
            <div className="space-y-6">
              <div className="border-b border-slate-200 pb-4">
                <h1 className="font-display text-2xl font-bold text-[#0B2F61]">My Statistics</h1>
                <p className="mt-1 text-xs sm:text-sm text-slate-600">
                  Transparent learning metrics computed strictly from your recorded dictionary searches and test attempts.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-6">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    1. Known Terms
                  </p>
                  <p className="mt-2 font-mono text-4xl font-extrabold tabular-nums text-[#0B2F61]">
                    {stats.knownTerms}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    Total number of times you have searched for financial terms. Repeated searches increment this metric.
                  </p>
                </div>

                <div className="rounded-xl border border-[#00B8DB] bg-white p-6">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#00B8DB]">
                    2. Terms Mastered
                  </p>
                  <p className="mt-2 font-mono text-4xl font-extrabold tabular-nums text-[#00B8DB]">
                    {stats.termsMastered}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    Unique financial terms searched at least <strong>{stats.minSearchFrequencyForMastery}</strong> time{stats.minSearchFrequencyForMastery === 1 ? '' : 's'} AND achieving at least <strong>{stats.masteryPercentageThreshold}%</strong> accuracy in tests linked to that term.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-6">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    3. Searched Terms
                  </p>
                  <p className="mt-2 font-mono text-4xl font-extrabold tabular-nums text-black">
                    {stats.searchedTerms}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    Total number of unique canonical financial terms you have searched (repeat searches of the same term or its aliases are counted once).
                  </p>
                </div>
              </div>

              {/* Per-Term Mastery Breakdown */}
              <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="border-b border-slate-200 px-5 py-4">
                  <h2 className="font-display text-base font-bold text-[#0B2F61]">
                    Term-by-Term Mastery Breakdown
                  </h2>
                </div>
                {stats.termBreakdown.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-600">
                    Search financial terms and complete linked tests to populate your mastery table.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                        <tr>
                          <th className="px-5 py-3 font-semibold">Financial Term</th>
                          <th className="px-5 py-3 font-semibold text-right">Search Count</th>
                          <th className="px-5 py-3 font-semibold text-right">Test Questions</th>
                          <th className="px-5 py-3 font-semibold text-right">Test Accuracy</th>
                          <th className="px-5 py-3 font-semibold text-right">Mastery Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {stats.termBreakdown.map((item) => (
                          <tr key={item.termId} className="hover:bg-slate-50/70">
                            <td className="px-5 py-3 font-semibold text-[#0B2F61]">
                              <Link to={`/dictionary/${item.slug}`} className="hover:text-[#00B8DB]">
                                {item.termName}
                              </Link>
                            </td>
                            <td className="px-5 py-3 text-right font-mono tabular-nums text-black">
                              {item.searchCount} / {stats.minSearchFrequencyForMastery}
                            </td>
                            <td className="px-5 py-3 text-right font-mono tabular-nums text-black">
                              {item.testQuestionsAttempted}
                            </td>
                            <td className="px-5 py-3 text-right font-mono tabular-nums font-bold text-[#0B2F61]">
                              {item.testQuestionsAttempted > 0 ? `${item.testAccuracyPercentage}%` : '—'}
                            </td>
                            <td className="px-5 py-3 text-right font-semibold">
                              {item.isMastered ? (
                                <span className="text-[#00B8DB]">Mastered</span>
                              ) : (
                                <span className="text-slate-500">Learning</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 6. MY PROFILE */}
          {/* ============================================================== */}
          {activeTab === 'profile' && (
            <div className="space-y-6">
              <div className="border-b border-slate-200 pb-4">
                <h1 className="font-display text-2xl font-bold text-[#0B2F61]">My Profile</h1>
                <p className="mt-1 text-xs sm:text-sm text-slate-600">
                  Manage your personal information, academic details, and password settings.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Personal & Academic Form */}
                <form
                  onSubmit={handleSaveProfile}
                  className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 lg:col-span-7"
                >
                  <h2 className="font-display text-lg font-bold text-[#0B2F61]">
                    Personal & Academic Details
                  </h2>

                  {profileError && (
                    <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{profileError}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="prof-fullname" className="block text-xs font-semibold text-black">
                        Full Name *
                      </label>
                      <input
                        id="prof-fullname"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="prof-email" className="block text-xs font-semibold text-black">
                        Email Address
                      </label>
                      <input
                        id="prof-email"
                        type="email"
                        value={user.email}
                        disabled
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm text-slate-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="prof-username" className="block text-xs font-semibold text-black">
                        Username
                      </label>
                      <input
                        id="prof-username"
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="finance_learner"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="prof-phone" className="block text-xs font-semibold text-black">
                        Phone Number (optional)
                      </label>
                      <input
                        id="prof-phone"
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 ..."
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="prof-pic" className="block text-xs font-semibold text-black">
                      Profile Picture URL (optional)
                    </label>
                    <input
                      id="prof-pic"
                      type="url"
                      value={profilePictureUrl}
                      onChange={(e) => setProfilePictureUrl(e.target.value)}
                      placeholder="https://..."
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
                    />
                  </div>

                  <div className="border-t border-slate-100 pt-4 space-y-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#00B8DB]">
                      Academic Information
                    </p>
                    <div>
                      <label htmlFor="prof-college" className="block text-xs font-semibold text-black">
                        College / University
                      </label>
                      <input
                        id="prof-college"
                        type="text"
                        value={college}
                        onChange={(e) => setCollege(e.target.value)}
                        placeholder="e.g., Delhi University, Christ University, ICAI"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="prof-course" className="block text-xs font-semibold text-black">
                          Course / Programme
                        </label>
                        <select
                          id="prof-course"
                          value={COURSE_OPTIONS.includes(courseOfStudy) ? courseOfStudy : ''}
                          onChange={(e) => setCourseOfStudy(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
                        >
                          <option value="">Select your course...</option>
                          {COURSE_OPTIONS.map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="prof-year" className="block text-xs font-semibold text-black">
                          Year / Level of Study
                        </label>
                        <input
                          id="prof-year"
                          type="text"
                          value={yearOfStudy}
                          onChange={(e) => setYearOfStudy(e.target.value)}
                          placeholder="e.g., 2nd Year, Final Year, Intermediate"
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="prof-bio" className="block text-xs font-semibold text-black">
                      Short Academic Bio
                    </label>
                    <textarea
                      id="prof-bio"
                      rows={3}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Share your finance learning goals..."
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={profileSaving}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#00B8DB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#009AB8] disabled:opacity-60 cursor-pointer"
                  >
                    <Save className="h-4 w-4" />
                    <span>{profileSaving ? 'Saving Profile...' : 'Save Profile Changes'}</span>
                  </button>
                </form>

                {/* Password & Account Settings */}
                <form
                  onSubmit={handleChangePassword}
                  className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 lg:col-span-5 h-fit"
                >
                  <div className="flex items-center gap-2 text-[#0B2F61]">
                    <KeyRound className="h-5 w-5 text-[#00B8DB]" />
                    <h2 className="font-display text-lg font-bold">Password Management</h2>
                  </div>

                  {pwError && (
                    <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{pwError}</span>
                    </div>
                  )}

                  <div>
                    <label htmlFor="pw-current" className="block text-xs font-semibold text-black">
                      Current Password
                    </label>
                    <input
                      id="pw-current"
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      required={!user.hasGoogleLinked}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="pw-new" className="block text-xs font-semibold text-black">
                      New Password (min 8 characters)
                    </label>
                    <input
                      id="pw-new"
                      type="password"
                      required
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="pw-confirm" className="block text-xs font-semibold text-black">
                      Confirm New Password
                    </label>
                    <input
                      id="pw-confirm"
                      type="password"
                      required
                      minLength={8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={pwSaving}
                    className="w-full rounded-lg bg-[#0B2F61] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#082247] disabled:opacity-60 cursor-pointer"
                  >
                    {pwSaving ? 'Updating Password...' : 'Update Password'}
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 7. SPECIALIST WORKSPACE */}
          {/* ============================================================== */}
          {activeTab === 'specialist' && (
            <SpecialistWorkspace
              application={dashboard?.specialistApplication || null}
              onSubmitted={loadDashboard}
            />
          )}

          {loading && !dashboard && (
            <div className="py-12 text-center text-xs text-slate-500">
              Synchronizing your Student Portal data...
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
