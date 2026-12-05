import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  KeyRound,
  Copy,
  Check,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SectionScroller } from '../components/SectionScroller';
import { AnimatedCard, LoadingSkeleton } from '../components/MotionPrimitives';
import { AdminResourcesEventsTab } from '../components/admin/AdminResourcesEventsTab';
import {
  AdminModerationTab,
  type ModeratedCommunityReport,
} from '../components/admin/AdminModerationTab';
import type {
  CourseCategory,
  Course,
  Chapter,
  LearningContent,
  LearningContentType,
  Quiz,
  QuizQuestion,
  Flashcard,
  SafeUser,
  ActivityLog,
  LearningEvent,
  EducationalResource,
  GlossaryTerm,
} from '../types/models';

interface HydratedAdminCourse extends Course {
  chapters: (Chapter & { contents: LearningContent[] })[];
  quizzes: Quiz[];
  flashcards: Flashcard[];
}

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

type AdminTab =
  | 'dashboard'
  | 'courses'
  | 'chapters'
  | 'quizzes'
  | 'flashcards'
  | 'resources'
  | 'students'
  | 'moderation'
  | 'admins';

export const AdminPortalPage: React.FC = () => {
  const { user, sessionLoading, overview, authFetch, refreshOverview } = useAuth();
  const navigate = useNavigate();

  const isSuperAdmin = user?.roleName === 'SUPER_ADMIN';
  const canManageCourses = isSuperAdmin || Boolean(user?.permissions?.canManageCourses);
  const canManageQuizzes = isSuperAdmin || Boolean(user?.permissions?.canManageQuizzes);
  const canManageStudents = isSuperAdmin || Boolean(user?.permissions?.canManageStudents);
  const canManageResources = isSuperAdmin || Boolean(user?.permissions?.canManageResources);
  const canManageAdmins = isSuperAdmin || Boolean(user?.permissions?.canManageAdmins);

  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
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

  // Category Create / Edit State
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [newCatTopics, setNewCatTopics] = useState('');

  // Course Create / Edit State
  const [courseTitle, setCourseTitle] = useState('');
  const [courseCategoryId, setCourseCategoryId] = useState('');
  const [courseLevel, setCourseLevel] = useState<'Foundational' | 'Intermediate' | 'Advanced'>('Foundational');
  const [courseSummary, setCourseSummary] = useState('');
  const [courseDescription, setCourseDescription] = useState('');
  const [courseThumbnail, setCourseThumbnail] = useState('');
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);

  // Chapter & Content Create / Edit State
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [editingChapterId, setEditingChapterId] = useState<string | null>(null);
  const [newChapterTitle, setNewChapterTitle] = useState('');
  const [newChapterSummary, setNewChapterSummary] = useState('');

  const [selectedChapterId, setSelectedChapterId] = useState('');
  const [editingContentId, setEditingContentId] = useState<string | null>(null);
  const [contentTitle, setContentTitle] = useState('');
  const [contentType, setContentType] = useState<LearningContentType>('WRITTEN');
  const [contentBody, setContentBody] = useState('');
  const [contentMediaUrl, setContentMediaUrl] = useState('');
  const [contentNotes, setContentNotes] = useState('');
  const [contentDuration, setContentDuration] = useState(12);

  // Quiz & Question Create / Edit State
  const [quizCourseId, setQuizCourseId] = useState('');
  const [editingQuizId, setEditingQuizId] = useState<string | null>(null);
  const [newQuizTitle, setNewQuizTitle] = useState('');
  const [newQuizDescription, setNewQuizDescription] = useState('');
  const [newQuizPassing, setNewQuizPassing] = useState(60);

  const [selectedQuizId, setSelectedQuizId] = useState('');
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [qText, setQText] = useState('');
  const [qExplanation, setQExplanation] = useState('');
  const [qMarks, setQMarks] = useState(5);
  const [qOption1, setQOption1] = useState('');
  const [qOption2, setQOption2] = useState('');
  const [qOption3, setQOption3] = useState('');
  const [qOption4, setQOption4] = useState('');
  const [qCorrectIdx, setQCorrectIdx] = useState(0);

  // Flashcard Create / Edit State
  const [editingFlashcardId, setEditingFlashcardId] = useState<string | null>(null);
  const [fcCourseId, setFcCourseId] = useState('');
  const [fcFront, setFcFront] = useState('');
  const [fcBack, setFcBack] = useState('');
  const [fcTopic, setFcTopic] = useState('');

  // Student Search State
  const [studentQuery, setStudentQuery] = useState('');

  // Admin Create & Permission Edit State
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [permCourses, setPermCourses] = useState(true);
  const [permQuizzes, setPermQuizzes] = useState(true);
  const [permStudents, setPermStudents] = useState(true);
  const [permResources, setPermResources] = useState(true);
  const [permAdmins, setPermAdmins] = useState(false);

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
        if (dashJson.categories?.[0]) {
          setCourseCategoryId((prev) => prev || dashJson.categories[0].id);
        }
        if (dashJson.courses?.[0]) {
          const firstCourse = dashJson.courses[0];
          setSelectedCourseId((prev) => prev || firstCourse.id);
          setQuizCourseId((prev) => prev || firstCourse.id);
          setFcCourseId((prev) => prev || firstCourse.id);
          if (firstCourse.chapters?.[0]) {
            setSelectedChapterId((prev) => prev || firstCourse.chapters[0].id);
          }
          const firstQuiz = dashJson.courses.flatMap((c: HydratedAdminCourse) => c.quizzes)[0];
          if (firstQuiz) {
            setSelectedQuizId((prev) => prev || firstQuiz.id);
          }
        }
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

  // Safe file upload validation for course thumbnails
  const handleThumbnailUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validTypes = ['image/png', 'image/jpeg', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      notifyErr('Only PNG, JPEG, or WebP images are permitted.');
      return;
    }
    if (file.size > 1024 * 1024) {
      notifyErr('Thumbnail image size must be under 1 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCourseThumbnail(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const topics = newCatTopics
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const url = editingCategoryId
      ? `/api/admin/categories/${editingCategoryId}`
      : '/api/admin/categories';
    const method = editingCategoryId ? 'PUT' : 'POST';
    const res = await authFetch(url, {
      method,
      body: JSON.stringify({
        name: newCatName,
        description: newCatDesc,
        topics,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notifyErr(data.error || 'Could not save category.');
      return;
    }
    setEditingCategoryId(null);
    setNewCatName('');
    setNewCatDesc('');
    setNewCatTopics('');
    notify(
      editingCategoryId
        ? `Updated category "${data.category.name}".`
        : `Created category "${data.category.name}".`
    );
    await refreshAll();
  };

  const handleDeleteCategory = async (cat: CourseCategory) => {
    const res = await authFetch(`/api/admin/categories/${cat.id}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) {
      notifyErr(data.error || 'Could not delete category.');
      return;
    }
    if (editingCategoryId === cat.id) {
      setEditingCategoryId(null);
      setNewCatName('');
      setNewCatDesc('');
      setNewCatTopics('');
    }
    notify(`Deleted category "${cat.name}".`);
    await refreshAll();
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingCourseId
      ? `/api/admin/courses/${editingCourseId}`
      : '/api/admin/courses';
    const method = editingCourseId ? 'PUT' : 'POST';

    const res = await authFetch(url, {
      method,
      body: JSON.stringify({
        title: courseTitle,
        categoryId: courseCategoryId,
        level: courseLevel,
        summary: courseSummary,
        description: courseDescription,
        thumbnailUrl: courseThumbnail,
        isPublished: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notifyErr(data.error || 'Failed to save course.');
      return;
    }

    setCourseTitle('');
    setCourseSummary('');
    setCourseDescription('');
    setCourseThumbnail('');
    setEditingCourseId(null);
    notify(editingCourseId ? 'Course updated.' : `Created course "${data.course.title}".`);
    await refreshAll();
  };

  const handleTogglePublishCourse = async (course: Course) => {
    const res = await authFetch(`/api/admin/courses/${course.id}`, {
      method: 'PUT',
      body: JSON.stringify({ isPublished: !course.isPublished }),
    });
    if (res.ok) {
      notify(
        `Course "${course.title}" is now ${!course.isPublished ? 'Published' : 'Unpublished'}.`
      );
      await refreshAll();
    }
  };

  const handleToggleArchiveCourse = async (course: Course) => {
    const res = await authFetch(`/api/admin/courses/${course.id}`, {
      method: 'PUT',
      body: JSON.stringify({ isArchived: !course.isArchived }),
    });
    if (res.ok) {
      notify(`Course "${course.title}" archive state updated.`);
      await refreshAll();
    }
  };

  const handleDeleteCourse = async (course: Course) => {
    const res = await authFetch(`/api/admin/courses/${course.id}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      notify(`Deleted course "${course.title}" and all associated records.`);
      await refreshAll();
    } else {
      const data = await res.json().catch(() => ({}));
      notifyErr(data.error || 'Could not delete course.');
    }
  };

  const handleSaveChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingChapterId
      ? `/api/admin/chapters/${editingChapterId}`
      : '/api/admin/chapters';
    const method = editingChapterId ? 'PUT' : 'POST';
    const res = await authFetch(url, {
      method,
      body: JSON.stringify({
        courseId: selectedCourseId,
        title: newChapterTitle,
        summary: newChapterSummary,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notifyErr(data.error || 'Failed to save chapter.');
      return;
    }
    setEditingChapterId(null);
    setNewChapterTitle('');
    setNewChapterSummary('');
    if (!editingChapterId && data.chapter?.id) {
      setSelectedChapterId(data.chapter.id);
    }
    notify(
      editingChapterId
        ? `Updated chapter "${data.chapter.title}".`
        : `Added chapter "${data.chapter.title}".`
    );
    await refreshAll();
  };

  const handleSaveContent = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingContentId
      ? `/api/admin/content/${editingContentId}`
      : '/api/admin/content';
    const method = editingContentId ? 'PUT' : 'POST';
    const res = await authFetch(url, {
      method,
      body: JSON.stringify({
        courseId: selectedCourseId,
        chapterId: selectedChapterId,
        title: contentTitle,
        contentType,
        bodyText: contentBody,
        mediaUrl: contentMediaUrl,
        resourceNotes: contentNotes,
        durationMinutes: contentDuration,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notifyErr(data.error || 'Failed to save learning content.');
      return;
    }
    setEditingContentId(null);
    setContentTitle('');
    setContentBody('');
    setContentMediaUrl('');
    setContentNotes('');
    setContentDuration(12);
    notify(
      editingContentId
        ? `Updated lesson "${data.content.title}".`
        : `Added ${contentType} item "${data.content.title}".`
    );
    await refreshAll();
  };

  const handleSaveQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingQuizId ? `/api/admin/quizzes/${editingQuizId}` : '/api/admin/quizzes';
    const method = editingQuizId ? 'PUT' : 'POST';
    const res = await authFetch(url, {
      method,
      body: JSON.stringify({
        courseId: quizCourseId,
        title: newQuizTitle,
        description: newQuizDescription,
        passingPercentage: newQuizPassing,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notifyErr(data.error || 'Failed to save quiz.');
      return;
    }
    setEditingQuizId(null);
    setNewQuizTitle('');
    setNewQuizDescription('');
    setNewQuizPassing(60);
    if (!editingQuizId && data.quiz?.id) {
      setSelectedQuizId(data.quiz.id);
    }
    notify(editingQuizId ? `Updated quiz "${data.quiz.title}".` : `Created quiz "${data.quiz.title}".`);
    await refreshAll();
  };

  const handleDeleteQuiz = async (quiz: Quiz) => {
    const res = await authFetch(`/api/admin/quizzes/${quiz.id}`, { method: 'DELETE' });
    if (res.ok) {
      if (editingQuizId === quiz.id) {
        setEditingQuizId(null);
        setNewQuizTitle('');
        setNewQuizDescription('');
      }
      if (selectedQuizId === quiz.id) {
        setSelectedQuizId('');
      }
      notify(`Deleted quiz "${quiz.title}".`);
      await refreshAll();
    } else {
      const data = await res.json().catch(() => ({}));
      notifyErr(data.error || 'Failed to delete quiz.');
    }
  };

  const resetQuestionForm = () => {
    setEditingQuestionId(null);
    setQText('');
    setQExplanation('');
    setQMarks(5);
    setQOption1('');
    setQOption2('');
    setQOption3('');
    setQOption4('');
    setQCorrectIdx(0);
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuestionId && !selectedQuizId) return;
    const options = [qOption1, qOption2, qOption3, qOption4].filter((o) => o.trim().length > 0);
    if (options.length < 2) {
      notifyErr('Please provide at least 2 answer options.');
      return;
    }
    const url = editingQuestionId
      ? `/api/admin/questions/${editingQuestionId}`
      : `/api/admin/quizzes/${selectedQuizId}/questions`;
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
      notifyErr(data.error || 'Failed to save quiz question.');
      return;
    }
    notify(editingQuestionId ? 'Updated quiz question.' : 'Added multiple-choice question to quiz.');
    resetQuestionForm();
    await loadAllAdminData();
  };

  const handleDeleteQuestion = async (questionId: string) => {
    const res = await authFetch(`/api/admin/questions/${questionId}`, { method: 'DELETE' });
    if (res.ok) {
      if (editingQuestionId === questionId) resetQuestionForm();
      notify('Deleted quiz question.');
      await loadAllAdminData();
    } else {
      const data = await res.json().catch(() => ({}));
      notifyErr(data.error || 'Failed to delete question.');
    }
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
        courseId: fcCourseId,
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
    setEditingFlashcardId(null);
    setFcFront('');
    setFcBack('');
    setFcTopic('');
    notify(editingFlashcardId ? 'Updated flashcard.' : 'Created flashcard.');
    await refreshAll();
  };

  const handleDeleteFlashcard = async (id: string) => {
    const res = await authFetch(`/api/admin/flashcards/${id}`, { method: 'DELETE' });
    if (res.ok) {
      if (editingFlashcardId === id) {
        setEditingFlashcardId(null);
        setFcFront('');
        setFcBack('');
        setFcTopic('');
      }
      notify('Flashcard deleted.');
      await refreshAll();
    }
  };

  const handleToggleStudentAccess = async (studentId: string, nextActive: boolean) => {
    const res = await authFetch(`/api/admin/students/${studentId}/access`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: nextActive }),
    });
    if (res.ok) {
      notify(`Student access ${nextActive ? 'restored' : 'suspended'}.`);
      await loadAllAdminData();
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

  if (!user || (user.roleName !== 'ADMIN' && user.roleName !== 'SUPER_ADMIN')) {
    return null;
  }

  const metrics = adminData?.metrics;
  const courses = adminData?.courses || [];
  const categories = adminData?.categories || [];
  const selectedCourse = courses.find((c) => c.id === selectedCourseId) || courses[0];
  const allQuizzes = courses.flatMap((c) =>
    c.quizzes.map((q) => ({ ...q, courseTitle: c.title }))
  );
  const selectedQuiz = allQuizzes.find((q) => q.id === selectedQuizId) || allQuizzes[0];

  const filteredStudents = studentsList.filter((s) => {
    const q = studentQuery.trim().toLowerCase().replace(/^@/, '');
    if (!q) return true;
    return (
      (s.fullName || '').toLowerCase().includes(q) ||
      (s.email || '').toLowerCase().includes(q) ||
      (s.username || '').toLowerCase().includes(q)
    );
  });

  const adminTabs: { id: AdminTab; label: string }[] = [
    { id: 'dashboard', label: 'Dashboard' },
    ...(canManageCourses
      ? [
          { id: 'courses' as const, label: 'Courses' },
          { id: 'chapters' as const, label: 'Chapters & Content' },
        ]
      : []),
    ...(canManageQuizzes
      ? [
          { id: 'quizzes' as const, label: 'Quizzes' },
          { id: 'flashcards' as const, label: 'Flashcards' },
        ]
      : []),
    ...(canManageResources
      ? [{ id: 'resources' as const, label: 'Resources & Events' }]
      : []),
    ...(canManageStudents
      ? [
          { id: 'students' as const, label: 'Students' },
          {
            id: 'moderation' as const,
            label:
              communityReports.length > 0
                ? `Moderation (${communityReports.length})`
                : 'Moderation',
          },
        ]
      : []),
    { id: 'admins', label: canManageAdmins ? 'Admins & Logs' : 'Activity Logs' },
  ];

  const startEditQuestion = (question: QuizQuestion) => {
    setEditingQuestionId(question.id);
    setSelectedQuizId(question.quizId);
    setQText(question.questionText);
    setQExplanation(question.explanation || '');
    setQMarks(question.marks || 5);
    const answers = [...(question.answers || [])].sort((a, b) => a.displayOrder - b.displayOrder);
    setQOption1(answers[0]?.answerText || '');
    setQOption2(answers[1]?.answerText || '');
    setQOption3(answers[2]?.answerText || '');
    setQOption4(answers[3]?.answerText || '');
    const correctIdx = answers.findIndex((a) => a.isCorrect);
    setQCorrectIdx(correctIdx >= 0 ? correctIdx : 0);
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Admin Top Header */}
      <section className="bg-[#0A1124] text-white py-10 border-b border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div>
            <h1 className="font-display text-2xl font-black tracking-tight sm:text-3xl text-amber-300">
              CoinEdu Platform Administration
            </h1>
            <p className="mt-1 text-xs text-slate-300">
              Signed in as {user.fullName} ({user.email}) · {user.roleName}
            </p>
          </div>

          <SectionScroller
            items={adminTabs}
            activeId={activeTab}
            onChange={(nextTab) => {
              setActiveTab(nextTab as AdminTab);
              setStatusMessage(null);
              setErrorMessage(null);
            }}
            prevAriaLabel="Previous admin section"
            nextAriaLabel="Next admin section"
            className="mt-8"
            labelClassName="text-amber-300"
          />
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        {statusMessage && (
          <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800">
            {statusMessage}
          </div>
        )}
        {errorMessage && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-semibold text-red-700">
            {errorMessage}
          </div>
        )}

        {sessionLoading || loading || !metrics ? (
          <LoadingSkeleton variant="dashboard" label="Loading platform metrics..." />
        ) : (
          <>
            {/* 1. ADMIN DASHBOARD */}
            {activeTab === 'dashboard' && (
              <div className="space-y-8">
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                  <AnimatedCard delay={0.02} className="rounded-xl border border-slate-200 bg-white p-4">
                    <p className="text-xs text-slate-500">Registered Students</p>
                    <p className="mt-1 text-2xl font-['Arial_Black',Arial,sans-serif] font-black tabular-nums text-slate-900">
                      {metrics.totalRegisteredStudents}
                    </p>
                  </AnimatedCard>
                  <AnimatedCard delay={0.06} className="rounded-xl border border-slate-200 bg-white p-4">
                    <p className="text-xs text-slate-500">Total Courses</p>
                    <p className="mt-1 text-2xl font-['Arial_Black',Arial,sans-serif] font-black tabular-nums text-slate-900">
                      {metrics.totalCourses}
                    </p>
                  </AnimatedCard>
                  <AnimatedCard delay={0.1} className="rounded-xl border border-slate-200 bg-white p-4">
                    <p className="text-xs text-slate-500">Total Enrolments</p>
                    <p className="mt-1 text-2xl font-['Arial_Black',Arial,sans-serif] font-black tabular-nums text-cyan-600">
                      {metrics.totalEnrolments}
                    </p>
                  </AnimatedCard>
                  <AnimatedCard delay={0.14} className="rounded-xl border border-slate-200 bg-white p-4">
                    <p className="text-xs text-slate-500">Course Completed</p>
                    <p className="mt-1 text-2xl font-['Arial_Black',Arial,sans-serif] font-black tabular-nums text-emerald-600">
                      {metrics.completionRate}%
                    </p>
                  </AnimatedCard>
                  <AnimatedCard delay={0.18} className="rounded-xl border border-slate-200 bg-white p-4">
                    <p className="text-xs text-slate-500">Quiz Attempts</p>
                    <p className="mt-1 text-2xl font-['Arial_Black',Arial,sans-serif] font-black tabular-nums text-slate-900">
                      {metrics.totalQuizAttempts}
                    </p>
                  </AnimatedCard>
                  <AnimatedCard delay={0.22} className="rounded-xl border border-slate-200 bg-white p-4">
                    <p className="text-xs text-slate-500">Avg Quiz Score</p>
                    <p className="mt-1 text-2xl font-['Arial_Black',Arial,sans-serif] font-black tabular-nums text-amber-600">
                      {metrics.totalQuizAttempts > 0 ? `${metrics.averageQuizScore}%` : '—'}
                    </p>
                  </AnimatedCard>
                </div>

                {/* Actionable Attention Banner if reports or password resets are waiting */}
                {canManageStudents &&
                  ((adminData.reportedPostsCount || 0) > 0 ||
                    (adminData.pendingPasswordResetsCount || 0) > 0) && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex flex-wrap items-center justify-between gap-4 text-xs text-amber-900">
                      <div className="flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
                        <span>
                          Attention required:{' '}
                          <strong>{adminData.reportedPostsCount || 0}</strong> open community report(s) and{' '}
                          <strong>{adminData.pendingPasswordResetsCount || 0}</strong> pending password reset request(s).
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {(adminData.reportedPostsCount || 0) > 0 && (
                          <button
                            type="button"
                            onClick={() => setActiveTab('moderation')}
                            className="rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white hover:bg-amber-700"
                          >
                            Review Reports
                          </button>
                        )}
                        {(adminData.pendingPasswordResetsCount || 0) > 0 && (
                          <button
                            type="button"
                            onClick={() => setActiveTab('students')}
                            className="rounded-lg bg-[#0A1124] px-3 py-1.5 font-semibold text-white hover:bg-slate-800"
                          >
                            Handle Reset Requests
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                {/* Course Completion & Enrolment Table */}
                <div className="rounded-xl border border-slate-200 bg-white p-6">
                  <h2 className="text-base font-bold text-slate-900">
                    Platform Course Overview & Performance Statistics
                  </h2>
                  <p className="text-xs text-slate-500">
                    Real-time enrolment, completion, and quiz score figures computed directly from the relational database.
                  </p>

                  <div className="mt-4 overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                      <thead className="bg-slate-50">
                        <tr>
                          <th className="px-4 py-3 font-semibold text-slate-700">Course Title</th>
                          <th className="px-4 py-3 font-semibold text-slate-700">Category</th>
                          <th className="px-4 py-3 font-semibold text-slate-700">Status</th>
                          <th className="px-4 py-3 font-semibold text-slate-700 text-right">
                            Enrolments
                          </th>
                          <th className="px-4 py-3 font-semibold text-slate-700 text-right">
                            Completions
                          </th>
                          <th className="px-4 py-3 font-semibold text-slate-700 text-right">
                            Avg Quiz Score
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {adminData.courseStats.map((cs) => (
                          <tr key={cs.courseId}>
                            <td className="px-4 py-3 font-semibold text-slate-900">{cs.title}</td>
                            <td className="px-4 py-3 text-slate-600">{cs.categoryName}</td>
                            <td className="px-4 py-3 text-slate-700">
                              {cs.isArchived
                                ? 'Archived'
                                : cs.isPublished
                                ? 'Published'
                                : 'Draft / Unpublished'}
                            </td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums">
                              {cs.enrolmentsCount}
                            </td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums">
                              {cs.completedCount}
                            </td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums">
                              {cs.quizAttemptsCount > 0 ? `${cs.averageQuizScore}%` : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* 2. COURSE & CATEGORY MANAGEMENT */}
            {activeTab === 'courses' && canManageCourses && (
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                <div className="lg:col-span-5 space-y-6">
                  {/* Create / Edit Course Form */}
                  <div className="rounded-xl border border-slate-200 bg-white p-6">
                    <h2 className="text-base font-bold text-slate-900">
                      {editingCourseId ? 'Edit Course' : 'Create New Financial Course'}
                    </h2>
                    <form onSubmit={handleSaveCourse} className="mt-4 space-y-3.5">
                      <div>
                        <label htmlFor="crs-title" className="block text-xs font-semibold text-slate-700">
                          Course Title
                        </label>
                        <input
                          id="crs-title"
                          type="text"
                          required
                          value={courseTitle}
                          onChange={(e) => setCourseTitle(e.target.value)}
                          placeholder="e.g., Household Budgeting & Tax Planning"
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label htmlFor="crs-cat" className="block text-xs font-semibold text-slate-700">
                            Category
                          </label>
                          <select
                            id="crs-cat"
                            value={courseCategoryId}
                            onChange={(e) => setCourseCategoryId(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                          >
                            {categories.map((cat) => (
                              <option key={cat.id} value={cat.id}>
                                {cat.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label htmlFor="crs-level" className="block text-xs font-semibold text-slate-700">
                            Level
                          </label>
                          <select
                            id="crs-level"
                            value={courseLevel}
                            onChange={(e) => setCourseLevel(e.target.value as any)}
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                          >
                            <option value="Foundational">Foundational</option>
                            <option value="Intermediate">Intermediate</option>
                            <option value="Advanced">Advanced</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label htmlFor="crs-sum" className="block text-xs font-semibold text-slate-700">
                          Short Summary
                        </label>
                        <input
                          id="crs-sum"
                          type="text"
                          required
                          value={courseSummary}
                          onChange={(e) => setCourseSummary(e.target.value)}
                          placeholder="One-sentence summary of learning outcomes"
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                        />
                      </div>

                      <div>
                        <label htmlFor="crs-desc" className="block text-xs font-semibold text-slate-700">
                          Detailed Course Description
                        </label>
                        <textarea
                          id="crs-desc"
                          rows={3}
                          required
                          value={courseDescription}
                          onChange={(e) => setCourseDescription(e.target.value)}
                          placeholder="Full educational description..."
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                        />
                      </div>

                      <div>
                        <label htmlFor="crs-thumb" className="block text-xs font-semibold text-slate-700">
                          Course Thumbnail Upload (PNG/JPEG/WebP ≤ 1MB)
                        </label>
                        <input
                          id="crs-thumb"
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleThumbnailUpload}
                          className="mt-1 block w-full text-xs text-slate-600"
                        />
                      </div>

                      <div className="flex items-center gap-2 pt-2">
                        <button
                          type="submit"
                          className="rounded-lg bg-[#0A1124] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                          {editingCourseId ? 'Save Course Changes' : 'Create & Publish Course'}
                        </button>
                        {editingCourseId && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCourseId(null);
                              setCourseTitle('');
                              setCourseSummary('');
                              setCourseDescription('');
                              setCourseThumbnail('');
                            }}
                            className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </form>
                  </div>

                  {/* Create / Edit Course Category Form */}
                  <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        {editingCategoryId ? 'Edit Course Category' : 'Create / Organise Course Category'}
                      </h2>
                      <form onSubmit={handleSaveCategory} className="mt-4 space-y-3">
                        <div>
                          <label htmlFor="cat-name" className="block text-xs font-semibold text-slate-700">
                            Category Name
                          </label>
                          <input
                            id="cat-name"
                            type="text"
                            required
                            value={newCatName}
                            onChange={(e) => setNewCatName(e.target.value)}
                            placeholder="e.g., Retirement & Pension Planning"
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                          />
                        </div>
                        <div>
                          <label htmlFor="cat-desc" className="block text-xs font-semibold text-slate-700">
                            Category Description
                          </label>
                          <input
                            id="cat-desc"
                            type="text"
                            required
                            value={newCatDesc}
                            onChange={(e) => setNewCatDesc(e.target.value)}
                            placeholder="Core concepts covered in this category"
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                          />
                        </div>
                        <div>
                          <label htmlFor="cat-topics" className="block text-xs font-semibold text-slate-700">
                            Subtopics (comma-separated)
                          </label>
                          <input
                            id="cat-topics"
                            type="text"
                            value={newCatTopics}
                            onChange={(e) => setNewCatTopics(e.target.value)}
                            placeholder="Annuities, NPS, Withdrawal rates"
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="submit"
                            className="rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
                          >
                            {editingCategoryId ? 'Save Category Changes' : 'Add Category'}
                          </button>
                          {editingCategoryId && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCategoryId(null);
                                setNewCatName('');
                                setNewCatDesc('');
                                setNewCatTopics('');
                              }}
                              className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </form>
                    </div>

                    {/* Existing Categories List */}
                    <div className="border-t border-slate-100 pt-4 space-y-2">
                      <p className="text-xs font-bold text-slate-700">
                        Existing Categories ({categories.length})
                      </p>
                      <div className="space-y-2">
                        {categories.map((cat) => (
                          <div
                            key={cat.id}
                            className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 truncate">{cat.name}</p>
                              <p className="text-[11px] text-slate-500 truncate">{cat.description}</p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCategoryId(cat.id);
                                  setNewCatName(cat.name);
                                  setNewCatDesc(cat.description);
                                  setNewCatTopics((cat.topics || []).join(', '));
                                }}
                                className="font-semibold text-cyan-700 hover:underline"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteCategory(cat)}
                                className="font-semibold text-red-600 hover:underline"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Existing Courses List */}
                <div className="lg:col-span-7 space-y-4">
                  <h2 className="text-base font-bold text-slate-900">
                    Manage All Courses ({courses.length})
                  </h2>
                  {courses.map((course) => (
                    <div
                      key={course.id}
                      className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-semibold text-cyan-700">{course.level}</span>
                          <span aria-hidden="true">·</span>
                          <span>{course.isPublished ? 'Published' : 'Unpublished'}</span>
                          {course.isArchived && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-600 font-semibold">Archived</span>
                            </>
                          )}
                        </div>
                        <h3 className="text-base font-bold text-slate-900">{course.title}</h3>
                        <p className="text-xs text-slate-600">{course.summary}</p>
                        <p className="text-xs font-mono text-slate-400">
                          {course.chapters.length} Chapters · {course.quizzes.length} Quizzes ·{' '}
                          {course.flashcards.length} Flashcards
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCourseId(course.id);
                            setCourseTitle(course.title);
                            setCourseCategoryId(course.categoryId);
                            setCourseLevel(course.level);
                            setCourseSummary(course.summary);
                            setCourseDescription(course.description);
                            setCourseThumbnail(course.thumbnailUrl || '');
                          }}
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTogglePublishCourse(course)}
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          {course.isPublished ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleArchiveCourse(course)}
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          {course.isArchived ? 'Restore' : 'Archive'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCourse(course)}
                          className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 3. CHAPTER & CONTENT MANAGEMENT */}
            {activeTab === 'chapters' && canManageCourses && (
              <div className="space-y-8">
                <div className="rounded-xl border border-slate-200 bg-white p-6">
                  <label htmlFor="sel-course-chap" className="block text-xs font-semibold text-slate-700">
                    Select Course to Manage (Hierarchy: Courses → Chapters → Content)
                  </label>
                  <select
                    id="sel-course-chap"
                    value={selectedCourse?.id || ''}
                    onChange={(e) => {
                      const c = courses.find((item) => item.id === e.target.value);
                      setSelectedCourseId(e.target.value);
                      setEditingChapterId(null);
                      setEditingContentId(null);
                      if (c?.chapters?.[0]) {
                        setSelectedChapterId(c.chapters[0].id);
                      } else {
                        setSelectedChapterId('');
                      }
                    }}
                    className="mt-2 w-full max-w-md rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-semibold"
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title} ({c.chapters.length} Chapters)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                  {/* Add / Edit Chapter & Content Forms */}
                  <div className="lg:col-span-5 space-y-6">
                    <div className="rounded-xl border border-slate-200 bg-white p-6">
                      <h2 className="text-base font-bold text-slate-900">
                        {editingChapterId ? '1. Edit Chapter' : '1. Add Chapter to Course'}
                      </h2>
                      <form onSubmit={handleSaveChapter} className="mt-4 space-y-3">
                        <div>
                          <label htmlFor="chap-title" className="block text-xs font-semibold text-slate-700">
                            Chapter Title
                          </label>
                          <input
                            id="chap-title"
                            type="text"
                            required
                            value={newChapterTitle}
                            onChange={(e) => setNewChapterTitle(e.target.value)}
                            placeholder="Chapter 3: Advanced Cash Flow Planning"
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                          />
                        </div>
                        <div>
                          <label htmlFor="chap-sum" className="block text-xs font-semibold text-slate-700">
                            Chapter Summary
                          </label>
                          <input
                            id="chap-sum"
                            type="text"
                            value={newChapterSummary}
                            onChange={(e) => setNewChapterSummary(e.target.value)}
                            placeholder="Key concepts covered in this chapter"
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="submit"
                            className="rounded-lg bg-[#0A1124] px-4 py-2 text-xs font-semibold text-white"
                          >
                            {editingChapterId ? 'Save Chapter Changes' : 'Add Chapter'}
                          </button>
                          {editingChapterId && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingChapterId(null);
                                setNewChapterTitle('');
                                setNewChapterSummary('');
                              }}
                              className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </form>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-6">
                      <h2 className="text-base font-bold text-slate-900">
                        {editingContentId
                          ? '2. Edit Learning Content'
                          : '2. Add Learning Content to Chapter'}
                      </h2>
                      <form onSubmit={handleSaveContent} className="mt-4 space-y-3">
                        {!editingContentId && (
                          <div>
                            <label htmlFor="cnt-chap" className="block text-xs font-semibold text-slate-700">
                              Target Chapter
                            </label>
                            <select
                              id="cnt-chap"
                              value={selectedChapterId}
                              onChange={(e) => setSelectedChapterId(e.target.value)}
                              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                            >
                              {selectedCourse?.chapters.map((ch) => (
                                <option key={ch.id} value={ch.id}>
                                  {ch.title}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label htmlFor="cnt-type" className="block text-xs font-semibold text-slate-700">
                              Content Type
                            </label>
                            <select
                              id="cnt-type"
                              value={contentType}
                              onChange={(e) => setContentType(e.target.value as LearningContentType)}
                              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                            >
                              <option value="WRITTEN">Written Lesson</option>
                              <option value="VIDEO">Video Lesson</option>
                              <option value="PDF">PDF Document</option>
                              <option value="PRESENTATION">Presentation</option>
                              <option value="RESOURCE">Other Learning Resource</option>
                            </select>
                          </div>

                          <div>
                            <label htmlFor="cnt-dur" className="block text-xs font-semibold text-slate-700">
                              Duration (Minutes)
                            </label>
                            <input
                              id="cnt-dur"
                              type="number"
                              min={1}
                              value={contentDuration}
                              onChange={(e) => setContentDuration(Number(e.target.value))}
                              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                            />
                          </div>
                        </div>

                        <div>
                          <label htmlFor="cnt-title" className="block text-xs font-semibold text-slate-700">
                            Lesson / Resource Title
                          </label>
                          <input
                            id="cnt-title"
                            type="text"
                            required
                            value={contentTitle}
                            onChange={(e) => setContentTitle(e.target.value)}
                            placeholder="Lesson title"
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                          />
                        </div>

                        <div>
                          <label htmlFor="cnt-body" className="block text-xs font-semibold text-slate-700">
                            Lesson Content / Reference Text (Markdown supported)
                          </label>
                          <textarea
                            id="cnt-body"
                            rows={5}
                            required
                            value={contentBody}
                            onChange={(e) => setContentBody(e.target.value)}
                            placeholder="Structured educational lesson content..."
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                          />
                        </div>

                        <div>
                          <label htmlFor="cnt-media" className="block text-xs font-semibold text-slate-700">
                            Optional Video / Media URL
                          </label>
                          <input
                            id="cnt-media"
                            type="text"
                            value={contentMediaUrl}
                            onChange={(e) => setContentMediaUrl(e.target.value)}
                            placeholder="https://..."
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                          />
                        </div>

                        <div>
                          <label htmlFor="cnt-notes" className="block text-xs font-semibold text-slate-700">
                            Practical Study Note (optional)
                          </label>
                          <input
                            id="cnt-notes"
                            type="text"
                            value={contentNotes}
                            onChange={(e) => setContentNotes(e.target.value)}
                            placeholder="Key takeaway or reference note"
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                          />
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="submit"
                            className="rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
                          >
                            {editingContentId ? 'Save Lesson Changes' : 'Add Learning Content'}
                          </button>
                          {editingContentId && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingContentId(null);
                                setContentTitle('');
                                setContentBody('');
                                setContentMediaUrl('');
                                setContentNotes('');
                                setContentDuration(12);
                              }}
                              className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </form>
                    </div>
                  </div>

                  {/* Current Hierarchy Tree */}
                  <div className="lg:col-span-7 space-y-4">
                    <h2 className="text-base font-bold text-slate-900">
                      {selectedCourse?.title} — Chapters & Learning Content
                    </h2>
                    {selectedCourse?.chapters.map((ch) => (
                      <div key={ch.id} className="rounded-xl border border-slate-200 bg-white p-5">
                        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
                          <div>
                            <h3 className="text-sm font-bold text-slate-900">{ch.title}</h3>
                            <p className="text-xs text-slate-500">{ch.summary}</p>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingChapterId(ch.id);
                                setNewChapterTitle(ch.title);
                                setNewChapterSummary(ch.summary);
                              }}
                              className="text-xs font-semibold text-cyan-700 hover:underline"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await authFetch(`/api/admin/chapters/${ch.id}`, {
                                  method: 'DELETE',
                                });
                                if (res.ok) {
                                  notify(`Removed chapter "${ch.title}".`);
                                  await refreshAll();
                                }
                              }}
                              className="text-xs font-semibold text-red-600 hover:underline"
                            >
                              Remove Chapter
                            </button>
                          </div>
                        </div>

                        <ul className="mt-3 divide-y divide-slate-100 text-xs">
                          {ch.contents.map((cnt) => (
                            <li
                              key={cnt.id}
                              className="py-2.5 flex items-center justify-between gap-4"
                            >
                              <div className="min-w-0">
                                <span className="font-mono font-semibold text-cyan-700 mr-2">
                                  [{cnt.contentType}]
                                </span>
                                <span className="font-medium text-slate-800">{cnt.title}</span>
                              </div>
                              <div className="flex items-center gap-3 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingContentId(cnt.id);
                                    setSelectedChapterId(cnt.chapterId);
                                    setContentTitle(cnt.title);
                                    setContentType(cnt.contentType);
                                    setContentBody(cnt.bodyText);
                                    setContentMediaUrl(cnt.mediaUrl || '');
                                    setContentNotes(cnt.resourceNotes || '');
                                    setContentDuration(cnt.durationMinutes);
                                  }}
                                  className="font-semibold text-cyan-700 hover:underline"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const res = await authFetch(`/api/admin/content/${cnt.id}`, {
                                      method: 'DELETE',
                                    });
                                    if (res.ok) {
                                      notify(`Removed lesson "${cnt.title}".`);
                                      await refreshAll();
                                    }
                                  }}
                                  className="text-red-600 hover:underline"
                                >
                                  Delete
                                </button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 4. QUIZ & QUESTION MANAGEMENT */}
            {activeTab === 'quizzes' && canManageQuizzes && (
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                <div className="lg:col-span-5 space-y-6">
                  <div className="rounded-xl border border-slate-200 bg-white p-6">
                    <h2 className="text-base font-bold text-slate-900">
                      {editingQuizId ? 'Edit Course Quiz' : 'Create Course Quiz'}
                    </h2>
                    <form onSubmit={handleSaveQuiz} className="mt-4 space-y-3">
                      {!editingQuizId && (
                        <div>
                          <label htmlFor="qz-crs" className="block text-xs font-semibold text-slate-700">
                            Course
                          </label>
                          <select
                            id="qz-crs"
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
                        <label htmlFor="qz-title" className="block text-xs font-semibold text-slate-700">
                          Quiz Title
                        </label>
                        <input
                          id="qz-title"
                          type="text"
                          required
                          value={newQuizTitle}
                          onChange={(e) => setNewQuizTitle(e.target.value)}
                          placeholder="Chapter Mastery Assessment"
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        <div className="col-span-2">
                          <label htmlFor="qz-desc" className="block text-xs font-semibold text-slate-700">
                            Description
                          </label>
                          <input
                            id="qz-desc"
                            type="text"
                            value={newQuizDescription}
                            onChange={(e) => setNewQuizDescription(e.target.value)}
                            placeholder="Assessment overview"
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                          />
                        </div>
                        <div>
                          <label htmlFor="qz-pass" className="block text-xs font-semibold text-slate-700">
                            Pass %
                          </label>
                          <input
                            id="qz-pass"
                            type="number"
                            min={10}
                            max={100}
                            value={newQuizPassing}
                            onChange={(e) => setNewQuizPassing(Number(e.target.value))}
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          className="rounded-lg bg-[#0A1124] px-4 py-2 text-xs font-semibold text-white"
                        >
                          {editingQuizId ? 'Save Quiz Changes' : 'Create Quiz'}
                        </button>
                        {editingQuizId && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingQuizId(null);
                              setNewQuizTitle('');
                              setNewQuizDescription('');
                              setNewQuizPassing(60);
                            }}
                            className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </form>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-6">
                    <h2 className="text-base font-bold text-slate-900">
                      {editingQuestionId
                        ? 'Edit Multiple-Choice Question'
                        : 'Add Multiple-Choice Question'}
                    </h2>
                    <form onSubmit={handleSaveQuestion} className="mt-4 space-y-3">
                      {!editingQuestionId && (
                        <div>
                          <label htmlFor="qz-sel" className="block text-xs font-semibold text-slate-700">
                            Target Quiz
                          </label>
                          <select
                            id="qz-sel"
                            value={selectedQuiz?.id || ''}
                            onChange={(e) => setSelectedQuizId(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                          >
                            {allQuizzes.map((q) => (
                              <option key={q.id} value={q.id}>
                                {q.title} ({q.courseTitle})
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <div>
                        <label htmlFor="qq-text" className="block text-xs font-semibold text-slate-700">
                          Question Prompt
                        </label>
                        <input
                          id="qq-text"
                          type="text"
                          required
                          value={qText}
                          onChange={(e) => setQText(e.target.value)}
                          placeholder="Enter question..."
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                        />
                      </div>

                      <div className="space-y-2">
                        <input
                          type="text"
                          required
                          aria-label="Answer option 1"
                          value={qOption1}
                          onChange={(e) => setQOption1(e.target.value)}
                          placeholder="Option 1"
                          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          required
                          aria-label="Answer option 2"
                          value={qOption2}
                          onChange={(e) => setQOption2(e.target.value)}
                          placeholder="Option 2"
                          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          aria-label="Answer option 3"
                          value={qOption3}
                          onChange={(e) => setQOption3(e.target.value)}
                          placeholder="Option 3 (optional)"
                          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          aria-label="Answer option 4"
                          value={qOption4}
                          onChange={(e) => setQOption4(e.target.value)}
                          placeholder="Option 4 (optional)"
                          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label htmlFor="qq-correct" className="block text-xs font-semibold text-slate-700">
                            Correct Answer Option
                          </label>
                          <select
                            id="qq-correct"
                            value={qCorrectIdx}
                            onChange={(e) => setQCorrectIdx(Number(e.target.value))}
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                          >
                            <option value={0}>Option 1</option>
                            <option value={1}>Option 2</option>
                            <option value={2}>Option 3</option>
                            <option value={3}>Option 4</option>
                          </select>
                        </div>

                        <div>
                          <label htmlFor="qq-marks" className="block text-xs font-semibold text-slate-700">
                            Marks
                          </label>
                          <input
                            id="qq-marks"
                            type="number"
                            min={1}
                            value={qMarks}
                            onChange={(e) => setQMarks(Number(e.target.value))}
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-mono"
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="qq-exp" className="block text-xs font-semibold text-slate-700">
                          Answer Explanation
                        </label>
                        <input
                          id="qq-exp"
                          type="text"
                          value={qExplanation}
                          onChange={(e) => setQExplanation(e.target.value)}
                          placeholder="Why this answer is correct..."
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                        />
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          className="rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950"
                        >
                          {editingQuestionId ? 'Save Question Changes' : 'Add Question to Quiz'}
                        </button>
                        {editingQuestionId && (
                          <button
                            type="button"
                            onClick={resetQuestionForm}
                            className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </form>
                  </div>
                </div>

                {/* Quizzes, Questions & Attempt History */}
                <div className="lg:col-span-7 space-y-6">
                  {/* All Quizzes & Their Questions */}
                  <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
                    <h2 className="text-base font-bold text-slate-900">
                      Manage Quizzes & Questions ({allQuizzes.length} Quizzes)
                    </h2>
                    {allQuizzes.map((qz) => (
                      <div
                        key={qz.id}
                        className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-[11px] font-semibold text-cyan-700">
                              {qz.courseTitle} · Pass {qz.passingPercentage}%
                            </p>
                            <h3 className="text-sm font-bold text-slate-900">{qz.title}</h3>
                            <p className="text-xs text-slate-500">{qz.description}</p>
                          </div>
                          <div className="flex items-center gap-2 text-xs shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingQuizId(qz.id);
                                setQuizCourseId(qz.courseId);
                                setNewQuizTitle(qz.title);
                                setNewQuizDescription(qz.description);
                                setNewQuizPassing(qz.passingPercentage);
                              }}
                              className="rounded border border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              Edit Quiz
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteQuiz(qz)}
                              className="rounded border border-red-200 bg-white px-2.5 py-1 font-semibold text-red-700 hover:bg-red-50"
                            >
                              Delete Quiz
                            </button>
                          </div>
                        </div>

                        {qz.questions.length === 0 ? (
                          <p className="text-xs italic text-slate-500">
                            No questions added to this quiz yet.
                          </p>
                        ) : (
                          <ul className="space-y-2 border-t border-slate-200/80 pt-3">
                            {qz.questions.map((question, qIdx) => (
                              <li
                                key={question.id}
                                className="rounded-lg border border-slate-200 bg-white p-3 text-xs space-y-1.5"
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <p className="font-semibold text-slate-900">
                                    Q{qIdx + 1}. {question.questionText}{' '}
                                    <span className="font-mono text-slate-400">
                                      ({question.marks} pts)
                                    </span>
                                  </p>
                                  <div className="flex items-center gap-2 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => startEditQuestion(question)}
                                      className="font-semibold text-cyan-700 hover:underline"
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
                                          ? 'bg-emerald-50 font-semibold text-emerald-800 border border-emerald-200'
                                          : 'bg-slate-50 text-slate-600 border border-slate-200'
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
                    ))}
                  </div>

                  {/* Student Quiz Results History */}
                  <div className="rounded-xl border border-slate-200 bg-white p-6">
                    <h2 className="text-base font-bold text-slate-900">
                      Student Quiz Attempt Results
                    </h2>
                    {adminData.quizResultsHistory.length === 0 ? (
                      <p className="mt-2 text-xs text-slate-500">
                        No student quiz attempts recorded yet.
                      </p>
                    ) : (
                      <div className="mt-4 overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                          <thead className="bg-slate-50">
                            <tr>
                              <th className="px-3 py-2 font-semibold">Student</th>
                              <th className="px-3 py-2 font-semibold">Quiz</th>
                              <th className="px-3 py-2 font-semibold text-right">Marks</th>
                              <th className="px-3 py-2 font-semibold text-right">Percentage</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {adminData.quizResultsHistory.map((r) => (
                              <tr key={r.id}>
                                <td className="px-3 py-2">
                                  {r.studentName} ({r.studentEmail})
                                </td>
                                <td className="px-3 py-2">{r.quizTitle}</td>
                                <td className="px-3 py-2 text-right font-mono tabular-nums">
                                  {r.earnedMarks}/{r.totalMarks}
                                </td>
                                <td className="px-3 py-2 text-right font-mono tabular-nums font-bold text-cyan-700">
                                  {r.scorePercentage}%
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 5. FLASHCARD MANAGEMENT */}
            {activeTab === 'flashcards' && canManageQuizzes && (
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 self-start">
                  <h2 className="text-base font-bold text-slate-900">
                    {editingFlashcardId ? 'Edit Course Flashcard' : 'Create Course Flashcard'}
                  </h2>
                  <form onSubmit={handleSaveFlashcard} className="mt-4 space-y-3">
                    {!editingFlashcardId && (
                      <div>
                        <label htmlFor="fc-crs" className="block text-xs font-semibold text-slate-700">
                          Course
                        </label>
                        <select
                          id="fc-crs"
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
                      <label htmlFor="fc-topic" className="block text-xs font-semibold text-slate-700">
                        Topic Label
                      </label>
                      <input
                        id="fc-topic"
                        type="text"
                        required
                        value={fcTopic}
                        onChange={(e) => setFcTopic(e.target.value)}
                        placeholder="e.g., Compounding / Balance Sheet"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label htmlFor="fc-front" className="block text-xs font-semibold text-slate-700">
                        Front Question
                      </label>
                      <input
                        id="fc-front"
                        type="text"
                        required
                        value={fcFront}
                        onChange={(e) => setFcFront(e.target.value)}
                        placeholder="Question prompt"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label htmlFor="fc-back" className="block text-xs font-semibold text-slate-700">
                        Back Answer
                      </label>
                      <textarea
                        id="fc-back"
                        rows={3}
                        required
                        value={fcBack}
                        onChange={(e) => setFcBack(e.target.value)}
                        placeholder="Concise educational explanation"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        className="rounded-lg bg-[#0A1124] px-4 py-2 text-xs font-semibold text-white"
                      >
                        {editingFlashcardId ? 'Save Flashcard Changes' : 'Save Flashcard'}
                      </button>
                      {editingFlashcardId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingFlashcardId(null);
                            setFcFront('');
                            setFcBack('');
                            setFcTopic('');
                          }}
                          className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </form>
                </div>

                <div className="lg:col-span-7 space-y-4">
                  <h2 className="text-base font-bold text-slate-900">
                    Organised Flashcards by Course
                  </h2>
                  {courses.map((c) => (
                    <div key={c.id} className="rounded-xl border border-slate-200 bg-white p-5">
                      <h3 className="text-sm font-bold text-slate-900">
                        {c.title} ({c.flashcards.length} cards)
                      </h3>
                      <div className="mt-3 space-y-2">
                        {c.flashcards.map((fc) => (
                          <div
                            key={fc.id}
                            className="rounded-lg border border-slate-100 bg-slate-50 p-3 flex items-start justify-between gap-4 text-xs"
                          >
                            <div>
                              <p className="text-[11px] font-semibold text-cyan-700">{fc.topicTag}</p>
                              <p className="font-semibold text-slate-900">Q: {fc.frontQuestion}</p>
                              <p className="mt-1 text-slate-600">A: {fc.backAnswer}</p>
                            </div>
                            <div className="flex items-center gap-2.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingFlashcardId(fc.id);
                                  setFcCourseId(fc.courseId);
                                  setFcTopic(fc.topicTag);
                                  setFcFront(fc.frontQuestion);
                                  setFcBack(fc.backAnswer);
                                }}
                                className="font-semibold text-cyan-700 hover:underline"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteFlashcard(fc.id)}
                                className="text-red-600 hover:underline"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 6. RESOURCES, GLOSSARY & LIVE EVENTS */}
            {activeTab === 'resources' && canManageResources && (
              <AdminResourcesEventsTab
                categories={categories}
                events={adminData.events || []}
                resources={adminData.resources || []}
                glossary={adminData.glossary || []}
                authFetch={authFetch}
                onRefresh={refreshAll}
                notify={notify}
                notifyErr={notifyErr}
              />
            )}

            {/* 7. STUDENT MANAGEMENT & ACCOUNT RECOVERY */}
            {activeTab === 'students' && canManageStudents && (
              <div className="space-y-6">
                {/* Generated Single-Use Password Reset Link Box */}
                {generatedResetLink && (
                  <div className="rounded-xl border border-cyan-300 bg-cyan-50 p-5 space-y-3 text-xs">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-bold text-slate-900">
                          One-Time Password Reset Link Ready for {generatedResetLink.userFullName} ({generatedResetLink.userEmail})
                        </p>
                        <p className="mt-0.5 text-slate-600">
                          Share this link securely with the user. It expires at{' '}
                          <span className="font-mono font-semibold">
                            {new Date(generatedResetLink.expiresAt).toLocaleString()}
                          </span>{' '}
                          and can only be used once.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setGeneratedResetLink(null)}
                        className="text-slate-500 hover:text-slate-800 font-semibold"
                      >
                        Dismiss
                      </button>
                    </div>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        aria-label="Generated password reset URL"
                        value={generatedResetLink.resetUrl}
                        className="flex-1 rounded-lg border border-cyan-200 bg-white px-3 py-2 font-mono text-[11px] text-slate-800"
                      />
                      <button
                        type="button"
                        onClick={handleCopyResetLink}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0A1124] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 shrink-0"
                      >
                        {copiedResetLink ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>Copy Reset Link</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* Pending Password Reset Requests Queue */}
                {pendingResetRequests.length > 0 && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-5 space-y-3">
                    <h2 className="text-sm font-bold text-amber-950">
                      Pending Account Recovery Requests ({pendingResetRequests.length})
                    </h2>
                    <div className="space-y-2">
                      {pendingResetRequests.map((req) => (
                        <div
                          key={req.id}
                          className="rounded-lg border border-amber-200 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-slate-900">
                              {req.fullName || 'CoinEdu User'}{' '}
                              {req.username && (
                                <span className="text-cyan-700">@{req.username}</span>
                              )}
                            </p>
                            <p className="text-slate-500">
                              {req.email} · Requested {new Date(req.requestedAt).toLocaleString()}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleGenerateResetLink(req.userId)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A1124] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                            <span>Generate Reset Link</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="rounded-xl border border-slate-200 bg-white p-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        Registered Students ({studentsList.length})
                      </h2>
                      <p className="text-xs text-slate-500">
                        Search by name, email, or @username; inspect progress, issue password reset links, and manage access.
                      </p>
                    </div>
                    <div className="relative w-full sm:w-80">
                      <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <input
                        type="search"
                        aria-label="Search students"
                        placeholder="Search by name, email, or @username..."
                        value={studentQuery}
                        onChange={(e) => setStudentQuery(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-xs"
                      />
                    </div>
                  </div>

                  {filteredStudents.length === 0 ? (
                    <p className="text-xs text-slate-500 py-8 text-center">
                      No registered student accounts match your filter yet.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                        <thead className="bg-slate-50">
                          <tr>
                            <th className="px-4 py-3 font-semibold">Student</th>
                            <th className="px-4 py-3 font-semibold text-right">Enrolments</th>
                            <th className="px-4 py-3 font-semibold text-right">Completed</th>
                            <th className="px-4 py-3 font-semibold text-right">Avg Quiz Score</th>
                            <th className="px-4 py-3 font-semibold text-right">Access Status</th>
                            <th className="px-4 py-3 font-semibold text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredStudents.map((stu) => (
                            <tr key={stu.id}>
                              <td className="px-4 py-3">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-semibold text-slate-900">
                                    {stu.fullName}
                                  </span>
                                  {stu.username && (
                                    <span className="font-mono text-[11px] font-semibold text-cyan-700">
                                      @{stu.username}
                                    </span>
                                  )}
                                  {stu.hasPendingReset && (
                                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                      Reset Requested
                                    </span>
                                  )}
                                </div>
                                <p className="text-slate-500">{stu.email}</p>
                              </td>
                              <td className="px-4 py-3 text-right font-mono tabular-nums">
                                {stu.enrolmentsCount}
                              </td>
                              <td className="px-4 py-3 text-right font-mono tabular-nums">
                                {stu.completedCoursesCount}
                              </td>
                              <td className="px-4 py-3 text-right font-mono tabular-nums">
                                {stu.quizAttemptsCount > 0 ? `${stu.averageQuizScore}%` : '—'}
                              </td>
                              <td className="px-4 py-3 text-right">
                                <span
                                  className={`font-semibold ${
                                    stu.isActive ? 'text-emerald-700' : 'text-red-600'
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
                                    className="rounded-lg border border-cyan-200 bg-cyan-50/50 px-2.5 py-1 text-xs font-semibold text-cyan-900 hover:bg-cyan-100"
                                  >
                                    Reset Link
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleToggleStudentAccess(stu.id, !stu.isActive)}
                                    className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold hover:bg-slate-50"
                                  >
                                    {stu.isActive ? 'Suspend' : 'Restore'}
                                  </button>
                                </div>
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

            {/* 8. COMMUNITY REPORT MODERATION */}
            {activeTab === 'moderation' && canManageStudents && (
              <AdminModerationTab
                reports={communityReports}
                authFetch={authFetch}
                onRefresh={loadAllAdminData}
                notify={notify}
                notifyErr={notifyErr}
              />
            )}

            {/* 9. ADMINISTRATOR MANAGEMENT & ACTIVITY LOGS */}
            {activeTab === 'admins' && (
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                {canManageAdmins && (
                  <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 self-start">
                    <h2 className="text-base font-bold text-slate-900">
                      Add Administrator & Permissions
                    </h2>
                    <form onSubmit={handleAddAdministrator} className="mt-4 space-y-3">
                      <div>
                        <label htmlFor="new-adm-name" className="block text-xs font-semibold text-slate-700">
                          Full Name
                        </label>
                        <input
                          id="new-adm-name"
                          type="text"
                          required
                          value={newAdminName}
                          onChange={(e) => setNewAdminName(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label htmlFor="new-adm-email" className="block text-xs font-semibold text-slate-700">
                          Email Address
                        </label>
                        <input
                          id="new-adm-email"
                          type="email"
                          required
                          value={newAdminEmail}
                          onChange={(e) => setNewAdminEmail(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label htmlFor="new-adm-pass" className="block text-xs font-semibold text-slate-700">
                          Initial Password (min 8 chars)
                        </label>
                        <input
                          id="new-adm-pass"
                          type="password"
                          required
                          minLength={8}
                          value={newAdminPassword}
                          onChange={(e) => setNewAdminPassword(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                        />
                      </div>

                      <div className="pt-2 space-y-2 text-xs text-slate-700">
                        <p className="font-semibold text-slate-900">Granular Permissions</p>
                        <label className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={permCourses}
                            onChange={(e) => setPermCourses(e.target.checked)}
                          />
                          <span>Manage Courses, Categories & Chapters</span>
                        </label>
                        <label className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={permQuizzes}
                            onChange={(e) => setPermQuizzes(e.target.checked)}
                          />
                          <span>Manage Quizzes & Flashcards</span>
                        </label>
                        <label className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={permResources}
                            onChange={(e) => setPermResources(e.target.checked)}
                          />
                          <span>Manage Resources, Glossary & Live Events</span>
                        </label>
                        <label className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={permStudents}
                            onChange={(e) => setPermStudents(e.target.checked)}
                          />
                          <span>Manage Students, Recovery & Moderation</span>
                        </label>
                        <label className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={permAdmins}
                            onChange={(e) => setPermAdmins(e.target.checked)}
                          />
                          <span>Manage Administrators</span>
                        </label>
                      </div>

                      <button
                        type="submit"
                        className="rounded-lg bg-[#0A1124] px-4 py-2 text-xs font-semibold text-white"
                      >
                        Provision Administrator
                      </button>
                    </form>
                  </div>
                )}

                <div className={`${canManageAdmins ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-6`}>
                  {canManageAdmins && (
                    <div className="rounded-xl border border-slate-200 bg-white p-6">
                      <h2 className="text-base font-bold text-slate-900">
                        Active Administrators ({adminsList.length})
                      </h2>
                      <div className="mt-4 divide-y divide-slate-100 text-xs">
                        {adminsList.map((adm) => {
                          const targetIsSuper = adm.roleName === 'SUPER_ADMIN';
                          const isEditingThis = editingAdminPermsId === adm.id;
                          return (
                            <div key={adm.id} className="py-4 space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-4">
                                <div>
                                  <div className="flex items-center gap-2">
                                    <p className="font-semibold text-slate-900">
                                      {adm.fullName}
                                    </p>
                                    <span
                                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                        targetIsSuper
                                          ? 'bg-amber-100 text-amber-800'
                                          : 'bg-slate-100 text-slate-700'
                                      }`}
                                    >
                                      {adm.roleName}
                                    </span>
                                  </div>
                                  <p className="text-slate-500">{adm.email}</p>
                                </div>

                                <div className="flex items-center gap-2">
                                  {!targetIsSuper && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (isEditingThis) {
                                          setEditingAdminPermsId(null);
                                        } else {
                                          setEditingAdminPermsId(adm.id);
                                          setPermDraft({
                                            canManageCourses: Boolean(adm.permissions?.canManageCourses),
                                            canManageQuizzes: Boolean(adm.permissions?.canManageQuizzes),
                                            canManageStudents: Boolean(adm.permissions?.canManageStudents),
                                            canManageAdmins: Boolean(adm.permissions?.canManageAdmins),
                                            canManageResources: Boolean(adm.permissions?.canManageResources),
                                          });
                                        }
                                      }}
                                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                    >
                                      {isEditingThis ? 'Close' : 'Edit Permissions'}
                                    </button>
                                  )}
                                  {adm.id !== user.id && (!targetIsSuper || isSuperAdmin) && (
                                    <button
                                      type="button"
                                      onClick={() => handleRevokeAdmin(adm.id)}
                                      className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                                    >
                                      Revoke Access
                                    </button>
                                  )}
                                </div>
                              </div>

                              {targetIsSuper ? (
                                <p className="inline-flex items-center gap-1.5 text-[11px] text-amber-700">
                                  <ShieldCheck className="h-3.5 w-3.5" />
                                  <span>
                                    Protected Super Administrator — full platform access cannot be restricted by standard administrators.
                                  </span>
                                </p>
                              ) : isEditingThis ? (
                                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
                                  <p className="font-semibold text-slate-900">
                                    Update Permissions for {adm.fullName}
                                  </p>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    <label className="flex items-center gap-2">
                                      <input
                                        type="checkbox"
                                        checked={permDraft.canManageCourses}
                                        onChange={(e) =>
                                          setPermDraft((p) => ({
                                            ...p,
                                            canManageCourses: e.target.checked,
                                          }))
                                        }
                                      />
                                      <span>Courses & Chapters</span>
                                    </label>
                                    <label className="flex items-center gap-2">
                                      <input
                                        type="checkbox"
                                        checked={permDraft.canManageQuizzes}
                                        onChange={(e) =>
                                          setPermDraft((p) => ({
                                            ...p,
                                            canManageQuizzes: e.target.checked,
                                          }))
                                        }
                                      />
                                      <span>Quizzes & Flashcards</span>
                                    </label>
                                    <label className="flex items-center gap-2">
                                      <input
                                        type="checkbox"
                                        checked={permDraft.canManageResources}
                                        onChange={(e) =>
                                          setPermDraft((p) => ({
                                            ...p,
                                            canManageResources: e.target.checked,
                                          }))
                                        }
                                      />
                                      <span>Resources, Glossary & Events</span>
                                    </label>
                                    <label className="flex items-center gap-2">
                                      <input
                                        type="checkbox"
                                        checked={permDraft.canManageStudents}
                                        onChange={(e) =>
                                          setPermDraft((p) => ({
                                            ...p,
                                            canManageStudents: e.target.checked,
                                          }))
                                        }
                                      />
                                      <span>Students & Moderation</span>
                                    </label>
                                    <label className="flex items-center gap-2">
                                      <input
                                        type="checkbox"
                                        checked={permDraft.canManageAdmins}
                                        onChange={(e) =>
                                          setPermDraft((p) => ({
                                            ...p,
                                            canManageAdmins: e.target.checked,
                                          }))
                                        }
                                      />
                                      <span>Manage Administrators</span>
                                    </label>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleSaveAdminPermissions(adm.id)}
                                    className="rounded-lg bg-[#0A1124] px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                                  >
                                    Save Permissions
                                  </button>
                                </div>
                              ) : (
                                <div className="flex flex-wrap gap-1.5 text-[11px] text-slate-600">
                                  {adm.permissions?.canManageCourses && (
                                    <span className="rounded bg-slate-100 px-2 py-0.5">Courses</span>
                                  )}
                                  {adm.permissions?.canManageQuizzes && (
                                    <span className="rounded bg-slate-100 px-2 py-0.5">Quizzes</span>
                                  )}
                                  {adm.permissions?.canManageResources && (
                                    <span className="rounded bg-slate-100 px-2 py-0.5">Resources & Events</span>
                                  )}
                                  {adm.permissions?.canManageStudents && (
                                    <span className="rounded bg-slate-100 px-2 py-0.5">Students</span>
                                  )}
                                  {adm.permissions?.canManageAdmins && (
                                    <span className="rounded bg-slate-100 px-2 py-0.5">Admins</span>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Audit Activity Logs */}
                  <div className="rounded-xl border border-slate-200 bg-white p-6">
                    <h2 className="text-base font-bold text-slate-900">
                      Platform Security & Activity Logs
                    </h2>
                    <div className="mt-4 max-h-96 overflow-y-auto divide-y divide-slate-100 text-xs">
                      {adminData.activityLogs.map((log) => (
                        <div key={log.id} className="py-2.5 flex items-start justify-between gap-4">
                          <div>
                            <span className="font-mono font-semibold text-cyan-700 mr-2">
                              {log.action}
                            </span>
                            <span className="text-slate-800">{log.details}</span>
                            <p className="text-[11px] text-slate-400">
                              Actor: {log.actorEmail} ({log.actorRole})
                            </p>
                          </div>
                          <span className="font-mono tabular-nums text-[11px] text-slate-400 shrink-0">
                            {new Date(log.createdAt).toLocaleTimeString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
