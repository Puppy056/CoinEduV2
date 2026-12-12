import React, { useState, useEffect, useCallback, useMemo } from 'react';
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
  Flame,
  Coins,
  Zap,
  Trophy,
  Shield,
  Target,
  Sparkles,
  Bookmark,
  Layers,
  FileText,
  PlayCircle,
  Settings,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { InteractiveQuizPlayer } from '../components/InteractiveQuizPlayer';
import { InteractiveFlashcardDeck } from '../components/InteractiveFlashcardDeck';
import { SafeMarkdown } from '../components/SafeMarkdown';
import { ReadAloudBar } from '../components/ReadAloudBar';
import { SoundSettingsPanel } from '../components/SoundSettingsPanel';
import {
  StudentDestinationNav,
  type StudentDestination,
} from '../components/StudentBottomNav';
import { StudentPlayHub } from '../components/StudentPlayHub';
import {
  StudentExploreHub,
  type ExploreCategory,
} from '../components/StudentExploreHub';
import { LoadingSkeleton } from '../components/MotionPrimitives';
import { validateUsername } from '../utils/usernameValidation';
import { playSoundEffect } from '../utils/soundEffects';
import {
  loadStudentGamification,
  saveStudentGamification,
  getDailyChallengeForDate,
  getLocalDateKey,
  getEffectiveStreak,
  completeDailyChallengeRecord,
  completePlayChallengeRecord,
  recordLearningActivity,
  computeTotalCoins,
  computeLevelInfo,
  computeStudentAchievements,
  type StudentGamificationRecord,
  type FinancialPlayChallenge,
  type StudentAchievement,
} from '../utils/studentGamification';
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
// HELPERS: TAB RESOLUTION & ACHIEVEMENT ICONS
// ============================================================================

type ProfileSection = 'badges' | 'scores' | 'saved' | 'account';

function resolveTabParam(rawTab: string | null): {
  destination: StudentDestination;
  exploreCategory: ExploreCategory;
  profileSection: ProfileSection;
} {
  switch (rawTab) {
    case 'learn':
      return { destination: 'learn', exploreCategory: 'calculators', profileSection: 'badges' };
    case 'play':
      return { destination: 'play', exploreCategory: 'calculators', profileSection: 'badges' };
    case 'explore':
      return { destination: 'explore', exploreCategory: 'calculators', profileSection: 'badges' };
    case 'community':
      return { destination: 'explore', exploreCategory: 'community', profileSection: 'badges' };
    case 'activity':
      return { destination: 'explore', exploreCategory: 'events', profileSection: 'badges' };
    case 'profile':
      return { destination: 'profile', exploreCategory: 'calculators', profileSection: 'badges' };
    case 'performance':
      return { destination: 'profile', exploreCategory: 'calculators', profileSection: 'scores' };
    case 'saved':
      return { destination: 'profile', exploreCategory: 'calculators', profileSection: 'saved' };
    case 'settings':
      return { destination: 'profile', exploreCategory: 'calculators', profileSection: 'account' };
    case 'home':
    case 'overview':
    default:
      return { destination: 'home', exploreCategory: 'calculators', profileSection: 'badges' };
  }
}

function AchievementIcon({
  iconKey,
  className = 'h-4 w-4',
}: {
  iconKey: StudentAchievement['iconKey'];
  className?: string;
}) {
  switch (iconKey) {
    case 'flame':
      return <Flame className={className} />;
    case 'coins':
      return <Coins className={className} />;
    case 'trophy':
      return <Trophy className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'book':
      return <BookOpen className={className} />;
    case 'target':
      return <Target className={className} />;
    case 'award':
      return <Award className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}

// ============================================================================
// 1. REDESIGNED STUDENT DASHBOARD (Home · Learn · Play · Explore · Profile)
// ============================================================================

export const StudentDashboardPage: React.FC = () => {
  const { user, sessionLoading, overview, authFetch, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const resolved = resolveTabParam(searchParams.get('tab'));
  const activeDestination = resolved.destination;
  const [profileSection, setProfileSection] = useState<ProfileSection>(resolved.profileSection);
  const [learnCategoryFilter, setLearnCategoryFilter] = useState<string>('ALL');
  const [enrollingId, setEnrollingId] = useState<string | null>(null);

  useEffect(() => {
    setProfileSection(resolved.profileSection);
  }, [resolved.profileSection]);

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

  const [gamification, setGamification] = useState<StudentGamificationRecord>(() =>
    loadStudentGamification(user?.id || '')
  );

  useEffect(() => {
    if (user?.id) {
      setGamification(loadStudentGamification(user.id));
    }
  }, [user?.id]);

  // Profile form state (preserved)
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

  // Live username availability check in Profile -> Account
  useEffect(() => {
    if (activeDestination !== 'profile' || profileSection !== 'account') return;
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
    if (user?.username && local.normalized === user.username.toLowerCase()) {
      setUsernameStatus({ checking: false, available: true, error: null });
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
  }, [profileUsername, activeDestination, profileSection, user?.username, authFetch]);

  const handleSelectDestination = (dest: StudentDestination) => {
    setSearchParams({ tab: dest });
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleEnrol = async (courseId: string) => {
    try {
      setEnrollingId(courseId);
      const res = await authFetch(`/api/student/enrol/${courseId}`, { method: 'POST' });
      if (res.ok) {
        playSoundEffect('openActivity');
        navigate(`/student/courses/${courseId}`);
      }
    } finally {
      setEnrollingId(null);
    }
  };

  const handleToggleSaveCourse = async (courseId: string) => {
    const res = await authFetch(`/api/student/saved-courses/${courseId}`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setDashboardData((prev) =>
        prev ? { ...prev, savedCourseIds: data.savedCourseIds || [] } : prev
      );
      playSoundEffect('completeAction');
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
    playSoundEffect('completeAction');
  };

  const enrolledCourses = dashboardData?.enrolledCourses || [];
  const quizAttempts = dashboardData?.quizAttempts || [];
  const savedCourseIds = dashboardData?.savedCourseIds || [];
  const savedResourceIds = dashboardData?.savedResourceIds || [];
  const recommendations = dashboardData?.recommendations || [];

  const allPublicCourses = overview?.courses || [];
  const allCategories = overview?.categories || [];
  const allPublicResources = overview?.resources || [];
  const allGlossary = overview?.glossary || [];
  const allEvents = overview?.events || [];

  const dailyChallenge = useMemo(() => getDailyChallengeForDate(), []);
  const todayKey = getLocalDateKey();
  const dailyCompletedToday = gamification.completedDailyDates.includes(todayKey);
  const activeStreak = getEffectiveStreak(gamification);

  const completedLessonsCount = enrolledCourses.reduce((sum, c) => sum + c.completedCount, 0);
  const completedCoursesCount = enrolledCourses.filter((c) => c.progressPercentage === 100).length;
  const passedQuizzesCount = quizAttempts.filter((a) => a.scorePercentage >= 60).length;
  const bestQuizScore =
    quizAttempts.length > 0 ? Math.max(...quizAttempts.map((a) => a.scorePercentage)) : 0;

  const gamificationMetrics = useMemo(
    () => ({
      completedLessonsCount,
      completedCoursesCount,
      enrolledCoursesCount: enrolledCourses.length,
      passedQuizzesCount,
      totalQuizAttempts: quizAttempts.length,
      bestQuizScore,
    }),
    [
      completedLessonsCount,
      completedCoursesCount,
      enrolledCourses.length,
      passedQuizzesCount,
      quizAttempts.length,
      bestQuizScore,
    ]
  );

  const totalCoins = computeTotalCoins(gamificationMetrics, gamification);
  const levelInfo = computeLevelInfo(totalCoins);
  const achievements = computeStudentAchievements(gamificationMetrics, gamification);
  const unlockedAchievements = achievements.filter((a) => a.unlocked);

  const handleCompleteDaily = () => {
    if (!user?.id) return;
    const prevLevel = computeLevelInfo(totalCoins).level;
    const result = completeDailyChallengeRecord(gamification, dailyChallenge.coinReward);
    if (result.newlyCompleted) {
      saveStudentGamification(user.id, result.next);
      setGamification(result.next);
      const nextCoins = computeTotalCoins(gamificationMetrics, result.next);
      const nextLevel = computeLevelInfo(nextCoins).level;
      if (nextLevel > prevLevel) {
        playSoundEffect('levelUp');
      } else if (result.streakIncreased) {
        playSoundEffect('maintainStreak');
      } else {
        playSoundEffect('earnCoins');
      }
    }
  };

  const handleCompletePlayChallenge = (challenge: FinancialPlayChallenge) => {
    if (!user?.id) return;
    const prevLevel = computeLevelInfo(totalCoins).level;
    const result = completePlayChallengeRecord(gamification, challenge.id, challenge.coinReward);
    saveStudentGamification(user.id, result.next);
    setGamification(result.next);
    if (result.newlyCompleted) {
      const nextCoins = computeTotalCoins(gamificationMetrics, result.next);
      if (computeLevelInfo(nextCoins).level > prevLevel) {
        playSoundEffect('levelUp');
      } else {
        playSoundEffect('earnCoins');
      }
    }
  };

  if (sessionLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <LoadingSkeleton variant="dashboard" label="Restoring your student session..." />
      </div>
    );
  }

  if (!user) return null;

  const firstName = (user.fullName || user.username || 'Learner').trim().split(/\s+/)[0];

  // Pick the most relevant course to continue (in-progress first, then any enrolled)
  const continueCourse =
    enrolledCourses.find((c) => c.progressPercentage > 0 && c.progressPercentage < 100) ||
    enrolledCourses.find((c) => c.progressPercentage < 100) ||
    enrolledCourses[0] ||
    null;

  const enrolledCourseIdSet = new Set(enrolledCourses.map((c) => c.course.id));
  const filteredCatalogueCourses = allPublicCourses.filter(
    (c) => learnCategoryFilter === 'ALL' || c.categoryId === learnCategoryFilter
  );

  const recommendedCourse =
    recommendations[0] || allPublicCourses.find((c) => !enrolledCourseIdSet.has(c.id)) || null;

  return (
    <div className="min-h-screen bg-slate-50 pb-24 md:pb-16">
      {/* Compact Brand Student Header */}
      <section className="border-b border-slate-800 bg-[#0A1124] py-6 sm:py-7 text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-cyan-400">
              Level {levelInfo.level} · {levelInfo.title}
            </p>
            <h1 className="mt-0.5 font-display text-2xl font-bold tracking-tight sm:text-3xl truncate">
              Hey, {firstName}
            </h1>
          </div>

          {/* Crisp, uncluttered status metrics (Coins + Streak) */}
          <div className="flex flex-wrap items-center gap-3 sm:gap-5">
            <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2">
              <Flame
                className={`h-4 w-4 ${activeStreak > 0 ? 'text-amber-400' : 'text-slate-500'}`}
              />
              <div>
                <p className="font-mono text-sm font-bold tabular-nums leading-none text-white">
                  {activeStreak} {activeStreak === 1 ? 'day' : 'days'}
                </p>
                <p className="mt-0.5 text-[10px] text-slate-400">Streak</p>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2">
              <Coins className="h-4 w-4 text-amber-400" />
              <div>
                <p className="font-mono text-sm font-bold tabular-nums leading-none text-amber-300">
                  {totalCoins}
                </p>
                <p className="mt-0.5 text-[10px] text-slate-400">Coins</p>
              </div>
            </div>

            <div className="hidden sm:block w-36">
              <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-300 mb-1">
                <span>Lvl {levelInfo.level}</span>
                <span>{levelInfo.progressPercent}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-cyan-400 transition-all duration-300"
                  style={{ width: `${levelInfo.progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5-Destination Navigation (Desktop top tabs + Mobile bottom bar) */}
      <StudentDestinationNav active={activeDestination} onChange={handleSelectDestination} />

      <div className="mx-auto max-w-7xl px-4 pt-7 sm:px-6 lg:px-8">
        {loading ? (
          <LoadingSkeleton variant="dashboard" label="Loading your learning workspace..." />
        ) : (
          <>
            {/* ============================================================
                DESTINATION 1: HOME
               ============================================================ */}
            {activeDestination === 'home' && (
              <div className="space-y-8">
                {/* Primary Focal Pair: Continue Learning + Daily Challenge */}
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                  {/* Continue Learning (High Visual Prominence) */}
                  <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs flex flex-col justify-between gap-5">
                    {continueCourse ? (
                      <>
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-3 text-xs">
                            <span className="font-semibold text-cyan-700 min-w-0 truncate">
                              Continue Learning · {continueCourse.course.categoryName}
                            </span>
                            <span className="font-mono tabular-nums text-slate-500 whitespace-nowrap shrink-0">
                              {continueCourse.completedCount} / {continueCourse.totalContentCount} lessons
                            </span>
                          </div>
                          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                            {continueCourse.course.title}
                          </h2>
                          <p className="text-sm text-slate-600 leading-relaxed">
                            {continueCourse.course.summary}
                          </p>
                          <div className="pt-1">
                            <div className="flex items-center justify-between text-xs font-mono tabular-nums mb-1.5">
                              <span className="text-slate-600">Progress</span>
                              <span className="font-bold text-slate-900">
                                {continueCourse.progressPercentage}%
                              </span>
                            </div>
                            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full bg-cyan-500 transition-all duration-300"
                                style={{ width: `${continueCourse.progressPercentage}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                          <Link
                            to={`/student/courses/${continueCourse.course.id}`}
                            onClick={() => playSoundEffect('openActivity')}
                            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0A1124] px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors"
                          >
                            <PlayCircle className="h-4 w-4 text-cyan-400" />
                            <span>
                              {continueCourse.progressPercentage > 0
                                ? 'Resume Lesson'
                                : 'Start First Lesson'}
                            </span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleSelectDestination('learn')}
                            className="text-xs font-semibold text-cyan-700 hover:underline"
                          >
                            All {enrolledCourses.length} Enrolled Courses →
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="space-y-2.5">
                          <p className="text-xs font-semibold text-cyan-700">Start Your Journey</p>
                          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                            Pick Your First Financial Skill
                          </h2>
                          <p className="text-sm text-slate-600 leading-relaxed">
                            Master real-world money habits—budgeting, investing, credit, and scam defense—in short, clear lessons with built-in audio reading.
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 pt-2">
                          <button
                            type="button"
                            onClick={() => handleSelectDestination('learn')}
                            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0A1124] px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors"
                          >
                            <BookOpen className="h-4 w-4 text-cyan-400" />
                            <span>Browse Free Courses</span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Daily Challenge Spotlight (High Visual Prominence) */}
                  <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#0A1124] p-6 text-white flex flex-col justify-between gap-5">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-amber-300">
                          <Zap className="h-4 w-4" />
                          <span>Daily Challenge</span>
                        </span>
                        <span className="font-mono tabular-nums font-bold text-cyan-300">
                          +{dailyChallenge.coinReward} Coins
                        </span>
                      </div>
                      <h2 className="font-display text-xl font-bold text-white">
                        {dailyChallenge.topic}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed line-clamp-3">
                        {dailyChallenge.prompt}
                      </p>
                    </div>

                    <div className="border-t border-slate-800 pt-4 flex items-center justify-between gap-3">
                      {dailyCompletedToday ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Completed today</span>
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">Takes ~1 minute</span>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          playSoundEffect('openActivity');
                          handleSelectDestination('play');
                        }}
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400 transition-colors shrink-0"
                      >
                        <span>{dailyCompletedToday ? 'Open Play Hub' : 'Solve Today’s Check'}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Progress Snapshot + Recently Unlocked Achievements */}
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                  {/* Achievements Strip */}
                  <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="font-display text-lg font-bold text-slate-900">
                          Achievements &amp; Milestones
                        </h2>
                        <p className="text-xs text-slate-500">
                          {unlockedAchievements.length} of {achievements.length} unlocked through real learning progress.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSelectDestination('profile')}
                        className="text-xs font-semibold text-cyan-700 hover:underline shrink-0"
                      >
                        View all →
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {(unlockedAchievements.length > 0
                        ? unlockedAchievements.slice(0, 4)
                        : achievements.slice(0, 4)
                      ).map((ach) => (
                        <div
                          key={ach.id}
                          className={`flex items-start gap-3 rounded-xl border p-3.5 ${
                            ach.unlocked
                              ? 'border-amber-200 bg-amber-50/40'
                              : 'border-slate-200 bg-slate-50/60 opacity-80'
                          }`}
                        >
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                              ach.unlocked
                                ? 'bg-[#0A1124] text-amber-400'
                                : 'bg-slate-200 text-slate-500'
                            }`}
                          >
                            <AchievementIcon iconKey={ach.iconKey} />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900">{ach.title}</p>
                            <p className="mt-0.5 text-[11px] text-slate-600 leading-snug">
                              {ach.description}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Recommended Next Activity */}
                  <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <p className="text-xs font-semibold text-cyan-700">Recommended Next Step</p>
                      {recommendedCourse ? (
                        <>
                          <h2 className="font-display text-lg font-bold text-slate-900">
                            {recommendedCourse.title}
                          </h2>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {recommendedCourse.summary}
                          </p>
                        </>
                      ) : (
                        <>
                          <h2 className="font-display text-lg font-bold text-slate-900">
                            Try a 2-Minute Financial Decision Challenge
                          </h2>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            Practice handling stipends, spotting scams, and comparing EMI vs. saving in the Play hub.
                          </p>
                        </>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-4">
                      {recommendedCourse ? (
                        <button
                          type="button"
                          disabled={enrollingId === recommendedCourse.id}
                          onClick={() => handleEnrol(recommendedCourse.id)}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0A1124] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
                        >
                          <span>
                            {enrollingId === recommendedCourse.id
                              ? 'Opening...'
                              : 'Start This Course'}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 text-cyan-400" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleSelectDestination('play')}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0A1124] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
                        >
                          <span>Go to Play Hub</span>
                          <ArrowRight className="h-3.5 w-3.5 text-cyan-400" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleSelectDestination('explore')}
                        className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                      >
                        Explore Calculators
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ============================================================
                DESTINATION 2: LEARN (Structured Courses -> Chapters -> Lessons)
               ============================================================ */}
            {activeDestination === 'learn' && (
              <div className="space-y-10">
                {/* Enrolled Courses */}
                <section className="space-y-4">
                  <div className="flex flex-wrap items-end justify-between gap-2">
                    <div>
                      <h2 className="font-display text-xl font-bold text-slate-900">
                        Your Active Courses
                      </h2>
                      <p className="text-xs text-slate-500">
                        Select any course to open its chapters, lessons, Read Aloud player, quizzes, and flashcards.
                      </p>
                    </div>
                    <span className="font-mono tabular-nums text-xs font-semibold text-slate-600">
                      {completedCoursesCount} / {enrolledCourses.length} Completed
                    </span>
                  </div>

                  {enrolledCourses.length === 0 ? (
                    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
                      <BookOpen className="mx-auto h-8 w-8 text-cyan-600" />
                      <h3 className="mt-2 text-base font-bold text-slate-900">
                        No courses started yet
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Choose any free financial track below to begin your first chapter.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                      {enrolledCourses.map((item) => (
                        <div
                          key={item.enrolment.id}
                          className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between gap-5 hover:border-cyan-500/50 transition-colors"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                              <span className="font-semibold text-cyan-700">
                                {item.course.categoryName}
                              </span>
                              <span className="font-mono tabular-nums">
                                {item.completedCount} / {item.totalContentCount} lessons
                              </span>
                            </div>
                            <h3 className="mt-2 font-display text-lg font-bold text-slate-900">
                              {item.course.title}
                            </h3>
                            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                              {item.course.summary}
                            </p>

                            <div className="mt-4">
                              <div className="flex items-center justify-between text-xs font-mono tabular-nums mb-1.5">
                                <span className="text-slate-600">Completion</span>
                                <span className="font-bold text-slate-900">
                                  {item.progressPercentage}%
                                </span>
                              </div>
                              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                                <div
                                  className={`h-full transition-all ${
                                    item.progressPercentage === 100
                                      ? 'bg-emerald-500'
                                      : 'bg-cyan-500'
                                  }`}
                                  style={{ width: `${item.progressPercentage}%` }}
                                />
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                            <Link
                              to={`/student/courses/${item.course.id}`}
                              onClick={() => playSoundEffect('openActivity')}
                              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0A1124] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
                            >
                              <span>
                                {item.progressPercentage === 100
                                  ? 'Review Course'
                                  : item.progressPercentage > 0
                                  ? 'Continue Learning'
                                  : 'Open Chapters'}
                              </span>
                              <ArrowRight className="h-3.5 w-3.5 text-cyan-400" />
                            </Link>
                            <div className="flex items-center gap-2">
                              <Link
                                to={`/student/courses/${item.course.id}?mode=quiz`}
                                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                Quiz
                              </Link>
                              <Link
                                to={`/student/courses/${item.course.id}?mode=flashcards`}
                                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                Cards
                              </Link>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Full Free Course Catalogue */}
                <section className="space-y-4 border-t border-slate-200 pt-8">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                    <div>
                      <h2 className="font-display text-xl font-bold text-slate-900">
                        Course Library
                      </h2>
                      <p className="text-xs text-slate-500">
                        All CoinEdu financial education tracks are 100% free. Enrol in any topic to start learning.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setLearnCategoryFilter('ALL')}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                          learnCategoryFilter === 'ALL'
                            ? 'bg-[#0A1124] text-white'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        All Topics
                      </button>
                      {allCategories.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setLearnCategoryFilter(cat.id)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                            learnCategoryFilter === cat.id
                              ? 'bg-[#0A1124] text-white'
                              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {cat.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                    {filteredCatalogueCourses.map((course) => {
                      const isEnrolled = enrolledCourseIdSet.has(course.id);
                      const isSaved = savedCourseIds.includes(course.id);
                      return (
                        <div
                          key={course.id}
                          className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-semibold text-cyan-700">
                                {course.categoryName}
                              </span>
                              <span className="font-mono tabular-nums text-slate-500">
                                {course.chapterCount} ch · {course.totalMinutes}m
                              </span>
                            </div>
                            <h3 className="mt-2 text-base font-bold text-slate-900">
                              {course.title}
                            </h3>
                            <p className="mt-1 text-xs text-slate-600 leading-relaxed line-clamp-3">
                              {course.summary}
                            </p>
                          </div>

                          <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                            <button
                              type="button"
                              onClick={() => handleToggleSaveCourse(course.id)}
                              aria-label={isSaved ? `Remove ${course.title} from saved` : `Save ${course.title}`}
                              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                                isSaved
                                  ? 'border-cyan-500/40 bg-cyan-50 text-cyan-800'
                                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-cyan-600 text-cyan-600' : ''}`} />
                              <span>{isSaved ? 'Saved' : 'Save'}</span>
                            </button>

                            {isEnrolled ? (
                              <Link
                                to={`/student/courses/${course.id}`}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#0A1124] px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                              >
                                <span>Open Course</span>
                                <ArrowRight className="h-3.5 w-3.5 text-cyan-400" />
                              </Link>
                            ) : (
                              <button
                                type="button"
                                disabled={enrollingId === course.id}
                                onClick={() => handleEnrol(course.id)}
                                className="inline-flex items-center gap-1 rounded-lg bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition-colors"
                              >
                                <span>
                                  {enrollingId === course.id ? 'Enrolling...' : 'Enrol Free'}
                                </span>
                                <ArrowRight className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>
            )}

            {/* ============================================================
                DESTINATION 3: PLAY
               ============================================================ */}
            {activeDestination === 'play' && (
              <StudentPlayHub
                dailyChallenge={dailyChallenge}
                dailyCompletedToday={dailyCompletedToday}
                gamification={gamification}
                enrolledCourses={enrolledCourses}
                onCompleteDaily={handleCompleteDaily}
                onCompletePlayChallenge={handleCompletePlayChallenge}
              />
            )}

            {/* ============================================================
                DESTINATION 4: EXPLORE
               ============================================================ */}
            {activeDestination === 'explore' && (
              <StudentExploreHub
                initialCategory={resolved.exploreCategory}
                resources={allPublicResources}
                glossary={allGlossary}
                events={allEvents}
                savedResourceIds={savedResourceIds}
              />
            )}

            {/* ============================================================
                DESTINATION 5: PROFILE
               ============================================================ */}
            {activeDestination === 'profile' && (
              <div className="space-y-6">
                {/* Profile Summary Strip */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#0A1124] font-display text-xl font-bold text-cyan-400">
                      {firstName.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-display text-xl font-bold text-slate-900 truncate">
                        {user.fullName || 'CoinEdu Student'}
                      </h2>
                      <p className="text-xs text-slate-500 truncate">
                        {user.username ? (
                          <span className="font-semibold text-cyan-700 mr-2">@{user.username}</span>
                        ) : null}
                        <span>{user.email}</span>
                      </p>
                      <p className="mt-1 text-xs font-semibold text-slate-700">
                        Level {levelInfo.level} · {levelInfo.title} · Best Streak:{' '}
                        <span className="font-mono tabular-nums">{gamification.longestStreak} days</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link
                      to="/settings"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Settings className="h-3.5 w-3.5" />
                      <span>Full Settings</span>
                    </Link>
                  </div>
                </div>

                {/* Profile Sub-Tabs */}
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'badges', label: `Achievements (${unlockedAchievements.length}/${achievements.length})` },
                      { id: 'scores', label: `Quiz History (${quizAttempts.length})` },
                      { id: 'saved', label: `Saved (${savedCourseIds.length + savedResourceIds.length})` },
                      { id: 'account', label: 'Sound, Reading & Account' },
                    ] as { id: ProfileSection; label: string }[]
                  ).map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setProfileSection(sub.id)}
                      className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                        profileSection === sub.id
                          ? 'bg-[#0A1124] text-white'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>

                {profileSection === 'badges' && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                      <div className="rounded-xl border border-slate-200 bg-white p-4">
                        <p className="text-xs text-slate-500">Total Coins</p>
                        <p className="mt-1 font-display text-2xl font-bold tabular-nums text-amber-600">
                          {totalCoins}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-white p-4">
                        <p className="text-xs text-slate-500">Lessons Done</p>
                        <p className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900">
                          {completedLessonsCount}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-white p-4">
                        <p className="text-xs text-slate-500">Courses Completed</p>
                        <p className="mt-1 font-display text-2xl font-bold tabular-nums text-cyan-700">
                          {completedCoursesCount}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-white p-4">
                        <p className="text-xs text-slate-500">Best Quiz Score</p>
                        <p className="mt-1 font-display text-2xl font-bold tabular-nums text-emerald-700">
                          {quizAttempts.length > 0 ? `${bestQuizScore}%` : '—'}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-6">
                      <h3 className="font-display text-base font-bold text-slate-900">
                        All Badges &amp; Achievements
                      </h3>
                      <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                        {achievements.map((ach) => (
                          <div
                            key={ach.id}
                            className={`rounded-xl border p-4 space-y-2 ${
                              ach.unlocked
                                ? 'border-amber-200 bg-amber-50/40'
                                : 'border-slate-200 bg-slate-50/70 opacity-75'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <div
                                className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                                  ach.unlocked
                                    ? 'bg-[#0A1124] text-amber-400'
                                    : 'bg-slate-200 text-slate-500'
                                }`}
                              >
                                <AchievementIcon iconKey={ach.iconKey} />
                              </div>
                              <span
                                className={`text-[10px] font-bold uppercase tracking-wider ${
                                  ach.unlocked ? 'text-emerald-700' : 'text-slate-400'
                                }`}
                              >
                                {ach.unlocked ? 'Unlocked' : 'Locked'}
                              </span>
                            </div>
                            <p className="text-sm font-bold text-slate-900">{ach.title}</p>
                            <p className="text-xs text-slate-600 leading-snug">{ach.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {profileSection === 'scores' && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-6">
                    <h3 className="font-display text-base font-bold text-slate-900">
                      Quiz Scores &amp; Performance History
                    </h3>
                    {quizAttempts.length === 0 ? (
                      <div className="py-10 text-center">
                        <Award className="mx-auto h-8 w-8 text-cyan-600" />
                        <p className="mt-2 text-sm font-bold text-slate-900">
                          No quiz attempts recorded yet
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Complete a quiz in Learn or Play to track your scores here.
                        </p>
                      </div>
                    ) : (
                      <div className="mt-4 overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                          <thead className="bg-slate-50">
                            <tr>
                              <th className="px-4 py-3 font-semibold text-slate-700">Quiz</th>
                              <th className="px-4 py-3 font-semibold text-slate-700">Course</th>
                              <th className="px-4 py-3 font-semibold text-slate-700 text-right">
                                Marks
                              </th>
                              <th className="px-4 py-3 font-semibold text-slate-700 text-right">
                                Score
                              </th>
                              <th className="px-4 py-3 font-semibold text-slate-700 text-right">
                                Date
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {quizAttempts.map((att) => (
                              <tr key={att.id} className="hover:bg-slate-50/70">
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
                                  {new Date(att.attemptedAt).toLocaleDateString()}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {profileSection === 'saved' && (
                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
                      <h3 className="font-display text-base font-bold text-slate-900">
                        Saved Courses
                      </h3>
                      {savedCourseIds.length === 0 ? (
                        <p className="text-xs text-slate-500">
                          No saved courses yet. Tap Save on any course in Learn to bookmark it here.
                        </p>
                      ) : (
                        allPublicCourses
                          .filter((c) => savedCourseIds.includes(c.id))
                          .map((c) => (
                            <div
                              key={c.id}
                              className="rounded-xl border border-slate-200 p-4 flex items-center justify-between gap-4"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-cyan-700">
                                  {c.categoryName}
                                </p>
                                <p className="text-sm font-bold text-slate-900 truncate">
                                  {c.title}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleEnrol(c.id)}
                                className="rounded-lg bg-[#0A1124] px-3.5 py-2 text-xs font-semibold text-white shrink-0"
                              >
                                Open
                              </button>
                            </div>
                          ))
                      )}
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
                      <h3 className="font-display text-base font-bold text-slate-900">
                        Saved Articles &amp; Guides
                      </h3>
                      {savedResourceIds.length === 0 ? (
                        <p className="text-xs text-slate-500">
                          No saved articles yet. Bookmark any guide while reading in Explore or Resources.
                        </p>
                      ) : (
                        allPublicResources
                          .filter((r) => savedResourceIds.includes(r.id))
                          .map((r) => (
                            <div
                              key={r.id}
                              className="rounded-xl border border-slate-200 p-4 flex items-center justify-between gap-4"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-cyan-700">{r.type}</p>
                                <p className="text-sm font-bold text-slate-900 truncate">
                                  {r.title}
                                </p>
                              </div>
                              <Link
                                to={`/resources?tab=articles&article=${r.id}`}
                                className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 shrink-0"
                              >
                                Read
                              </Link>
                            </div>
                          ))
                      )}
                    </div>
                  </div>
                )}

                {profileSection === 'account' && (
                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <div className="lg:col-span-6">
                      <SoundSettingsPanel showReadingPreferences compact />
                    </div>

                    <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 shadow-2xs self-start">
                      <h3 className="text-base font-bold text-slate-900">
                        Profile &amp; Security
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Update your display name, public @username, bio, or password.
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

                      <form onSubmit={handleSaveProfile} className="mt-4 space-y-3.5">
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
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-cyan-600 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label htmlFor="prof-username" className="block text-xs font-semibold text-slate-700">
                            Public Community Username
                          </label>
                          <div className="relative mt-1">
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
                          {usernameStatus.checking && (
                            <p className="mt-1 text-xs text-slate-500">Checking availability...</p>
                          )}
                          {!usernameStatus.checking &&
                            usernameStatus.available === true &&
                            profileUsername.trim() && (
                              <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                                <CheckCircle2 className="h-3.5 w-3.5" />@
                                {validateUsername(profileUsername).normalized} is available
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
                            rows={2}
                            value={profileBio}
                            onChange={(e) => setProfileBio(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-cyan-600 focus:outline-none"
                          />
                        </div>

                        <div className="border-t border-slate-100 pt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                              New Password (min 8)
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

                        <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="submit"
                            className="rounded-lg bg-[#0A1124] px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                          >
                            Save Changes
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await logout();
                              navigate('/');
                            }}
                            className="rounded-lg border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                          >
                            Log Out
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 2. STEP-BY-STEP COURSE PLAYER (Course -> Chapters -> Lessons + TTS + Quizzes + Flashcards)
// ============================================================================

export const CoursePlayerPage: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, sessionLoading, authFetch } = useAuth();
  const navigate = useNavigate();

  const initialMode = searchParams.get('mode');
  const [viewMode, setViewMode] = useState<'chapters' | 'lesson' | 'quiz' | 'flashcards'>(() => {
    if (initialMode === 'quiz') return 'quiz';
    if (initialMode === 'flashcards') return 'flashcards';
    return 'chapters';
  });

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

  const [activeChapterId, setActiveChapterId] = useState<string>('');
  const [activeContentId, setActiveContentId] = useState<string>('');
  const [togglingProgress, setTogglingProgress] = useState(false);
  const [activeQuizId, setActiveQuizId] = useState<string>('');
  const [activeSpeechText, setActiveSpeechText] = useState<string | null>(null);
  const [justCompletedCourse, setJustCompletedCourse] = useState(false);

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

      const firstChapter = data.chapters?.[0];
      if (firstChapter) {
        setActiveChapterId((prev) => prev || firstChapter.id);
        if (firstChapter.contents?.[0]) {
          setActiveContentId((prev) => prev || firstChapter.contents[0].id);
        }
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
    setActiveChapterId('');
    setActiveContentId('');
    setActiveQuizId('');
    setJustCompletedCourse(false);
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
    return <LoadingSkeleton variant="course" label="Loading CoinEdu course..." />;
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
              to="/student?tab=learn"
              className="rounded-lg bg-[#0A1124] px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Back to Learn
            </Link>
            <Link
              to="/courses"
              className="rounded-lg border border-slate-300 px-5 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              Browse Courses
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

  const selectedChapter = chapters.find((ch) => ch.id === activeChapterId) || chapters[0];
  const chapterLessons = selectedChapter?.contents || [];
  const activeLesson =
    chapterLessons.find((cnt) => cnt.id === activeContentId) || chapterLessons[0] || null;
  const activeLessonIdx = activeLesson
    ? chapterLessons.findIndex((cnt) => cnt.id === activeLesson.id)
    : -1;
  const isCurrentCompleted = activeLesson
    ? completedContentIds.includes(activeLesson.id)
    : false;

  const activeQuiz = quizzes.find((q) => q.id === activeQuizId) || quizzes[0];

  const handleOpenChapter = (ch: Chapter & { contents: LearningContent[] }) => {
    setActiveChapterId(ch.id);
    const firstUnfinished =
      ch.contents.find((cnt) => !completedContentIds.includes(cnt.id)) || ch.contents[0];
    if (firstUnfinished) {
      setActiveContentId(firstUnfinished.id);
    }
    setViewMode('lesson');
    setSearchParams({});
    playSoundEffect('openActivity');
  };

  const handleToggleCompleted = async () => {
    if (!activeLesson || !selectedChapter) return;
    try {
      setTogglingProgress(true);
      const res = await authFetch('/api/student/progress/toggle', {
        method: 'POST',
        body: JSON.stringify({
          courseId: course.id,
          contentId: activeLesson.id,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const nextCompletedIds: string[] = data.completedContentIds || [];
        const nextProgress: number = data.progressPercentage ?? progressPercentage;

        setPlayerData((prev) =>
          prev
            ? {
                ...prev,
                completedContentIds: nextCompletedIds,
                progressPercentage: nextProgress,
              }
            : null
        );

        if (data.completed) {
          // Record daily streak activity safely
          const rec = loadStudentGamification(user.id);
          const updated = recordLearningActivity(rec);
          saveStudentGamification(user.id, updated.next);

          const chapterAllDone = selectedChapter.contents.every((c) =>
            nextCompletedIds.includes(c.id)
          );
          if (nextProgress === 100) {
            setJustCompletedCourse(true);
            playSoundEffect('courseComplete');
          } else if (chapterAllDone) {
            playSoundEffect('chapterComplete');
          } else {
            playSoundEffect('lessonComplete');
          }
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

  const totalLessonsCount = chapters.reduce((acc, ch) => acc + ch.contents.length, 0);

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Course Top Header */}
      <section className="border-b border-slate-800 bg-[#0A1124] py-6 text-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              to="/student?tab=learn"
              className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-400 hover:underline"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Back to Learn</span>
            </Link>
            <h1 className="mt-1 font-display text-xl sm:text-2xl font-bold tracking-tight">
              {course.title}
            </h1>
            <p className="text-xs text-slate-300">
              {course.categoryName} · {chapters.length} Chapters · {totalLessonsCount} Lessons
            </p>
          </div>

          <div className="w-full sm:w-64 rounded-xl border border-slate-800 bg-slate-900 p-3">
            <div className="mb-1.5 flex items-center justify-between text-xs font-mono tabular-nums">
              <span className="text-slate-300">Course Progress</span>
              <span className="font-bold text-cyan-400">{progressPercentage}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full transition-all duration-300 ${
                  progressPercentage === 100 ? 'bg-emerald-400' : 'bg-cyan-400'
                }`}
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Step Switcher Bar */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3 sm:px-6 lg:px-8">
          {(
            [
              { id: 'chapters', label: `Chapters (${chapters.length})`, icon: BookOpen },
              { id: 'lesson', label: 'Current Lesson', icon: FileText },
              { id: 'quiz', label: `Quizzes (${quizzes.length})`, icon: Award },
              { id: 'flashcards', label: `Flashcards (${flashcards.length})`, icon: Layers },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setViewMode(tab.id);
                  if (tab.id === 'quiz' || tab.id === 'flashcards') {
                    setSearchParams({ mode: tab.id });
                  } else {
                    setSearchParams({});
                  }
                }}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#0A1124] text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? 'text-cyan-400' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 pt-7 sm:px-6 lg:px-8 space-y-6">
        {/* Course Completion Celebration Banner */}
        {justCompletedCourse && (
          <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <Trophy className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-emerald-950">
                  Course Completed — +100 Coins Earned!
                </p>
                <p className="text-xs text-emerald-900">
                  You finished every lesson in {course.title}. Test your mastery with the course quiz or review flashcards next.
                </p>
              </div>
            </div>
            {quizzes.length > 0 && (
              <button
                type="button"
                onClick={() => setViewMode('quiz')}
                className="rounded-lg bg-[#0A1124] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 shrink-0"
              >
                Take Course Quiz
              </button>
            )}
          </div>
        )}

        {/* STEP 1: CHAPTERS OVERVIEW (Clean Hierarchy — never dumps all lessons at once) */}
        {viewMode === 'chapters' && (
          <div className="space-y-4">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Select a Chapter to Study
              </h2>
              <p className="text-xs text-slate-500">
                Work through chapters one step at a time. Click any chapter to open its lessons.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {chapters.map((ch, idx) => {
                const doneInChapter = ch.contents.filter((c) =>
                  completedContentIds.includes(c.id)
                ).length;
                const totalInChapter = ch.contents.length;
                const pct =
                  totalInChapter > 0 ? Math.round((doneInChapter / totalInChapter) * 100) : 0;

                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => handleOpenChapter(ch)}
                    className="group rounded-2xl border border-slate-200 bg-white p-6 text-left flex flex-col justify-between gap-4 hover:border-cyan-500/60 hover:shadow-xs transition-all"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-bold text-cyan-700">
                          Chapter {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="font-mono tabular-nums text-slate-500">
                          {doneInChapter} / {totalInChapter} lessons
                        </span>
                      </div>
                      <h3 className="mt-1.5 font-display text-lg font-bold text-slate-900 group-hover:text-cyan-900">
                        {ch.title}
                      </h3>
                      {ch.summary && (
                        <p className="mt-1 text-xs text-slate-600 leading-relaxed">{ch.summary}</p>
                      )}
                    </div>

                    <div className="space-y-2.5">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full transition-all ${
                            pct === 100 ? 'bg-emerald-500' : 'bg-cyan-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className={pct === 100 ? 'text-emerald-700' : 'text-slate-600'}>
                          {pct === 100 ? 'Chapter Complete' : `${pct}% complete`}
                        </span>
                        <span className="inline-flex items-center gap-1 text-cyan-700">
                          <span>{doneInChapter > 0 ? 'Continue Chapter' : 'Start Chapter'}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 2: FOCUSED CHAPTER + LESSON VIEWER WITH TEXT-TO-SPEECH */}
        {viewMode === 'lesson' && selectedChapter && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Scoped Sidebar: Only Current Chapter's Lessons + Chapter Switcher */}
            <aside className="lg:col-span-4 space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setViewMode('chapters')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 hover:underline"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>All Chapters</span>
                  </button>
                  <select
                    aria-label="Switch chapter"
                    value={selectedChapter.id}
                    onChange={(e) => {
                      const nextCh = chapters.find((c) => c.id === e.target.value);
                      if (nextCh) handleOpenChapter(nextCh);
                    }}
                    className="max-w-[180px] truncate rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800"
                  >
                    {chapters.map((ch, i) => (
                      <option key={ch.id} value={ch.id}>
                        Ch {i + 1}: {ch.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="border-t border-slate-100 pt-3">
                  <h2 className="text-sm font-bold text-slate-900">{selectedChapter.title}</h2>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {chapterLessons.length} learning items in this chapter
                  </p>
                </div>

                <ul className="space-y-1.5">
                  {chapterLessons.map((cnt) => {
                    const active = cnt.id === activeLesson?.id;
                    const done = completedContentIds.includes(cnt.id);
                    return (
                      <li key={cnt.id}>
                        <button
                          type="button"
                          onClick={() => setActiveContentId(cnt.id)}
                          className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                            active
                              ? 'border border-cyan-500/40 bg-cyan-50 font-semibold text-cyan-950'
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
                          <span className="font-mono text-[10px] text-slate-400 shrink-0">
                            {cnt.durationMinutes}m
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </aside>

            {/* Active Lesson Reader */}
            <div className="lg:col-span-8">
              {activeLesson ? (
                <article className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-100 pb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-cyan-700">{selectedChapter.title}</span>
                        <span aria-hidden="true">·</span>
                        <span>{activeLesson.contentType}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{activeLesson.durationMinutes} min</span>
                      </div>
                      <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">
                        {activeLesson.title}
                      </h2>
                    </div>

                    <button
                      type="button"
                      disabled={togglingProgress}
                      onClick={handleToggleCompleted}
                      className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        isCurrentCompleted
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                          : 'bg-[#0A1124] text-white hover:bg-slate-800'
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>{isCurrentCompleted ? 'Completed' : 'Mark Completed'}</span>
                    </button>
                  </div>

                  {/* Native Browser Read Aloud (Text-to-Speech) Bar */}
                  <ReadAloudBar
                    sessionId={`lesson-${activeLesson.id}`}
                    title={activeLesson.title}
                    markdownContent={activeLesson.bodyText}
                    extraNotes={activeLesson.resourceNotes}
                    label="Listen to this lesson"
                    onActiveSegmentTextChange={setActiveSpeechText}
                  />

                  {/* Optional Video Player */}
                  {activeLesson.contentType === 'VIDEO' && (
                    <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
                      {activeLesson.mediaUrl ? (
                        <video
                          controls
                          className="max-h-96 w-full bg-black"
                          src={activeLesson.mediaUrl}
                        >
                          Your browser does not support embedded HTML5 video.
                        </video>
                      ) : (
                        <div className="p-7 text-center space-y-1.5">
                          <p className="text-xs font-semibold text-cyan-400">
                            Video Lesson Notes
                          </p>
                          <p className="text-xs text-slate-300">
                            No video file is attached yet — study or listen to the structured written lesson below.
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* PDF / Presentation / Resource Download Bar */}
                  {(activeLesson.contentType === 'PDF' ||
                    activeLesson.contentType === 'PRESENTATION' ||
                    activeLesson.contentType === 'RESOURCE') && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-500/30 bg-cyan-50/50 px-4 py-3 text-xs">
                      <span className="font-medium text-slate-800">
                        {activeLesson.contentType} Study Material — Downloadable Reference
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDownloadNotes(activeLesson)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A1124] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download Study Sheet</span>
                      </button>
                    </div>
                  )}

                  {/* Lesson Markdown Body with Live Read-Aloud Highlighting */}
                  <SafeMarkdown
                    content={activeLesson.bodyText}
                    activeSpeechText={activeSpeechText}
                  />

                  {activeLesson.resourceNotes && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 leading-relaxed">
                      <strong className="text-slate-900">Practical Study Note:</strong>{' '}
                      {activeLesson.resourceNotes}
                    </div>
                  )}

                  {/* Step Footer Navigation */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
                    <button
                      type="button"
                      disabled={activeLessonIdx <= 0}
                      onClick={() => {
                        if (activeLessonIdx > 0) {
                          setActiveContentId(chapterLessons[activeLessonIdx - 1].id);
                        }
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      <span>Previous Lesson</span>
                    </button>

                    {activeLessonIdx < chapterLessons.length - 1 ? (
                      <button
                        type="button"
                        onClick={() => setActiveContentId(chapterLessons[activeLessonIdx + 1].id)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
                      >
                        <span>Next Lesson</span>
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setViewMode('chapters')}
                          className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          All Chapters
                        </button>
                        {quizzes.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setViewMode('quiz')}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
                          >
                            <span>Go to Quiz</span>
                            <ChevronRight className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  This chapter does not have lessons yet.
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 3: COURSE QUIZZES */}
        {viewMode === 'quiz' && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs space-y-6">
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
                onAttemptCompleted={(attempt) => {
                  const rec = loadStudentGamification(user.id);
                  saveStudentGamification(user.id, recordLearningActivity(rec).next);
                  setPlayerData((prev) =>
                    prev
                      ? { ...prev, quizAttempts: [attempt, ...prev.quizAttempts] }
                      : null
                  );
                }}
              />
            )}
          </div>
        )}

        {/* STEP 4: COURSE FLASHCARDS */}
        {viewMode === 'flashcards' && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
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
  );
};
