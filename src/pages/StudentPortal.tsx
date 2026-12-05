import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  Circle,
  AlertCircle,
  Award,
  ChevronLeft,
  ChevronRight,
  Download,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SectionScroller } from '../components/SectionScroller';
import { ActivitySection } from '../components/ActivitySection';
import { CommunitySection } from '../components/CommunitySection';
import { InteractiveQuizPlayer } from '../components/InteractiveQuizPlayer';
import { InteractiveFlashcardDeck } from '../components/InteractiveFlashcardDeck';
import { SafeMarkdown } from '../components/SafeMarkdown';
import { AnimatedCard, LoadingSkeleton } from '../components/MotionPrimitives';
import { validateUsername } from '../utils/usernameValidation';
import { playSoundEffect } from '../utils/soundEffects';
import type {
  Course,
  Chapter,
  LearningContent,
  Quiz,
  Flashcard,
  FlashcardMasteryStatus,
  QuizAttempt,
} from '../types/models';

// ============================================================================
// 1. PERSONAL STUDENT DASHBOARD
// ============================================================================

type StudentTab =
  | 'overview'
  | 'activity'
  | 'community'
  | 'performance'
  | 'saved'
  | 'settings';
const VALID_STUDENT_TABS: StudentTab[] = [
  'overview',
  'activity',
  'community',
  'performance',
  'saved',
  'settings',
];

export const StudentDashboardPage: React.FC = () => {
  const { user, sessionLoading, overview, authFetch, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const tabParam = searchParams.get('tab') as StudentTab | null;
  const activeTab: StudentTab =
    tabParam && VALID_STUDENT_TABS.includes(tabParam) ? tabParam : 'overview';
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState<{
    enrolledCourses: {
      enrolment: { id: string; status: string; enrolledAt: string };
      course: Course & { categoryName: string };
      progressPercentage: number;
      completedCount: number;
      totalContentCount: number;
    }[];
    quizAttempts: (QuizAttempt & { quizTitle: string; courseTitle: string })[];
    savedCourseIds: string[];
    savedResourceIds: string[];
    recommendations: (Course & { categoryName: string; recommendationReason: string })[];
  } | null>(null);

  // Profile form state
  const [profileName, setProfileName] = useState(user?.fullName || '');
  const [profileUsername, setProfileUsername] = useState(user?.username || '');
  const [usernameStatus, setUsernameStatus] = useState<{
    checking: boolean;
    available: boolean | null;
    error: string | null;
  }>({ checking: false, available: null, error: null });
  const [profileBio, setProfileBio] = useState(user?.bio || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      const res = await authFetch('/api/student/dashboard');
      if (res.status === 401) {
        navigate('/login');
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setDashboardData(data);
        if (data.user) {
          setProfileName(data.user.fullName || '');
          setProfileUsername(data.user.username || '');
          setProfileBio(data.user.bio || '');
        }
      }
    } finally {
      setLoading(false);
    }
  }, [authFetch, navigate]);

  useEffect(() => {
    if (sessionLoading) return;
    if (!user) {
      navigate('/login');
      return;
    }
    loadDashboard();
  }, [user, sessionLoading, navigate, loadDashboard]);

  // Live username availability validation in Settings tab
  useEffect(() => {
    if (activeTab !== 'settings') return;
    const trimmed = profileUsername.trim();
    if (!trimmed) {
      setUsernameStatus({ checking: false, available: null, error: null });
      return;
    }
    const local = validateUsername(trimmed);
    if (!local.valid) {
      setUsernameStatus({
        checking: false,
        available: false,
        error: local.error || 'Invalid username format.',
      });
      return;
    }
    let cancelled = false;
    setUsernameStatus({ checking: true, available: null, error: null });
    const timer = window.setTimeout(async () => {
      try {
        const res = await authFetch(
          `/api/auth/username-available?username=${encodeURIComponent(local.normalized)}`
        );
        const data = await res.json();
        if (!cancelled) {
          setUsernameStatus({
            checking: false,
            available: Boolean(data.available),
            error: data.available ? null : data.error || 'This username is already taken.',
          });
        }
      } catch {
        if (!cancelled) {
          setUsernameStatus({ checking: false, available: null, error: null });
        }
      }
    }, 280);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [profileUsername, activeTab, authFetch]);

  const handleEnrol = async (courseId: string) => {
    const res = await authFetch(`/api/student/enrol/${courseId}`, { method: 'POST' });
    if (res.ok) {
      navigate(`/student/courses/${courseId}`);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setProfileErr(null);

    if (profileUsername.trim()) {
      const check = validateUsername(profileUsername);
      if (!check.valid) {
        setProfileErr(check.error || 'Please choose a valid username.');
        return;
      }
    }

    const res = await authFetch('/api/student/profile', {
      method: 'PUT',
      body: JSON.stringify({
        fullName: profileName,
        username: profileUsername.trim() ? profileUsername.trim().replace(/^@+/, '') : undefined,
        bio: profileBio,
        currentPassword: currentPassword || undefined,
        newPassword: newPassword || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setProfileErr(data.error || 'Failed to update profile.');
      return;
    }
    if (data.user) {
      updateUser(data.user);
      setProfileUsername(data.user.username || '');
    }
    setCurrentPassword('');
    setNewPassword('');
    setProfileMsg('Profile and account settings updated.');
    playSoundEffect('success');
  };

  if (sessionLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <LoadingSkeleton variant="dashboard" label="Restoring your student session..." />
      </div>
    );
  }

  if (!user) return null;

  const enrolledCourses = dashboardData?.enrolledCourses || [];
  const quizAttempts = dashboardData?.quizAttempts || [];
  const savedCourseIds = dashboardData?.savedCourseIds || [];
  const savedResourceIds = dashboardData?.savedResourceIds || [];

  const completedCoursesCount = enrolledCourses.filter(
    (item) => item.progressPercentage === 100
  ).length;
  const avgQuizScore =
    quizAttempts.length > 0
      ? Number(
          (
            quizAttempts.reduce((acc, a) => acc + a.scorePercentage, 0) / quizAttempts.length
          ).toFixed(1)
        )
      : 0;

  const allPublicCourses = overview?.courses || [];
  const allPublicResources = overview?.resources || [];

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Student Header */}
      <section className="bg-[#0A1124] text-white py-10 border-b border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div>
            <h1 className="font-display text-2xl font-black tracking-tight sm:text-3xl">
              {user.fullName ? `Welcome, ${user.fullName}` : 'Student Learning Dashboard'}
            </h1>
            <p className="mt-1 text-xs text-slate-300">
              {user.username ? (
                <>
                  <span className="font-semibold text-cyan-400">@{user.username}</span>
                  <span className="mx-1.5 text-slate-600">·</span>
                </>
              ) : null}
              <span>{user.email}</span>
            </p>
          </div>

          {/* Summary KPI Row */}
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <AnimatedCard delay={0.02} className="rounded-xl border border-slate-800 bg-slate-900/90 p-4">
              <p className="text-xs text-slate-400">Enrolled Courses</p>
              <p className="mt-1 text-2xl font-['Arial_Black',Arial,sans-serif] font-black tabular-nums text-white">
                {enrolledCourses.length}
              </p>
            </AnimatedCard>
            <AnimatedCard delay={0.07} className="rounded-xl border border-slate-800 bg-slate-900/90 p-4">
              <p className="text-xs text-slate-400">Completed Courses</p>
              <p className="mt-1 text-2xl font-['Arial_Black',Arial,sans-serif] font-black tabular-nums text-cyan-400">
                {completedCoursesCount}
              </p>
            </AnimatedCard>
            <AnimatedCard delay={0.12} className="rounded-xl border border-slate-800 bg-slate-900/90 p-4">
              <p className="text-xs text-slate-400">Quizzes Attempted</p>
              <p className="mt-1 text-2xl font-['Arial_Black',Arial,sans-serif] font-black tabular-nums text-white">
                {quizAttempts.length}
              </p>
            </AnimatedCard>
            <AnimatedCard delay={0.17} className="rounded-xl border border-slate-800 bg-slate-900/90 p-4">
              <p className="text-xs text-slate-400">Average Quiz Score</p>
              <p className="mt-1 text-2xl font-['Arial_Black',Arial,sans-serif] font-black tabular-nums text-amber-400">
                {quizAttempts.length > 0 ? `${avgQuizScore}%` : '—'}
              </p>
            </AnimatedCard>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        {loading ? (
          <LoadingSkeleton variant="dashboard" label="Loading your personal learning progress..." />
        ) : (
          <>
            {activeTab === 'overview' && (
              <div className="space-y-10">
                {/* Enrolled Courses */}
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Enrolled Courses & Progress</h2>
                  <p className="text-xs text-slate-500">
                    Continue where you left off in your enrolled financial education courses.
                  </p>

                  {enrolledCourses.length === 0 ? (
                    <div className="mt-4 rounded-xl border border-slate-200 bg-white p-8 text-center">
                      <BookOpen className="mx-auto h-8 w-8 text-cyan-600" />
                      <h3 className="mt-2 text-base font-bold text-slate-900">
                        You have not enrolled in any courses yet
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Select any free financial education course below or open the course catalogue to begin learning.
                      </p>
                      <button
                        type="button"
                        onClick={() => navigate('/courses')}
                        className="mt-4 rounded-lg bg-[#0A1124] px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        Explore Available Courses
                      </button>
                    </div>
                  ) : (
                    <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
                      {enrolledCourses.map((item) => (
                        <div
                          key={item.enrolment.id}
                          className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between"
                        >
                          <div>
                            <div className="flex items-center justify-between text-xs text-slate-500">
                              <span className="font-semibold text-cyan-700">
                                {item.course.categoryName}
                              </span>
                              <span className="font-mono tabular-nums">
                                {item.completedCount} / {item.totalContentCount} Lessons Completed
                              </span>
                            </div>
                            <h3 className="mt-2 text-lg font-bold text-slate-900">
                              {item.course.title}
                            </h3>
                            <p className="mt-1 text-xs text-slate-600">{item.course.summary}</p>

                            <div className="mt-4">
                              <div className="flex items-center justify-between text-xs font-mono tabular-nums mb-1.5">
                                <span className="text-slate-600">Course Completion</span>
                                <span className="font-bold text-slate-900">
                                  {item.progressPercentage}%
                                </span>
                              </div>
                              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                                <div
                                  className="h-full bg-cyan-600 transition-all"
                                  style={{ width: `${item.progressPercentage}%` }}
                                />
                              </div>
                            </div>
                          </div>

                          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                            <span className="text-xs text-slate-500">
                              Status: <strong className="text-slate-800">{item.enrolment.status}</strong>
                            </span>
                            <Link
                              to={`/student/courses/${item.course.id}`}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A1124] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                            >
                              <span>
                                {item.progressPercentage > 0 ? 'Continue Course' : 'Start Course'}
                              </span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Activity: Recently Added Courses */}
                <ActivitySection className="pt-4 border-t border-slate-200/80" />

                {/* Community: Student & Admin Q&A */}
                <CommunitySection className="pt-8 border-t border-slate-200/80" />
              </div>
            )}

            {activeTab === 'activity' && <ActivitySection maxItems={12} />}

            {activeTab === 'community' && <CommunitySection />}

            {activeTab === 'performance' && (
              <div>
                <h2 className="text-xl font-bold text-slate-900">Quiz Scores & Performance History</h2>
                <p className="text-xs text-slate-500">
                  Real record of every quiz assessment you have attempted across your courses.
                </p>

                {quizAttempts.length === 0 ? (
                  <div className="mt-6 rounded-xl border border-slate-200 bg-white p-10 text-center">
                    <Award className="mx-auto h-8 w-8 text-cyan-600" />
                    <h3 className="mt-2 text-base font-bold text-slate-900">
                      No quiz attempts recorded yet
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Open any enrolled course and complete its assessment quiz to see your score history here.
                    </p>
                  </div>
                ) : (
                  <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white">
                    <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                      <thead className="bg-slate-50">
                        <tr>
                          <th className="px-4 py-3 font-semibold text-slate-700">Quiz Title</th>
                          <th className="px-4 py-3 font-semibold text-slate-700">Course</th>
                          <th className="px-4 py-3 font-semibold text-slate-700 text-right">
                            Marks Earned
                          </th>
                          <th className="px-4 py-3 font-semibold text-slate-700 text-right">
                            Score (%)
                          </th>
                          <th className="px-4 py-3 font-semibold text-slate-700 text-right">
                            Attempted Date
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {quizAttempts.map((att) => (
                          <tr key={att.id} className="hover:bg-slate-50/80">
                            <td className="px-4 py-3 font-semibold text-slate-900">
                              {att.quizTitle}
                            </td>
                            <td className="px-4 py-3 text-slate-600">{att.courseTitle}</td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-800">
                              {att.earnedMarks} / {att.totalMarks}
                            </td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums font-bold text-cyan-700">
                              {att.scorePercentage}%
                            </td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-500">
                              {new Date(att.attemptedAt).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'saved' && (
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Saved Favourite Courses</h2>
                  {savedCourseIds.length === 0 ? (
                    <div className="mt-3 rounded-xl border border-slate-200 bg-white p-6 text-xs text-slate-500">
                      No saved courses yet. Click "Save" on any course card to bookmark it here.
                    </div>
                  ) : (
                    <div className="mt-3 space-y-3">
                      {allPublicCourses
                        .filter((c) => savedCourseIds.includes(c.id))
                        .map((c) => (
                          <div
                            key={c.id}
                            className="rounded-xl border border-slate-200 bg-white p-4 flex items-center justify-between gap-4"
                          >
                            <div>
                              <p className="text-xs font-semibold text-cyan-700">{c.categoryName}</p>
                              <h3 className="text-sm font-bold text-slate-900">{c.title}</h3>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleEnrol(c.id)}
                              className="rounded-lg bg-[#0A1124] px-3.5 py-2 text-xs font-semibold text-white shrink-0"
                            >
                              Open Course
                            </button>
                          </div>
                        ))}
                    </div>
                  )}
                </div>

                <div>
                  <h2 className="text-lg font-bold text-slate-900">Saved Educational Resources</h2>
                  {savedResourceIds.length === 0 ? (
                    <div className="mt-3 rounded-xl border border-slate-200 bg-white p-6 text-xs text-slate-500">
                      No saved articles yet. Click "Save Resource" while reading any article in the Resources section.
                    </div>
                  ) : (
                    <div className="mt-3 space-y-3">
                      {allPublicResources
                        .filter((r) => savedResourceIds.includes(r.id))
                        .map((r) => (
                          <div
                            key={r.id}
                            className="rounded-xl border border-slate-200 bg-white p-4 flex items-center justify-between gap-4"
                          >
                            <div>
                              <p className="text-xs font-semibold text-cyan-700">{r.type}</p>
                              <h3 className="text-sm font-bold text-slate-900">{r.title}</h3>
                            </div>
                            <Link
                              to={`/resources?article=${r.id}`}
                              className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 shrink-0"
                            >
                              Read Guide
                            </Link>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'settings' && (
              <div className="max-w-xl rounded-xl border border-slate-200 bg-white p-6">
                <h2 className="text-lg font-bold text-slate-900">
                  Personal Profile & Account Settings
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Manage your student profile information and update your account password.
                </p>

                {profileMsg && (
                  <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
                    {profileMsg}
                  </div>
                )}
                {profileErr && (
                  <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                    {profileErr}
                  </div>
                )}

                <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
                  <div>
                    <label htmlFor="prof-name" className="block text-xs font-semibold text-slate-700">
                      Full Name
                    </label>
                    <input
                      id="prof-name"
                      type="text"
                      required
                      minLength={2}
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-cyan-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="prof-username" className="block text-xs font-semibold text-slate-700">
                      Public Community Username
                    </label>
                    <div className="relative mt-1.5">
                      <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-semibold text-slate-400">
                        @
                      </span>
                      <input
                        id="prof-username"
                        type="text"
                        minLength={3}
                        maxLength={24}
                        value={profileUsername}
                        onChange={(e) => setProfileUsername(e.target.value.replace(/^@+/, ''))}
                        placeholder="your_username"
                        className="w-full rounded-lg border border-slate-300 py-2 pl-8 pr-3.5 text-sm focus:border-cyan-600 focus:outline-none"
                      />
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      3–24 characters (lowercase letters, numbers, underscores). Displayed publicly in Community discussions.
                    </p>
                    {usernameStatus.checking && (
                      <p className="mt-1 text-xs text-slate-500">Checking availability...</p>
                    )}
                    {!usernameStatus.checking && usernameStatus.available === true && (
                      <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        @{validateUsername(profileUsername).normalized} is available
                      </p>
                    )}
                    {!usernameStatus.checking && usernameStatus.error && (
                      <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-red-600">
                        <AlertCircle className="h-3.5 w-3.5" />
                        {usernameStatus.error}
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="prof-bio" className="block text-xs font-semibold text-slate-700">
                      Learning Goals / Bio
                    </label>
                    <textarea
                      id="prof-bio"
                      rows={3}
                      value={profileBio}
                      onChange={(e) => setProfileBio(e.target.value)}
                      placeholder="Your personal financial learning focus..."
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-cyan-600 focus:outline-none"
                    />
                  </div>

                  <div className="pt-3 border-t border-slate-100">
                    <p className="text-xs font-semibold text-slate-800">
                      Optional Password Change
                    </p>
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="prof-cur-pass" className="block text-xs text-slate-600">
                          Current Password
                        </label>
                        <input
                          id="prof-cur-pass"
                          type="password"
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="prof-new-pass" className="block text-xs text-slate-600">
                          New Password (min 8 chars)
                        </label>
                        <input
                          id="prof-new-pass"
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 flex items-center justify-between">
                    <button
                      type="submit"
                      className="rounded-lg bg-[#0A1124] px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      Save Account Settings
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await logout();
                        navigate('/');
                      }}
                      className="rounded-lg border border-red-200 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      Log Out of Account
                    </button>
                  </div>
                </form>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 2. INTERACTIVE COURSE PLAYER (Courses -> Chapters -> Content + Quizzes + Flashcards)
// ============================================================================

export const CoursePlayerPage: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const { user, sessionLoading, authFetch } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [playerData, setPlayerData] = useState<{
    course: Course & { categoryName: string };
    chapters: (Chapter & { contents: LearningContent[] })[];
    completedContentIds: string[];
    progressPercentage: number;
    quizzes: Quiz[];
    flashcards: Flashcard[];
    flashcardMastery?: Record<string, FlashcardMasteryStatus>;
    quizAttempts: QuizAttempt[];
  } | null>(null);

  const [viewMode, setViewMode] = useState<'lesson' | 'quiz' | 'flashcards'>('lesson');
  const [activeContentId, setActiveContentId] = useState<string>('');
  const [togglingProgress, setTogglingProgress] = useState(false);
  const [activeQuizId, setActiveQuizId] = useState<string>('');

  const loadCoursePlayer = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const res = await authFetch(`/api/student/courses/${courseId}/player`);
      if (res.status === 401) {
        navigate(`/login?redirect=/student/courses/${courseId}`);
        return;
      }
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setPlayerData(null);
        setLoadError(errData.error || 'This course could not be found or is no longer available.');
        return;
      }
      const data = await res.json();
      setPlayerData(data);

      const firstContent = data.chapters?.[0]?.contents?.[0];
      if (firstContent) {
        setActiveContentId((prev) => prev || firstContent.id);
      }
      if (data.quizzes?.[0]) {
        setActiveQuizId((prev) => prev || data.quizzes[0].id);
      }
    } catch {
      setPlayerData(null);
      setLoadError('Unable to load this course right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [authFetch, courseId, navigate]);

  useEffect(() => {
    setActiveContentId('');
    setActiveQuizId('');
  }, [courseId]);

  useEffect(() => {
    if (sessionLoading) return;
    if (!user) {
      navigate(`/login?redirect=/student/courses/${courseId}`);
      return;
    }
    loadCoursePlayer();
  }, [user, sessionLoading, courseId, navigate, loadCoursePlayer]);

  if (sessionLoading || loading) {
    return <LoadingSkeleton variant="course" label="Loading CoinEdu course player..." />;
  }

  if (!user) return null;

  if (loadError || !playerData) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
          <AlertCircle className="mx-auto h-10 w-10 text-amber-500" />
          <h1 className="mt-4 text-xl font-bold text-slate-900">Course Unavailable</h1>
          <p className="mt-2 text-sm text-slate-600">
            {loadError || 'This course could not be found.'}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/student"
              className="rounded-lg bg-[#0A1124] px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Back to Student Dashboard
            </Link>
            <Link
              to="/courses"
              className="rounded-lg border border-slate-300 px-5 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              Browse Course Catalogue
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const {
    course,
    chapters,
    completedContentIds,
    progressPercentage,
    quizzes,
    flashcards,
    flashcardMastery = {},
  } = playerData;

  const flatContents: { chapterTitle: string; content: LearningContent }[] = [];
  chapters.forEach((ch) => {
    ch.contents.forEach((cnt) => {
      flatContents.push({ chapterTitle: ch.title, content: cnt });
    });
  });

  const currentIdx = Math.max(
    0,
    flatContents.findIndex((item) => item.content.id === activeContentId)
  );
  const currentLesson = flatContents[currentIdx];
  const isCurrentCompleted = currentLesson
    ? completedContentIds.includes(currentLesson.content.id)
    : false;

  const handleToggleCompleted = async () => {
    if (!currentLesson) return;
    try {
      setTogglingProgress(true);
      const res = await authFetch('/api/student/progress/toggle', {
        method: 'POST',
        body: JSON.stringify({
          courseId: course.id,
          contentId: currentLesson.content.id,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setPlayerData((prev) =>
          prev
            ? {
                ...prev,
                completedContentIds: data.completedContentIds,
                progressPercentage: data.progressPercentage,
              }
            : null
        );
        if (data.completed) {
          playSoundEffect(data.progressPercentage === 100 ? 'achievement' : 'chapterComplete');
        }
      }
    } finally {
      setTogglingProgress(false);
    }
  };

  const handleDownloadNotes = (content: LearningContent) => {
    const blob = new Blob(
      [
        `${course.title} — ${content.title}\nType: ${content.contentType}\n\n${content.bodyText}\n\nNotes: ${content.resourceNotes}`,
      ],
      { type: 'text/plain;charset=utf-8' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${content.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeQuiz = quizzes.find((q) => q.id === activeQuizId) || quizzes[0];

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Course Player Top Bar */}
      <div className="bg-[#0A1124] text-white border-b border-slate-800 py-5">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link
              to="/student"
              className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-400 hover:underline"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Back to Student Dashboard</span>
            </Link>
            <h1 className="mt-1 text-xl font-bold sm:text-2xl">{course.title}</h1>
            <p className="text-xs text-slate-300">
              {course.categoryName} · {chapters.length} Chapters · {flatContents.length} Learning Items
            </p>
          </div>

          {/* Progress Indicator */}
          <div className="w-full sm:w-64 bg-slate-900 border border-slate-800 rounded-xl p-3">
            <div className="flex items-center justify-between text-xs font-mono tabular-nums mb-1.5">
              <span className="text-slate-300">Course Progress</span>
              <span className="font-bold text-cyan-400">{progressPercentage}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-cyan-400 transition-all"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Course Player Split Workspace */}
      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Column: Chapter Navigation & Assessment Switcher (4 cols) */}
          <aside className="lg:col-span-4 space-y-6">
            {/* Mode Switcher */}
            <SectionScroller
              items={[
                { id: 'lesson' as const, label: 'Lessons' },
                { id: 'quiz' as const, label: 'Quizzes' },
                { id: 'flashcards' as const, label: 'Flashcards' },
              ]}
              activeId={viewMode}
              onChange={(nextMode) => setViewMode(nextMode)}
              prevAriaLabel="Previous study mode"
              nextAriaLabel="Next study mode"
              className="max-w-none"
            />

            {/* Chapter & Content Navigation Tree */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
              <h2 className="text-xs font-bold tracking-wider text-slate-500">
                Course Chapters & Content
              </h2>
              {chapters.map((ch) => (
                <div key={ch.id} className="space-y-1.5">
                  <p className="text-xs font-bold text-slate-900 px-2 py-1 bg-slate-50 rounded">
                    {ch.title}
                  </p>
                  <ul className="space-y-1">
                    {ch.contents.map((cnt) => {
                      const active = viewMode === 'lesson' && cnt.id === currentLesson?.content.id;
                      const done = completedContentIds.includes(cnt.id);
                      return (
                        <li key={cnt.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveContentId(cnt.id);
                              setViewMode('lesson');
                            }}
                            className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                              active
                                ? 'bg-cyan-50 text-cyan-950 font-semibold border border-cyan-500/30'
                                : 'text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {done ? (
                                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                              ) : (
                                <Circle className="h-4 w-4 text-slate-300 shrink-0" />
                              )}
                              <span className="truncate">{cnt.title}</span>
                            </div>
                            <span className="text-[10px] font-mono text-slate-400 shrink-0">
                              {cnt.contentType}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </aside>

          {/* Right Column: Content Viewer / Quiz Player / Flashcard Deck (8 cols) */}
          <div className="lg:col-span-8">
            {viewMode === 'lesson' && currentLesson && (
              <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-cyan-700">
                        {currentLesson.chapterTitle}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{currentLesson.content.contentType}</span>
                      <span aria-hidden="true">·</span>
                      <span>{currentLesson.content.durationMinutes} min</span>
                    </div>
                    <h2 className="mt-1 text-2xl font-bold text-slate-900">
                      {currentLesson.content.title}
                    </h2>
                  </div>

                  {/* Mark-as-completed functionality */}
                  <button
                    type="button"
                    disabled={togglingProgress}
                    onClick={handleToggleCompleted}
                    className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      isCurrentCompleted
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : 'bg-[#0A1124] text-white hover:bg-slate-800'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{isCurrentCompleted ? 'Completed' : 'Mark as Completed'}</span>
                  </button>
                </div>

                {/* Video Player when contentType === 'VIDEO' */}
                {currentLesson.content.contentType === 'VIDEO' && (
                  <div className="rounded-xl overflow-hidden bg-slate-950 border border-slate-800">
                    {currentLesson.content.mediaUrl ? (
                      <video
                        controls
                        className="w-full max-h-96 bg-black"
                        src={currentLesson.content.mediaUrl}
                      >
                        Your browser does not support embedded HTML5 video.
                      </video>
                    ) : (
                      <div className="p-8 text-center space-y-1.5">
                        <p className="text-xs font-semibold text-cyan-400">
                          Optional Video Lesson Media
                        </p>
                        <p className="text-xs text-slate-300">
                          No video file has been attached to this lesson yet. Study the structured written lesson notes below.
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* PDF / Presentation / Resource Action Bar */}
                {(currentLesson.content.contentType === 'PDF' ||
                  currentLesson.content.contentType === 'PRESENTATION' ||
                  currentLesson.content.contentType === 'RESOURCE') && (
                  <div className="flex items-center justify-between rounded-lg border border-cyan-500/30 bg-cyan-50/50 px-4 py-3 text-xs">
                    <span className="font-medium text-slate-800">
                      {currentLesson.content.contentType} Study Material — Downloadable Reference
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDownloadNotes(currentLesson.content)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A1124] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download Study Sheet</span>
                    </button>
                  </div>
                )}

                {/* Main Lesson Body */}
                <SafeMarkdown content={currentLesson.content.bodyText} />

                {currentLesson.content.resourceNotes && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
                    <strong className="text-slate-900">Practical Study Note:</strong>{' '}
                    {currentLesson.content.resourceNotes}
                  </div>
                )}

                {/* Previous & Next Content Navigation */}
                <div className="pt-6 border-t border-slate-100 flex items-center justify-between gap-4">
                  <button
                    type="button"
                    disabled={currentIdx === 0}
                    onClick={() =>
                      setActiveContentId(flatContents[Math.max(0, currentIdx - 1)].content.id)
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40 hover:bg-slate-50"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>Previous Lesson</span>
                  </button>

                  {currentIdx < flatContents.length - 1 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setActiveContentId(flatContents[currentIdx + 1].content.id)
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
                    >
                      <span>Next Lesson</span>
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setViewMode('quiz')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
                    >
                      <span>Proceed to Course Quiz</span>
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Quiz Mode */}
            {viewMode === 'quiz' && (
              <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs space-y-6">
                {quizzes.length > 1 && (
                  <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 pb-3">
                    {quizzes.map((q) => (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setActiveQuizId(q.id)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                          q.id === activeQuiz?.id
                            ? 'bg-[#0A1124] text-white'
                            : 'border border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {q.title}
                      </button>
                    ))}
                  </div>
                )}
                {!activeQuiz ? (
                  <p className="text-sm text-slate-600">No quiz configured for this course yet.</p>
                ) : (
                  <InteractiveQuizPlayer
                    quiz={activeQuiz}
                    authFetch={authFetch}
                    onAttemptCompleted={(attempt) =>
                      setPlayerData((prev) =>
                        prev
                          ? { ...prev, quizAttempts: [attempt, ...prev.quizAttempts] }
                          : null
                      )
                    }
                  />
                )}
              </div>
            )}

            {/* Flashcards Mode */}
            {viewMode === 'flashcards' && (
              <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
                <InteractiveFlashcardDeck
                  courseTitle={course.title}
                  flashcards={flashcards}
                  initialMastery={flashcardMastery}
                  authFetch={authFetch}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
