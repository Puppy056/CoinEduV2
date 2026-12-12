import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  ClipboardCheck,
  Users,
  CalendarDays,
  ShieldCheck,
  Search,
  KeyRound,
  Copy,
  Check,
  AlertCircle,
  Plus,
  Flag,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AnimatedCard, LoadingSkeleton } from '../components/MotionPrimitives';
import { AdminSlideOver } from '../components/admin/AdminSlideOver';
import {
  AdminCourseWorkspace,
  type HydratedAdminCourse,
} from '../components/admin/AdminCourseWorkspace';
import { AdminAssessmentsWorkspace } from '../components/admin/AdminAssessmentsWorkspace';
import { AdminResourcesEventsTab } from '../components/admin/AdminResourcesEventsTab';
import {
  AdminModerationTab,
  type ModeratedCommunityReport,
} from '../components/admin/AdminModerationTab';
import type {
  CourseCategory,
  SafeUser,
  ActivityLog,
  LearningEvent,
  EducationalResource,
  GlossaryTerm,
} from '../types/models';

interface PendingResetRequestItem {
  id: string;
  userId: string;
  email: string;
  fullName: string | null;
  username: string | null;
  roleName: string | null;
  requestedAt: string;
}

interface GeneratedResetLinkInfo {
  resetUrl: string;
  resetPath: string;
  expiresAt: string;
  userEmail: string;
  userFullName: string;
}

interface AdminPermissionDraft {
  canManageCourses: boolean;
  canManageQuizzes: boolean;
  canManageStudents: boolean;
  canManageAdmins: boolean;
  canManageResources: boolean;
}

type AdminSection =
  | 'overview'
  | 'courses'
  | 'assessments'
  | 'students'
  | 'resources'
  | 'security';

const STUDENTS_PER_PAGE = 10;
const LOGS_PER_PAGE = 15;

export const AdminPortalPage: React.FC = () => {
  const { user, sessionLoading, overview, authFetch, refreshOverview } = useAuth();
  const navigate = useNavigate();

  const isSuperAdmin = user?.roleName === 'SUPER_ADMIN';
  const canManageCourses = isSuperAdmin || Boolean(user?.permissions?.canManageCourses);
  const canManageQuizzes = isSuperAdmin || Boolean(user?.permissions?.canManageQuizzes);
  const canManageStudents = isSuperAdmin || Boolean(user?.permissions?.canManageStudents);
  const canManageResources = isSuperAdmin || Boolean(user?.permissions?.canManageResources);
  const canManageAdmins = isSuperAdmin || Boolean(user?.permissions?.canManageAdmins);

  const [activeSection, setActiveSection] = useState<AdminSection>('overview');
  const [resourcesSubTab, setResourcesSubTab] = useState<'content' | 'moderation'>('content');
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [adminData, setAdminData] = useState<{
    metrics: {
      totalRegisteredStudents: number;
      totalAdministrators: number;
      totalCategories: number;
      totalCourses: number;
      publishedCourses: number;
      totalEnrolments: number;
      completedEnrolments: number;
      completionRate: number;
      totalQuizAttempts: number;
      averageQuizScore: number;
      totalFlashcards: number;
    };
    courseStats: {
      courseId: string;
      title: string;
      categoryName: string;
      isPublished: boolean;
      isArchived: boolean;
      enrolmentsCount: number;
      completedCount: number;
      quizAttemptsCount: number;
      averageQuizScore: number;
    }[];
    categories: CourseCategory[];
    courses: HydratedAdminCourse[];
    quizResultsHistory: any[];
    resources: EducationalResource[];
    glossary: GlossaryTerm[];
    events: LearningEvent[];
    reportedPostsCount?: number;
    pendingPasswordResetsCount?: number;
    activityLogs: ActivityLog[];
  } | null>(null);

  const [studentsList, setStudentsList] = useState<any[]>([]);
  const [adminsList, setAdminsList] = useState<SafeUser[]>([]);
  const [communityReports, setCommunityReports] = useState<ModeratedCommunityReport[]>([]);
  const [pendingResetRequests, setPendingResetRequests] = useState<PendingResetRequestItem[]>([]);
  const [generatedResetLink, setGeneratedResetLink] = useState<GeneratedResetLinkInfo | null>(null);
  const [copiedResetLink, setCopiedResetLink] = useState(false);

  // Overview search
  const [courseStatsQuery, setCourseStatsQuery] = useState('');

  // Students search, filter, pagination
  const [studentQuery, setStudentQuery] = useState('');
  const [studentStatusFilter, setStudentStatusFilter] = useState<'ALL' | 'ACTIVE' | 'SUSPENDED'>('ALL');
  const [studentPage, setStudentPage] = useState(1);

  // Security logs search & pagination
  const [logQuery, setLogQuery] = useState('');
  const [logPage, setLogPage] = useState(1);

  // Add Administrator slide-over state
  const [addAdminOpen, setAddAdminOpen] = useState(false);
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [permCourses, setPermCourses] = useState(true);
  const [permQuizzes, setPermQuizzes] = useState(true);
  const [permStudents, setPermStudents] = useState(true);
  const [permResources, setPermResources] = useState(true);
  const [permAdmins, setPermAdmins] = useState(false);

  // Inline permission editor state
  const [editingAdminPermsId, setEditingAdminPermsId] = useState<string | null>(null);
  const [permDraft, setPermDraft] = useState<AdminPermissionDraft>({
    canManageCourses: true,
    canManageQuizzes: true,
    canManageStudents: true,
    canManageAdmins: false,
    canManageResources: true,
  });

  const loadAllAdminData = useCallback(async () => {
    try {
      setLoading(true);
      const dashRes = await authFetch('/api/admin/dashboard');

      if (dashRes.status === 401 || dashRes.status === 403) {
        navigate('/login');
        return;
      }

      if (dashRes.ok) {
        const dashJson = await dashRes.json();
        setAdminData(dashJson);
      }

      const extraPromises: Promise<void>[] = [];

      if (canManageStudents) {
        extraPromises.push(
          authFetch('/api/admin/students').then(async (res) => {
            if (res.ok) {
              const stuJson = await res.json();
              setStudentsList(stuJson.students || []);
            }
          }),
          authFetch('/api/admin/password-reset-requests').then(async (res) => {
            if (res.ok) {
              const reqJson = await res.json();
              setPendingResetRequests(reqJson.requests || []);
            }
          }),
          authFetch('/api/admin/community/reports').then(async (res) => {
            if (res.ok) {
              const rptJson = await res.json();
              setCommunityReports(rptJson.reports || []);
            }
          })
        );
      }

      if (canManageAdmins) {
        extraPromises.push(
          authFetch('/api/admin/administrators').then(async (res) => {
            if (res.ok) {
              const admJson = await res.json();
              setAdminsList(admJson.administrators || []);
            }
          })
        );
      }

      await Promise.all(extraPromises);
    } finally {
      setLoading(false);
    }
  }, [authFetch, navigate, canManageStudents, canManageAdmins]);

  useEffect(() => {
    if (sessionLoading) return;
    if (!user) {
      navigate(overview?.adminBootstrapped ? '/login?redirect=/admin' : '/admin/bootstrap');
      return;
    }
    if (user.roleName !== 'ADMIN' && user.roleName !== 'SUPER_ADMIN') {
      navigate('/student', { replace: true });
      return;
    }
    loadAllAdminData();
  }, [user, sessionLoading, overview?.adminBootstrapped, navigate, loadAllAdminData]);

  // Default sub-tab in Resources & Events if admin only has moderation permission
  useEffect(() => {
    if (!canManageResources && canManageStudents) {
      setResourcesSubTab('moderation');
    }
  }, [canManageResources, canManageStudents]);

  const notify = (msg: string) => {
    setStatusMessage(msg);
    setErrorMessage(null);
  };

  const notifyErr = (msg: string) => {
    setErrorMessage(msg);
    setStatusMessage(null);
  };

  const refreshAll = async () => {
    await loadAllAdminData();
    await refreshOverview();
  };

  const handleToggleStudentAccess = async (studentId: string, nextActive: boolean) => {
    const res = await authFetch(`/api/admin/students/${studentId}/access`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: nextActive }),
    });
    if (res.ok) {
      notify(`Student access ${nextActive ? 'restored' : 'suspended'}.`);
      await loadAllAdminData();
    } else {
      const data = await res.json().catch(() => ({}));
      notifyErr(data.error || 'Could not update student access.');
    }
  };

  const handleGenerateResetLink = async (userId: string) => {
    setCopiedResetLink(false);
    const res = await authFetch(`/api/admin/users/${userId}/password-reset-link`, {
      method: 'POST',
    });
    const data = await res.json();
    if (!res.ok) {
      notifyErr(data.error || 'Could not generate password reset link.');
      return;
    }
    setGeneratedResetLink(data);
    notify(`Generated one-time 30-minute password reset link for ${data.userEmail}.`);
    await loadAllAdminData();
  };

  const handleCopyResetLink = async () => {
    if (!generatedResetLink) return;
    try {
      await navigator.clipboard.writeText(generatedResetLink.resetUrl);
      setCopiedResetLink(true);
      window.setTimeout(() => setCopiedResetLink(false), 2500);
    } catch {
      notifyErr('Could not access clipboard — please copy the reset URL manually.');
    }
  };

  const handleAddAdministrator = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/administrators', {
      method: 'POST',
      body: JSON.stringify({
        fullName: newAdminName,
        email: newAdminEmail,
        password: newAdminPassword,
        canManageCourses: permCourses,
        canManageQuizzes: permQuizzes,
        canManageStudents: permStudents,
        canManageResources: permResources,
        canManageAdmins: permAdmins,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notifyErr(data.error || 'Failed to add administrator.');
      return;
    }
    setNewAdminName('');
    setNewAdminEmail('');
    setNewAdminPassword('');
    setPermCourses(true);
    setPermQuizzes(true);
    setPermStudents(true);
    setPermResources(true);
    setPermAdmins(false);
    setAddAdminOpen(false);
    notify(`Added administrator ${data.administrator.email}.`);
    await loadAllAdminData();
  };

  const handleSaveAdminPermissions = async (adminId: string) => {
    const res = await authFetch(`/api/admin/administrators/${adminId}/permissions`, {
      method: 'PUT',
      body: JSON.stringify(permDraft),
    });
    const data = await res.json();
    if (!res.ok) {
      notifyErr(data.error || 'Could not update administrator permissions.');
      return;
    }
    setEditingAdminPermsId(null);
    notify(`Updated permissions for ${data.administrator.email}.`);
    await loadAllAdminData();
  };

  const handleRevokeAdmin = async (adminId: string) => {
    const res = await authFetch(`/api/admin/administrators/${adminId}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (!res.ok) {
      notifyErr(data.error || 'Could not revoke administrator.');
      return;
    }
    notify('Administrator access revoked.');
    await loadAllAdminData();
  };

  const metrics = adminData?.metrics;
  const courses = adminData?.courses || [];
  const categories = adminData?.categories || [];

  const filteredCourseStats = useMemo(() => {
    const list = adminData?.courseStats || [];
    const q = courseStatsQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (cs) =>
        cs.title.toLowerCase().includes(q) || cs.categoryName.toLowerCase().includes(q)
    );
  }, [adminData?.courseStats, courseStatsQuery]);

  const filteredStudents = useMemo(() => {
    const q = studentQuery.trim().toLowerCase().replace(/^@/, '');
    return studentsList.filter((s) => {
      const matchesStatus =
        studentStatusFilter === 'ALL' ||
        (studentStatusFilter === 'ACTIVE' && s.isActive) ||
        (studentStatusFilter === 'SUSPENDED' && !s.isActive);
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        (s.fullName || '').toLowerCase().includes(q) ||
        (s.email || '').toLowerCase().includes(q) ||
        (s.username || '').toLowerCase().includes(q)
      );
    });
  }, [studentsList, studentQuery, studentStatusFilter]);

  const studentTotalPages = Math.max(1, Math.ceil(filteredStudents.length / STUDENTS_PER_PAGE));
  const safeStudentPage = Math.min(studentPage, studentTotalPages);
  const paginatedStudents = filteredStudents.slice(
    (safeStudentPage - 1) * STUDENTS_PER_PAGE,
    safeStudentPage * STUDENTS_PER_PAGE
  );

  const filteredLogs = useMemo(() => {
    const logs = adminData?.activityLogs || [];
    const q = logQuery.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (log) =>
        (log.action || '').toLowerCase().includes(q) ||
        (log.details || '').toLowerCase().includes(q) ||
        (log.actorEmail || '').toLowerCase().includes(q)
    );
  }, [adminData?.activityLogs, logQuery]);

  const logTotalPages = Math.max(1, Math.ceil(filteredLogs.length / LOGS_PER_PAGE));
  const safeLogPage = Math.min(logPage, logTotalPages);
  const paginatedLogs = filteredLogs.slice(
    (safeLogPage - 1) * LOGS_PER_PAGE,
    safeLogPage * LOGS_PER_PAGE
  );

  if (!user || (user.roleName !== 'ADMIN' && user.roleName !== 'SUPER_ADMIN')) {
    return null;
  }

  const openReportsCount = communityReports.length;
  const pendingResetsCount = pendingResetRequests.length;

  const navItems: {
    id: AdminSection;
    label: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    {
      id: 'overview',
      label: 'Overview',
      description: 'Metrics & course stats',
      icon: LayoutDashboard,
    },
    ...(canManageCourses
      ? [
          {
            id: 'courses' as const,
            label: 'Course Management',
            description: 'Courses, chapters & lessons',
            icon: BookOpen,
          },
        ]
      : []),
    ...(canManageQuizzes
      ? [
          {
            id: 'assessments' as const,
            label: 'Assessments',
            description: 'Quizzes, flashcards & scores',
            icon: ClipboardCheck,
          },
        ]
      : []),
    ...(canManageStudents
      ? [
          {
            id: 'students' as const,
            label: 'Students',
            description: 'Accounts & reset requests',
            icon: Users,
            badge: pendingResetsCount > 0 ? pendingResetsCount : undefined,
          },
        ]
      : []),
    ...(canManageResources || canManageStudents
      ? [
          {
            id: 'resources' as const,
            label: 'Resources & Events',
            description: 'Guides, events & moderation',
            icon: CalendarDays,
            badge: openReportsCount > 0 ? openReportsCount : undefined,
          },
        ]
      : []),
    {
      id: 'security',
      label: 'Admin & Security',
      description: canManageAdmins ? 'Roles & audit logs' : 'Platform activity logs',
      icon: ShieldCheck,
    },
  ];

  const switchSection = (next: AdminSection) => {
    setActiveSection(next);
    setStatusMessage(null);
    setErrorMessage(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      {/* Compact Enterprise Header */}
      <section className="border-b border-slate-800 bg-[#0A1124] py-7 text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{user.roleName === 'SUPER_ADMIN' ? 'Super Administrator' : 'Administrator'}</span>
            </div>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-white">
              CoinEdu Administration
            </h1>
            <p className="mt-0.5 text-xs text-slate-400">
              {user.fullName} · {user.email}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canManageCourses && (
              <button
                type="button"
                onClick={() => switchSection('courses')}
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-500/60 hover:text-white transition-colors"
              >
                Courses Workspace
              </button>
            )}
            {canManageStudents && openReportsCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setResourcesSubTab('moderation');
                  switchSection('resources');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/20 border border-amber-400/40 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/30 transition-colors"
              >
                <Flag className="h-3.5 w-3.5" />
                {openReportsCount} Open {openReportsCount === 1 ? 'Report' : 'Reports'}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Main Responsive Workspace Grid */}
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        {/* Mobile Section Switcher */}
        <div className="mb-5 lg:hidden">
          <div className="flex gap-1.5 overflow-x-auto pb-1.5 -mx-1 px-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => switchSection(item.id)}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition-colors shrink-0 ${
                    active
                      ? 'bg-[#0A1124] text-white shadow-xs'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${active ? 'text-cyan-400' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span className="ml-0.5 rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-slate-950 tabular-nums">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          {/* Desktop Left Sidebar Navigation (6 Clean Destinations) */}
          <aside className="hidden lg:block lg:w-64 shrink-0">
            <nav
              aria-label="Admin Workspaces"
              className="sticky top-24 rounded-xl border border-slate-200 bg-white p-3 shadow-2xs space-y-1"
            >
              <p className="px-3 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Workspaces
              </p>
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => switchSection(item.id)}
                    className={`flex w-full items-start justify-between gap-2 rounded-lg px-3 py-2.5 text-left transition-colors ${
                      active
                        ? 'bg-[#0A1124] text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Icon
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          active ? 'text-cyan-400' : 'text-slate-400'
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold leading-snug truncate">{item.label}</p>
                        <p
                          className={`text-[11px] leading-snug truncate ${
                            active ? 'text-slate-300' : 'text-slate-500'
                          }`}
                        >
                          {item.description}
                        </p>
                      </div>
                    </div>
                    {item.badge !== undefined && (
                      <span
                        className={`mt-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold tabular-nums shrink-0 ${
                          active
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Main Workspace Area */}
          <div className="min-w-0 flex-1 space-y-6">
            {statusMessage && (
              <div
                role="status"
                className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800"
              >
                <span>{statusMessage}</span>
                <button
                  type="button"
                  onClick={() => setStatusMessage(null)}
                  className="text-emerald-700 hover:text-emerald-900"
                >
                  Dismiss
                </button>
              </div>
            )}
            {errorMessage && (
              <div
                role="alert"
                className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700"
              >
                <span>{errorMessage}</span>
                <button
                  type="button"
                  onClick={() => setErrorMessage(null)}
                  className="text-red-700 hover:text-red-900"
                >
                  Dismiss
                </button>
              </div>
            )}

            {sessionLoading || loading || !metrics ? (
              <LoadingSkeleton variant="dashboard" label="Loading platform administration data..." />
            ) : (
              <>
                {/* 1. OVERVIEW */}
                {activeSection === 'overview' && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 xl:grid-cols-6">
                      <AnimatedCard delay={0.02} className="rounded-xl border border-slate-200 bg-white p-4">
                        <p className="text-[11px] font-medium text-slate-500">Registered Students</p>
                        <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-slate-900">
                          {metrics.totalRegisteredStudents}
                        </p>
                      </AnimatedCard>
                      <AnimatedCard delay={0.05} className="rounded-xl border border-slate-200 bg-white p-4">
                        <p className="text-[11px] font-medium text-slate-500">Total Courses</p>
                        <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-slate-900">
                          {metrics.totalCourses}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                          {metrics.publishedCourses} published
                        </p>
                      </AnimatedCard>
                      <AnimatedCard delay={0.08} className="rounded-xl border border-slate-200 bg-white p-4">
                        <p className="text-[11px] font-medium text-slate-500">Total Enrolments</p>
                        <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-cyan-700">
                          {metrics.totalEnrolments}
                        </p>
                      </AnimatedCard>
                      <AnimatedCard delay={0.11} className="rounded-xl border border-slate-200 bg-white p-4">
                        <p className="text-[11px] font-medium text-slate-500">Completion Rate</p>
                        <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-emerald-700">
                          {metrics.completionRate}%
                        </p>
                      </AnimatedCard>
                      <AnimatedCard delay={0.14} className="rounded-xl border border-slate-200 bg-white p-4">
                        <p className="text-[11px] font-medium text-slate-500">Quiz Attempts</p>
                        <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-slate-900">
                          {metrics.totalQuizAttempts}
                        </p>
                      </AnimatedCard>
                      <AnimatedCard delay={0.17} className="rounded-xl border border-slate-200 bg-white p-4">
                        <p className="text-[11px] font-medium text-slate-500">Avg Quiz Score</p>
                        <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-amber-600">
                          {metrics.totalQuizAttempts > 0 ? `${metrics.averageQuizScore}%` : '—'}
                        </p>
                      </AnimatedCard>
                    </div>

                    {/* Actionable Attention Banner */}
                    {canManageStudents && (openReportsCount > 0 || pendingResetsCount > 0) && (
                      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                        <div className="flex items-center gap-2.5">
                          <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
                          <span>
                            Action needed: <strong>{openReportsCount}</strong> open community{' '}
                            {openReportsCount === 1 ? 'report' : 'reports'} and{' '}
                            <strong>{pendingResetsCount}</strong> pending password reset{' '}
                            {pendingResetsCount === 1 ? 'request' : 'requests'}.
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {openReportsCount > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setResourcesSubTab('moderation');
                                switchSection('resources');
                              }}
                              className="rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white hover:bg-amber-700"
                            >
                              Review Reports
                            </button>
                          )}
                          {pendingResetsCount > 0 && (
                            <button
                              type="button"
                              onClick={() => switchSection('students')}
                              className="rounded-lg bg-[#0A1124] px-3 py-1.5 font-semibold text-white hover:bg-slate-800"
                            >
                              Handle Reset Requests
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Quick Workspace Shortcuts */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {canManageCourses && (
                        <button
                          type="button"
                          onClick={() => switchSection('courses')}
                          className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 text-left hover:border-cyan-500/60 hover:shadow-xs transition-all"
                        >
                          <div>
                            <p className="text-xs font-bold text-slate-900">Manage Curriculum</p>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              Courses → Chapters → Lessons
                            </p>
                          </div>
                          <BookOpen className="h-4 w-4 text-cyan-600 shrink-0" />
                        </button>
                      )}
                      {canManageQuizzes && (
                        <button
                          type="button"
                          onClick={() => switchSection('assessments')}
                          className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 text-left hover:border-cyan-500/60 hover:shadow-xs transition-all"
                        >
                          <div>
                            <p className="text-xs font-bold text-slate-900">Quizzes & Flashcards</p>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              {metrics.totalFlashcards} flashcards · {metrics.totalQuizAttempts} attempts
                            </p>
                          </div>
                          <ClipboardCheck className="h-4 w-4 text-cyan-600 shrink-0" />
                        </button>
                      )}
                      {canManageStudents && (
                        <button
                          type="button"
                          onClick={() => switchSection('students')}
                          className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 text-left hover:border-cyan-500/60 hover:shadow-xs transition-all"
                        >
                          <div>
                            <p className="text-xs font-bold text-slate-900">Student Directory</p>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              Access controls & reset links
                            </p>
                          </div>
                          <Users className="h-4 w-4 text-cyan-600 shrink-0" />
                        </button>
                      )}
                    </div>

                    {/* Course Performance Table */}
                    <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <h2 className="text-base font-bold text-slate-900">
                            Course Performance Summary
                          </h2>
                          <p className="text-xs text-slate-500">
                            Live enrolment, completion, and quiz statistics from the database.
                          </p>
                        </div>
                        <div className="relative w-full sm:w-64">
                          <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                          <input
                            type="search"
                            aria-label="Filter course performance"
                            value={courseStatsQuery}
                            onChange={(e) => setCourseStatsQuery(e.target.value)}
                            placeholder="Filter courses..."
                            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-8 pr-3 text-xs text-slate-900 focus:border-cyan-600 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="mt-4 overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                          <thead className="bg-slate-50">
                            <tr>
                              <th className="px-4 py-3 font-semibold text-slate-700">Course Title</th>
                              <th className="px-4 py-3 font-semibold text-slate-700">Category</th>
                              <th className="px-4 py-3 font-semibold text-slate-700">Status</th>
                              <th className="px-4 py-3 text-right font-semibold text-slate-700">
                                Enrolments
                              </th>
                              <th className="px-4 py-3 text-right font-semibold text-slate-700">
                                Completions
                              </th>
                              <th className="px-4 py-3 text-right font-semibold text-slate-700">
                                Avg Quiz
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {filteredCourseStats.map((cs) => (
                              <tr key={cs.courseId} className="hover:bg-slate-50/70">
                                <td className="px-4 py-3 font-semibold text-slate-900">
                                  {cs.title}
                                </td>
                                <td className="px-4 py-3 text-slate-600">{cs.categoryName}</td>
                                <td className="px-4 py-3">
                                  <span
                                    className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold ${
                                      cs.isArchived
                                        ? 'bg-slate-100 text-slate-600'
                                        : cs.isPublished
                                          ? 'bg-emerald-50 text-emerald-700'
                                          : 'bg-amber-50 text-amber-700'
                                    }`}
                                  >
                                    {cs.isArchived
                                      ? 'Archived'
                                      : cs.isPublished
                                        ? 'Published'
                                        : 'Draft'}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-800">
                                  {cs.enrolmentsCount}
                                </td>
                                <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-800">
                                  {cs.completedCount}
                                </td>
                                <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-800">
                                  {cs.quizAttemptsCount > 0 ? `${cs.averageQuizScore}%` : '—'}
                                </td>
                              </tr>
                            ))}
                            {filteredCourseStats.length === 0 && (
                              <tr>
                                <td
                                  colSpan={6}
                                  className="px-4 py-8 text-center text-xs text-slate-500"
                                >
                                  No courses match your search filter.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. COURSE MANAGEMENT (Step-by-Step: Courses -> Chapters -> Lessons) */}
                {activeSection === 'courses' && canManageCourses && (
                  <AdminCourseWorkspace
                    categories={categories}
                    courses={courses}
                    authFetch={authFetch}
                    onRefresh={refreshAll}
                    notify={notify}
                    notifyErr={notifyErr}
                  />
                )}

                {/* 3. ASSESSMENTS (Quizzes, Flashcards, Paginated Results) */}
                {activeSection === 'assessments' && canManageQuizzes && (
                  <AdminAssessmentsWorkspace
                    courses={courses}
                    quizResultsHistory={adminData?.quizResultsHistory || []}
                    authFetch={authFetch}
                    onRefresh={refreshAll}
                    notify={notify}
                    notifyErr={notifyErr}
                  />
                )}

                {/* 4. STUDENTS MANAGEMENT */}
                {activeSection === 'students' && canManageStudents && (
                  <div className="space-y-6">
                    {/* Generated Password Reset Link Banner */}
                    {generatedResetLink && (
                      <div className="rounded-xl border border-cyan-200 bg-cyan-50/80 p-5 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <KeyRound className="h-4 w-4 text-cyan-700" />
                            <h3 className="text-sm font-bold text-slate-900">
                              One-Time Password Reset Link Ready
                            </h3>
                          </div>
                          <button
                            type="button"
                            onClick={() => setGeneratedResetLink(null)}
                            className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                          >
                            Dismiss
                          </button>
                        </div>
                        <p className="text-xs text-slate-700">
                          Generated for <strong>{generatedResetLink.userFullName}</strong> (
                          {generatedResetLink.userEmail}). Valid until{' '}
                          <span className="font-mono">
                            {new Date(generatedResetLink.expiresAt).toLocaleTimeString()}
                          </span>
                          .
                        </p>
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <input
                            type="text"
                            readOnly
                            value={generatedResetLink.resetUrl}
                            aria-label="Generated password reset link"
                            className="flex-1 rounded-lg border border-cyan-300 bg-white px-3 py-2 font-mono text-xs text-slate-800"
                          />
                          <button
                            type="button"
                            onClick={handleCopyResetLink}
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0A1124] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 shrink-0"
                          >
                            {copiedResetLink ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-400" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                Copy Link
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Pending Password Reset Requests Queue */}
                    {pendingResetRequests.length > 0 && (
                      <div className="rounded-xl border border-amber-200 bg-white p-5 sm:p-6">
                        <h2 className="text-base font-bold text-slate-900">
                          Pending Password Reset Requests ({pendingResetRequests.length})
                        </h2>
                        <p className="mt-1 text-xs text-slate-500">
                          Generate a secure 30-minute one-time reset link for students who submitted a request.
                        </p>
                        <div className="mt-4 divide-y divide-slate-100">
                          {pendingResetRequests.map((req) => (
                            <div
                              key={req.id}
                              className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                            >
                              <div>
                                <p className="font-bold text-slate-900">
                                  {req.fullName || 'CoinEdu User'}{' '}
                                  {req.username && (
                                    <span className="font-normal text-cyan-700">
                                      @{req.username}
                                    </span>
                                  )}
                                </p>
                                <p className="text-slate-500">
                                  {req.email} · Requested{' '}
                                  {new Date(req.requestedAt).toLocaleString()}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleGenerateResetLink(req.userId)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A1124] px-3 py-1.5 font-semibold text-white hover:bg-slate-800"
                              >
                                <KeyRound className="h-3.5 w-3.5 text-cyan-400" />
                                Generate Reset Link
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Registered Students Directory (Search + Status Filter + Pagination) */}
                    <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <h2 className="text-base font-bold text-slate-900">
                            Registered Students ({filteredStudents.length})
                          </h2>
                          <p className="text-xs text-slate-500">
                            Search student accounts, monitor course progress, issue reset links, or manage access.
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <div className="relative flex-1 sm:w-60 sm:flex-none">
                            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                            <input
                              type="search"
                              aria-label="Search students"
                              value={studentQuery}
                              onChange={(e) => {
                                setStudentQuery(e.target.value);
                                setStudentPage(1);
                              }}
                              placeholder="Name, email, or @username"
                              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-8 pr-3 text-xs text-slate-900 focus:border-cyan-600 focus:outline-none"
                            />
                          </div>
                          <select
                            aria-label="Filter students by status"
                            value={studentStatusFilter}
                            onChange={(e) => {
                              setStudentStatusFilter(e.target.value as any);
                              setStudentPage(1);
                            }}
                            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700"
                          >
                            <option value="ALL">All Statuses</option>
                            <option value="ACTIVE">Active Only</option>
                            <option value="SUSPENDED">Suspended Only</option>
                          </select>
                        </div>
                      </div>

                      <div className="mt-4 overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                          <thead className="bg-slate-50">
                            <tr>
                              <th className="px-4 py-3 font-semibold text-slate-700">Student</th>
                              <th className="px-4 py-3 font-semibold text-slate-700 text-right">
                                Enrolments
                              </th>
                              <th className="px-4 py-3 font-semibold text-slate-700 text-right">
                                Completed
                              </th>
                              <th className="px-4 py-3 font-semibold text-slate-700 text-right">
                                Avg Quiz
                              </th>
                              <th className="px-4 py-3 font-semibold text-slate-700">Status</th>
                              <th className="px-4 py-3 font-semibold text-slate-700 text-right">
                                Actions
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {paginatedStudents.map((stu) => (
                              <tr key={stu.id} className="hover:bg-slate-50/70">
                                <td className="px-4 py-3">
                                  <p className="font-semibold text-slate-900">
                                    {stu.fullName || 'Unnamed Student'}
                                  </p>
                                  <p className="text-[11px] text-slate-500">
                                    {stu.username ? `@${stu.username} · ` : ''}
                                    {stu.email}
                                  </p>
                                </td>
                                <td className="px-4 py-3 text-right font-mono tabular-nums">
                                  {stu.enrolmentsCount ?? 0}
                                </td>
                                <td className="px-4 py-3 text-right font-mono tabular-nums">
                                  {stu.completedCoursesCount ?? 0}
                                </td>
                                <td className="px-4 py-3 text-right font-mono tabular-nums">
                                  {stu.quizAttemptsCount > 0 ? `${stu.averageQuizScore}%` : '—'}
                                </td>
                                <td className="px-4 py-3">
                                  <span
                                    className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold ${
                                      stu.isActive
                                        ? 'bg-emerald-50 text-emerald-700'
                                        : 'bg-red-50 text-red-700'
                                    }`}
                                  >
                                    {stu.isActive ? 'Active' : 'Suspended'}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <div className="inline-flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handleGenerateResetLink(stu.id)}
                                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                                    >
                                      Reset Link
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleToggleStudentAccess(stu.id, !stu.isActive)
                                      }
                                      className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold ${
                                        stu.isActive
                                          ? 'border-red-200 text-red-700 hover:bg-red-50'
                                          : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                                      }`}
                                    >
                                      {stu.isActive ? 'Suspend' : 'Restore'}
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                            {paginatedStudents.length === 0 && (
                              <tr>
                                <td
                                  colSpan={6}
                                  className="px-4 py-10 text-center text-xs text-slate-500"
                                >
                                  No student accounts match your filter.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>

                      {/* Pagination Controls */}
                      {filteredStudents.length > STUDENTS_PER_PAGE && (
                        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-600">
                          <span className="tabular-nums">
                            Page {safeStudentPage} of {studentTotalPages} ({filteredStudents.length}{' '}
                            students)
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={safeStudentPage <= 1}
                              onClick={() => setStudentPage((p) => Math.max(1, p - 1))}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                            >
                              <ChevronLeft className="h-3.5 w-3.5" />
                              Prev
                            </button>
                            <button
                              type="button"
                              disabled={safeStudentPage >= studentTotalPages}
                              onClick={() =>
                                setStudentPage((p) => Math.min(studentTotalPages, p + 1))
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                            >
                              Next
                              <ChevronRight className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* 5. RESOURCES, EVENTS & MODERATION */}
                {activeSection === 'resources' && (canManageResources || canManageStudents) && (
                  <div className="space-y-5">
                    {canManageResources && canManageStudents && (
                      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-2">
                        <button
                          type="button"
                          onClick={() => setResourcesSubTab('content')}
                          className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                            resourcesSubTab === 'content'
                              ? 'bg-[#0A1124] text-white'
                              : 'text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          Events, Articles & Glossary
                        </button>
                        <button
                          type="button"
                          onClick={() => setResourcesSubTab('moderation')}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                            resourcesSubTab === 'moderation'
                              ? 'bg-[#0A1124] text-white'
                              : 'text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          <Flag className="h-3.5 w-3.5" />
                          <span>Community Moderation</span>
                          {openReportsCount > 0 && (
                            <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-950 tabular-nums">
                              {openReportsCount}
                            </span>
                          )}
                        </button>
                      </div>
                    )}

                    {resourcesSubTab === 'content' && canManageResources && (
                      <AdminResourcesEventsTab
                        categories={categories}
                        events={adminData?.events || []}
                        resources={adminData?.resources || []}
                        glossary={adminData?.glossary || []}
                        authFetch={authFetch}
                        onRefresh={refreshAll}
                        notify={notify}
                        notifyErr={notifyErr}
                      />
                    )}

                    {resourcesSubTab === 'moderation' && canManageStudents && (
                      <AdminModerationTab
                        reports={communityReports}
                        authFetch={authFetch}
                        onRefresh={refreshAll}
                        notify={notify}
                        notifyErr={notifyErr}
                      />
                    )}
                  </div>
                )}

                {/* 6. ADMIN & SECURITY */}
                {activeSection === 'security' && (
                  <div className="space-y-6">
                    {canManageAdmins && (
                      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                        <div className="flex flex-wrap items-center justify-between gap-4">
                          <div>
                            <h2 className="text-base font-bold text-slate-900">
                              Active Administrators ({adminsList.length})
                            </h2>
                            <p className="text-xs text-slate-500">
                              Configure granular permissions or onboard new sub-administrators.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setAddAdminOpen(true)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A1124] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                          >
                            <Plus className="h-3.5 w-3.5 text-cyan-400" />
                            Add Administrator
                          </button>
                        </div>

                        <div className="mt-5 divide-y divide-slate-100">
                          {adminsList.map((adm) => {
                            const isSelf = adm.id === user.id;
                            const isEditing = editingAdminPermsId === adm.id;
                            return (
                              <div key={adm.id} className="py-4 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <p className="text-sm font-bold text-slate-900">
                                        {adm.fullName}
                                      </p>
                                      <span
                                        className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                                          adm.roleName === 'SUPER_ADMIN'
                                            ? 'bg-amber-100 text-amber-800'
                                            : 'bg-slate-100 text-slate-700'
                                        }`}
                                      >
                                        {adm.roleName}
                                      </span>
                                    </div>
                                    <p className="text-xs text-slate-500">{adm.email}</p>
                                  </div>

                                  {adm.roleName !== 'SUPER_ADMIN' && !isSelf && (
                                    <div className="flex items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (isEditing) {
                                            setEditingAdminPermsId(null);
                                          } else {
                                            setEditingAdminPermsId(adm.id);
                                            setPermDraft({
                                              canManageCourses: Boolean(
                                                adm.permissions?.canManageCourses
                                              ),
                                              canManageQuizzes: Boolean(
                                                adm.permissions?.canManageQuizzes
                                              ),
                                              canManageStudents: Boolean(
                                                adm.permissions?.canManageStudents
                                              ),
                                              canManageAdmins: Boolean(
                                                adm.permissions?.canManageAdmins
                                              ),
                                              canManageResources: Boolean(
                                                adm.permissions?.canManageResources
                                              ),
                                            });
                                          }
                                        }}
                                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                      >
                                        <SlidersHorizontal className="h-3.5 w-3.5" />
                                        {isEditing ? 'Close' : 'Permissions'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleRevokeAdmin(adm.id)}
                                        className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                                      >
                                        Revoke
                                      </button>
                                    </div>
                                  )}
                                </div>

                                {/* Current Permission Summary */}
                                {!isEditing && adm.roleName !== 'SUPER_ADMIN' && (
                                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                                    {adm.permissions?.canManageCourses && (
                                      <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                                        Courses
                                      </span>
                                    )}
                                    {adm.permissions?.canManageQuizzes && (
                                      <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                                        Assessments
                                      </span>
                                    )}
                                    {adm.permissions?.canManageStudents && (
                                      <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                                        Students & Moderation
                                      </span>
                                    )}
                                    {adm.permissions?.canManageResources && (
                                      <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                                        Resources & Events
                                      </span>
                                    )}
                                    {adm.permissions?.canManageAdmins && (
                                      <span className="rounded bg-amber-50 px-2 py-0.5 font-medium text-amber-800">
                                        Admin Management
                                      </span>
                                    )}
                                  </div>
                                )}

                                {/* Inline Granular Permission Editor */}
                                {isEditing && (
                                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                                    <p className="text-xs font-bold text-slate-800">
                                      Update Granular Permissions
                                    </p>
                                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs text-slate-700">
                                      {(
                                        [
                                          ['canManageCourses', 'Manage Courses & Chapters'],
                                          ['canManageQuizzes', 'Manage Quizzes & Flashcards'],
                                          ['canManageStudents', 'Manage Students & Moderation'],
                                          ['canManageResources', 'Manage Resources & Events'],
                                          ['canManageAdmins', 'Manage Administrators'],
                                        ] as const
                                      ).map(([key, label]) => (
                                        <label key={key} className="flex items-center gap-2">
                                          <input
                                            type="checkbox"
                                            checked={permDraft[key]}
                                            onChange={(e) =>
                                              setPermDraft((prev) => ({
                                                ...prev,
                                                [key]: e.target.checked,
                                              }))
                                            }
                                            className="rounded border-slate-300"
                                          />
                                          <span>{label}</span>
                                        </label>
                                      ))}
                                    </div>
                                    <div className="flex items-center gap-2 pt-1">
                                      <button
                                        type="button"
                                        onClick={() => handleSaveAdminPermissions(adm.id)}
                                        className="rounded-lg bg-[#0A1124] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                                      >
                                        Save Permissions
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setEditingAdminPermsId(null)}
                                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Platform Security & Activity Logs */}
                    <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <h2 className="text-base font-bold text-slate-900">
                            Platform Security & Activity Logs
                          </h2>
                          <p className="text-xs text-slate-500">
                            Immutable audit trail of authentication, course edits, and administrative actions.
                          </p>
                        </div>
                        <div className="relative w-full sm:w-64">
                          <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                          <input
                            type="search"
                            aria-label="Search activity logs"
                            value={logQuery}
                            onChange={(e) => {
                              setLogQuery(e.target.value);
                              setLogPage(1);
                            }}
                            placeholder="Filter action, actor, or details..."
                            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-8 pr-3 text-xs text-slate-900 focus:border-cyan-600 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="mt-4 overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                          <thead className="bg-slate-50">
                            <tr>
                              <th className="px-4 py-3 font-semibold text-slate-700">Timestamp</th>
                              <th className="px-4 py-3 font-semibold text-slate-700">Action</th>
                              <th className="px-4 py-3 font-semibold text-slate-700">Actor</th>
                              <th className="px-4 py-3 font-semibold text-slate-700">Details</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {paginatedLogs.map((log) => (
                              <tr key={log.id} className="hover:bg-slate-50/70">
                                <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-slate-500 tabular-nums">
                                  {new Date(log.createdAt).toLocaleString()}
                                </td>
                                <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-800">
                                  {log.action}
                                </td>
                                <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                                  {log.actorEmail || 'system'}
                                </td>
                                <td className="px-4 py-3 text-slate-700">{log.details}</td>
                              </tr>
                            ))}
                            {paginatedLogs.length === 0 && (
                              <tr>
                                <td
                                  colSpan={4}
                                  className="px-4 py-8 text-center text-xs text-slate-500"
                                >
                                  No activity log entries match your filter.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>

                      {filteredLogs.length > LOGS_PER_PAGE && (
                        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-600">
                          <span className="tabular-nums">
                            Page {safeLogPage} of {logTotalPages} ({filteredLogs.length} entries)
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={safeLogPage <= 1}
                              onClick={() => setLogPage((p) => Math.max(1, p - 1))}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                            >
                              <ChevronLeft className="h-3.5 w-3.5" />
                              Prev
                            </button>
                            <button
                              type="button"
                              disabled={safeLogPage >= logTotalPages}
                              onClick={() => setLogPage((p) => Math.min(logTotalPages, p + 1))}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                            >
                              Next
                              <ChevronRight className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Add Administrator Slide-Over Drawer */}
      <AdminSlideOver
        open={addAdminOpen}
        title="Add New Administrator"
        subtitle="Create a sub-administrator account with scoped RBAC permissions."
        onClose={() => setAddAdminOpen(false)}
      >
        <form onSubmit={handleAddAdministrator} className="space-y-4">
          <div>
            <label htmlFor="adm-name" className="block text-xs font-semibold text-slate-700">
              Full Name
            </label>
            <input
              id="adm-name"
              type="text"
              required
              value={newAdminName}
              onChange={(e) => setNewAdminName(e.target.value)}
              placeholder="e.g., Priya Sharma"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
            />
          </div>

          <div>
            <label htmlFor="adm-email" className="block text-xs font-semibold text-slate-700">
              Work Email Address
            </label>
            <input
              id="adm-email"
              type="email"
              required
              value={newAdminEmail}
              onChange={(e) => setNewAdminEmail(e.target.value)}
              placeholder="admin@coinedu.in"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
            />
          </div>

          <div>
            <label htmlFor="adm-pass" className="block text-xs font-semibold text-slate-700">
              Initial Password (min. 8 characters)
            </label>
            <input
              id="adm-pass"
              type="password"
              required
              minLength={8}
              value={newAdminPassword}
              onChange={(e) => setNewAdminPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
            />
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
            <p className="text-xs font-bold text-slate-800">Role Permissions</p>
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={permCourses}
                onChange={(e) => setPermCourses(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Manage Courses, Chapters & Lessons</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={permQuizzes}
                onChange={(e) => setPermQuizzes(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Manage Quizzes & Flashcards</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={permStudents}
                onChange={(e) => setPermStudents(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Manage Students & Community Moderation</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={permResources}
                onChange={(e) => setPermResources(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Manage Resources, Glossary & Events</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={permAdmins}
                onChange={(e) => setPermAdmins(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Manage Other Administrators</span>
            </label>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="submit"
              className="rounded-lg bg-[#0A1124] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Create Administrator
            </button>
            <button
              type="button"
              onClick={() => setAddAdminOpen(false)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        </form>
      </AdminSlideOver>
    </div>
  );
};
