import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  ClipboardCheck,
  Users,
  Sparkles,
  Award,
  BarChart3,
  ShieldCheck,
  Settings,
  LogOut,
  Menu,
  X,
  CheckCircle2,
  GraduationCap,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from '../components/BrandLogo';
import { AdminDictionaryManager } from '../components/admin/AdminDictionaryManager';
import { AdminTestsManager } from '../components/admin/AdminTestsManager';
import {
  AdminStudentsPanel,
  AdminSpecialistsPanel,
  AdminAchievementsPanel,
  AdminAnalyticsPanel,
  AdminPermissionsPanel,
  AdminSettingsPanel,
  type AdminStudentSummary,
  type SpecialistPerformanceRow,
  type AdminAnalyticsData,
} from '../components/admin/AdminOperationsPanels';
import type { HydratedTerm } from './DictionaryPages';
import type {
  SafeUser,
  Subject,
  TermCategory,
  AssessmentQuestion,
  SpecialistApplication,
  SpecialistContribution,
  AchievementDefinition,
  ActivityLog,
  ContactSubmission,
  PlatformSettings,
} from '../types/models';

type AdminSection =
  | 'dashboard'
  | 'dictionary'
  | 'tests'
  | 'students'
  | 'specialists'
  | 'achievements'
  | 'analytics'
  | 'permissions'
  | 'settings';

interface AdminOverviewResponse {
  kpis: {
    totalRegisteredStudents: number;
    dailyActiveStudents: number;
    monthlyActiveStudents: number;
    totalDictionaryTerms: number;
    totalAllTerms: number;
    testsCompleted: number;
    totalQuestions: number;
    totalSpecialists: number;
    pendingTermSubmissions: number;
    pendingSpecialistApplications: number;
    newContactSubmissions: number;
  };
  analytics: AdminAnalyticsData;
  terms: HydratedTerm[];
  subjects: Subject[];
  categories: TermCategory[];
  questions: AssessmentQuestion[];
  students: AdminStudentSummary[];
  specialists: SpecialistPerformanceRow[];
  specialistApplications: SpecialistApplication[];
  specialistContributions: SpecialistContribution[];
  achievements: AchievementDefinition[];
  admins: SafeUser[];
  activityLogs: ActivityLog[];
  contactSubmissions: ContactSubmission[];
  settings: PlatformSettings;
}

export const CoinEduAdminPortal: React.FC = () => {
  const { user, sessionLoading, authFetch, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<AdminSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [daysWindow, setDaysWindow] = useState<number>(30);

  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const isAdmin = Boolean(user && (user.roleName === 'ADMIN' || user.roleName === 'SUPER_ADMIN'));
  const isSuper = user?.roleName === 'SUPER_ADMIN';

  const hasPerm = (key: string): boolean => {
    if (isSuper) return true;
    const p = user?.permissions as Record<string, boolean | undefined> | undefined;
    if (!p) return false;
    if (typeof p[key] === 'boolean') return Boolean(p[key]);
    if (key === 'canManageDictionary') return Boolean(p.canManageCourses || p.canManageResources);
    if (key === 'canManageSpecialists') return Boolean(p.canManageStudents || p.canManageCourses);
    if (key === 'canManageAchievements') return Boolean(p.canManageQuizzes || p.canManageCourses);
    if (key === 'canManageSettings') return Boolean(p.canManageAdmins);
    return false;
  };

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 4000);
  };

  const loadOverview = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setError(null);
    try {
      const qs = daysWindow > 0 ? `?days=${daysWindow}` : '';
      const res = await authFetch(`/api/admin/coinedu-overview${qs}`);
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setError(j.error || 'Could not load Admin Portal overview.');
        return;
      }
      setData(await res.json());
    } catch {
      setError('Network error while loading Admin Portal.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, authFetch, daysWindow]);

  useEffect(() => {
    if (!sessionLoading && !user) {
      navigate('/login?redirect=/admin', { replace: true });
      return;
    }
    if (!sessionLoading && user && !isAdmin) {
      navigate('/student', { replace: true });
      return;
    }
    if (isAdmin) {
      loadOverview();
    }
  }, [sessionLoading, user, isAdmin, navigate, loadOverview]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  if (sessionLoading || !user || !isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        Verifying administrator access...
      </div>
    );
  }

  const navItems: Array<{
    id: AdminSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    visible: boolean;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, visible: true },
    { id: 'dictionary', label: 'Dictionary Management', icon: BookOpen, visible: hasPerm('canManageDictionary') },
    { id: 'tests', label: 'Test Management', icon: ClipboardCheck, visible: hasPerm('canManageQuizzes') },
    { id: 'students', label: 'Student Management', icon: Users, visible: hasPerm('canManageStudents') },
    { id: 'specialists', label: 'Specialist Management', icon: Sparkles, visible: hasPerm('canManageSpecialists') },
    { id: 'achievements', label: 'Achievements', icon: Award, visible: hasPerm('canManageAchievements') },
    { id: 'analytics', label: 'Analytics & Reports', icon: BarChart3, visible: true },
    { id: 'permissions', label: 'Admin & Permissions', icon: ShieldCheck, visible: hasPerm('canManageAdmins') },
    { id: 'settings', label: 'Platform Settings', icon: Settings, visible: hasPerm('canManageSettings') },
  ];

  const renderSidebar = () => (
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
          aria-label="Close admin sidebar"
          className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="border-b border-white/10 px-5 py-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#00B8DB]">
          {user.roleName === 'SUPER_ADMIN' ? 'Super Administrator' : 'Administrator'}
        </p>
        <p className="mt-0.5 truncate text-sm font-bold text-white">{user.fullName}</p>
        <p className="truncate text-xs text-slate-300">{user.email}</p>
      </div>

      <nav aria-label="Admin Portal Navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems
          .filter((i) => i.visible)
          .map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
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

        <div className="mt-4 border-t border-white/10 pt-4 space-y-1">
          <Link
            to="/student"
            className="flex items-center gap-3 rounded-lg px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/10"
          >
            <GraduationCap className="h-4 w-4 text-[#00B8DB]" />
            <span>Student Portal View</span>
          </Link>
          <Link
            to="/dictionary"
            className="flex items-center gap-3 rounded-lg px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/10"
          >
            <BookOpen className="h-4 w-4 text-[#00B8DB]" />
            <span>Public Dictionary</span>
          </Link>
        </div>
      </nav>

      <div className="border-t border-white/10 p-3">
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-black">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block sticky top-0 h-screen">
        {renderSidebar()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-72 max-w-[85vw] shrink-0 shadow-xl">{renderSidebar()}</div>
          <button
            type="button"
            aria-label="Close backdrop"
            onClick={() => setMobileMenuOpen(false)}
            className="flex-1 bg-black/50"
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-white/10 bg-[#0B2F61] px-4 text-white lg:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open Admin Portal menu"
            className="inline-flex items-center gap-2 rounded-lg p-1.5 text-white hover:bg-white/10"
          >
            <Menu className="h-5 w-5" />
            <span className="font-display text-sm font-bold">Admin Portal</span>
          </button>
          <Link to="/" className="text-xs font-semibold text-[#00B8DB]">
            Website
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

          {error && (
            <div className="mb-5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading && !data ? (
            <div className="py-12 text-center text-xs text-slate-500">Loading CoinEdu Admin Portal...</div>
          ) : data ? (
            <>
              {/* 1. DASHBOARD */}
              {activeTab === 'dashboard' && (
                <div className="space-y-6">
                  <div className="border-b border-slate-200 pb-4">
                    <p className="text-xs font-semibold uppercase tracking-widest text-[#00B8DB]">
                      CoinEdu Platform Operations
                    </p>
                    <h1 className="mt-1 font-display text-2xl font-bold text-[#0B2F61]">
                      Administrator Dashboard
                    </h1>
                  </div>

                  {/* Primary KPI Cards */}
                  <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                      <p className="text-xs font-semibold text-slate-500">Registered Students</p>
                      <p className="mt-2 font-mono text-3xl font-extrabold tabular-nums text-[#0B2F61]">
                        {data.kpis.totalRegisteredStudents}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {data.kpis.dailyActiveStudents} active today · {data.kpis.monthlyActiveStudents} this month
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                      <p className="text-xs font-semibold text-slate-500">Published Terms</p>
                      <p className="mt-2 font-mono text-3xl font-extrabold tabular-nums text-[#00B8DB]">
                        {data.kpis.totalDictionaryTerms}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {data.kpis.totalAllTerms} total dictionary entries
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                      <p className="text-xs font-semibold text-slate-500">Tests Completed</p>
                      <p className="mt-2 font-mono text-3xl font-extrabold tabular-nums text-black">
                        {data.kpis.testsCompleted}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {data.kpis.totalQuestions} active questions across 5 formats
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                      <p className="text-xs font-semibold text-slate-500">Verified Specialists</p>
                      <p className="mt-2 font-mono text-3xl font-extrabold tabular-nums text-[#0B2F61]">
                        {data.kpis.totalSpecialists}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {data.kpis.pendingTermSubmissions} pending terms · {data.kpis.pendingSpecialistApplications} applications
                      </p>
                    </div>
                  </div>

                  {/* Pending Actions Bar */}
                  {(data.kpis.pendingTermSubmissions > 0 ||
                    data.kpis.pendingSpecialistApplications > 0 ||
                    data.kpis.newContactSubmissions > 0) && (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      {data.kpis.pendingTermSubmissions > 0 && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('specialists')}
                          className="rounded-xl border border-[#00B8DB] bg-[#E6F8FC]/60 p-4 text-left cursor-pointer"
                        >
                          <p className="text-xs font-bold text-[#0B2F61]">
                            {data.kpis.pendingTermSubmissions} Pending Term Submission(s)
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-600">
                            Review specialist dictionary entries before publication →
                          </p>
                        </button>
                      )}
                      {data.kpis.pendingSpecialistApplications > 0 && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('specialists')}
                          className="rounded-xl border border-[#0B2F61] bg-white p-4 text-left cursor-pointer"
                        >
                          <p className="text-xs font-bold text-[#0B2F61]">
                            {data.kpis.pendingSpecialistApplications} Specialist Application(s)
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-600">
                            Approve or decline contributor applications →
                          </p>
                        </button>
                      )}
                      {data.kpis.newContactSubmissions > 0 && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('permissions')}
                          className="rounded-xl border border-slate-200 bg-white p-4 text-left cursor-pointer"
                        >
                          <p className="text-xs font-bold text-[#0B2F61]">
                            {data.kpis.newContactSubmissions} New Contact Message(s)
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-600">
                            Open Contact Us support inbox →
                          </p>
                        </button>
                      )}
                    </div>
                  )}

                  {/* Recent Activity & Mastery Rules Summary */}
                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-8">
                      <h2 className="font-display text-base font-bold text-[#0B2F61]">
                        Recent Platform Activity
                      </h2>
                      <div className="mt-3 divide-y divide-slate-100 text-xs">
                        {data.activityLogs.slice(0, 8).map((log) => (
                          <div key={log.id} className="flex items-start justify-between gap-3 py-2.5">
                            <div>
                              <span className="font-mono text-[11px] font-bold text-[#00B8DB]">{log.action}</span>
                              <p className="text-slate-700">{log.details}</p>
                            </div>
                            <span className="shrink-0 text-[11px] text-slate-500">
                              {new Date(log.createdAt).toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 lg:col-span-4 h-fit">
                      <h2 className="font-display text-base font-bold text-[#0B2F61]">
                        Active Mastery Thresholds
                      </h2>
                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between">
                          <span className="text-slate-600">Min Test Accuracy</span>
                          <span className="font-mono font-bold text-[#00B8DB]">
                            {data.settings.masteryPercentageThreshold}%
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-600">Min Searches per Term</span>
                          <span className="font-mono font-bold text-[#0B2F61]">
                            {data.settings.minSearchFrequencyForMastery}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-600">Student Registration</span>
                          <span className="font-semibold text-black">
                            {data.settings.allowStudentRegistration ? 'Open' : 'Paused'}
                          </span>
                        </div>
                      </div>
                      {hasPerm('canManageSettings') && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('settings')}
                          className="w-full rounded-lg border border-[#0B2F61] px-3 py-2 text-xs font-semibold text-[#0B2F61] hover:bg-[#0B2F61] hover:text-white transition-colors cursor-pointer"
                        >
                          Configure Settings
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* 2. DICTIONARY MANAGEMENT */}
              {activeTab === 'dictionary' && (
                <AdminDictionaryManager
                  terms={data.terms}
                  categories={data.categories}
                  subjects={data.subjects}
                  pendingContributions={data.specialistContributions.filter((c) => c.status === 'PENDING')}
                  onRefresh={loadOverview}
                  onToast={showToast}
                />
              )}

              {/* 3. TEST MANAGEMENT */}
              {activeTab === 'tests' && (
                <AdminTestsManager
                  questions={data.questions}
                  terms={data.terms}
                  subjects={data.subjects}
                  categories={data.categories}
                  onRefresh={loadOverview}
                  onToast={showToast}
                />
              )}

              {/* 4. STUDENT MANAGEMENT */}
              {activeTab === 'students' && (
                <AdminStudentsPanel
                  students={data.students}
                  onRefresh={loadOverview}
                  onToast={showToast}
                />
              )}

              {/* 5. SPECIALIST MANAGEMENT */}
              {activeTab === 'specialists' && (
                <AdminSpecialistsPanel
                  specialists={data.specialists}
                  applications={data.specialistApplications}
                  contributions={data.specialistContributions}
                  students={data.students}
                  onRefresh={loadOverview}
                  onToast={showToast}
                />
              )}

              {/* 6. ACHIEVEMENTS MANAGEMENT */}
              {activeTab === 'achievements' && (
                <AdminAchievementsPanel
                  achievements={data.achievements}
                  onRefresh={loadOverview}
                  onToast={showToast}
                />
              )}

              {/* 7. ANALYTICS & REPORTS */}
              {activeTab === 'analytics' && (
                <AdminAnalyticsPanel
                  analytics={data.analytics}
                  kpis={data.kpis}
                  daysWindow={daysWindow}
                  onChangeDays={setDaysWindow}
                />
              )}

              {/* 8. ADMIN & PERMISSIONS + CONTACT INBOX + LOGS */}
              {activeTab === 'permissions' && (
                <AdminPermissionsPanel
                  admins={data.admins}
                  activityLogs={data.activityLogs}
                  contactSubmissions={data.contactSubmissions}
                  onRefresh={loadOverview}
                  onToast={showToast}
                />
              )}

              {/* 9. PLATFORM SETTINGS */}
              {activeTab === 'settings' && (
                <AdminSettingsPanel
                  settings={data.settings}
                  onRefresh={loadOverview}
                  onToast={showToast}
                />
              )}
            </>
          ) : null}
        </main>
      </div>
    </div>
  );
};
