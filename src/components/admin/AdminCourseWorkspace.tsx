import React, { useState } from 'react';
import {
  Plus,
  Search,
  ChevronRight,
  FolderOpen,
  BookOpen,
  FileText,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Archive,
} from 'lucide-react';
import { AdminSlideOver } from './AdminSlideOver';
import type {
  CourseCategory,
  Course,
  Chapter,
  LearningContent,
  LearningContentType,
  Quiz,
  Flashcard,
} from '../../types/models';

export interface HydratedAdminCourse extends Course {
  chapters: (Chapter & { contents: LearningContent[] })[];
  quizzes: Quiz[];
  flashcards: Flashcard[];
}

interface AdminCourseWorkspaceProps {
  categories: CourseCategory[];
  courses: HydratedAdminCourse[];
  authFetch: (input: string, init?: RequestInit) => Promise<Response>;
  onRefresh: () => Promise<void>;
  notify: (msg: string) => void;
  notifyErr: (msg: string) => void;
}

type CourseStep = 'courses' | 'chapters' | 'lessons' | 'categories';

export const AdminCourseWorkspace: React.FC<AdminCourseWorkspaceProps> = ({
  categories,
  courses,
  authFetch,
  onRefresh,
  notify,
  notifyErr,
}) => {
  const [step, setStep] = useState<CourseStep>('courses');
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [selectedChapterId, setSelectedChapterId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PUBLISHED' | 'DRAFT' | 'ARCHIVED'>('ALL');

  // Slide-over drawer state
  const [drawer, setDrawer] = useState<
    null | 'course' | 'category' | 'chapter' | 'lesson'
  >(null);

  // Course form state
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [courseTitle, setCourseTitle] = useState('');
  const [courseCategoryId, setCourseCategoryId] = useState(categories[0]?.id || '');
  const [courseLevel, setCourseLevel] = useState<'Foundational' | 'Intermediate' | 'Advanced'>('Foundational');
  const [courseSummary, setCourseSummary] = useState('');
  const [courseDescription, setCourseDescription] = useState('');
  const [courseThumbnail, setCourseThumbnail] = useState('');

  // Category form state
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catTopics, setCatTopics] = useState('');

  // Chapter form state
  const [editingChapterId, setEditingChapterId] = useState<string | null>(null);
  const [chapterTitle, setChapterTitle] = useState('');
  const [chapterSummary, setChapterSummary] = useState('');

  // Lesson form state
  const [editingContentId, setEditingContentId] = useState<string | null>(null);
  const [contentTitle, setContentTitle] = useState('');
  const [contentType, setContentType] = useState<LearningContentType>('WRITTEN');
  const [contentBody, setContentBody] = useState('');
  const [contentMediaUrl, setContentMediaUrl] = useState('');
  const [contentNotes, setContentNotes] = useState('');
  const [contentDuration, setContentDuration] = useState(10);

  const selectedCourse = courses.find((c) => c.id === selectedCourseId) || null;
  const selectedChapter =
    selectedCourse?.chapters.find((ch) => ch.id === selectedChapterId) || null;

  const filteredCourses = courses.filter((c) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      c.title.toLowerCase().includes(q) ||
      c.summary.toLowerCase().includes(q);
    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'ARCHIVED' && c.isArchived) ||
      (statusFilter === 'PUBLISHED' && c.isPublished && !c.isArchived) ||
      (statusFilter === 'DRAFT' && !c.isPublished && !c.isArchived);
    return matchesSearch && matchesStatus;
  });

  const handleThumbnailUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      notifyErr('Only PNG, JPEG, or WebP images are permitted.');
      return;
    }
    if (file.size > 1024 * 1024) {
      notifyErr('Thumbnail image size must be under 1 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setCourseThumbnail(reader.result);
    };
    reader.readAsDataURL(file);
  };

  // Course CRUD
  const openNewCourse = () => {
    setEditingCourseId(null);
    setCourseTitle('');
    setCourseCategoryId(categories[0]?.id || '');
    setCourseLevel('Foundational');
    setCourseSummary('');
    setCourseDescription('');
    setCourseThumbnail('');
    setDrawer('course');
  };

  const openEditCourse = (c: HydratedAdminCourse) => {
    setEditingCourseId(c.id);
    setCourseTitle(c.title);
    setCourseCategoryId(c.categoryId);
    setCourseLevel(c.level);
    setCourseSummary(c.summary);
    setCourseDescription(c.description);
    setCourseThumbnail(c.thumbnailUrl || '');
    setDrawer('course');
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingCourseId ? `/api/admin/courses/${editingCourseId}` : '/api/admin/courses';
    const method = editingCourseId ? 'PUT' : 'POST';
    const res = await authFetch(url, {
      method,
      body: JSON.stringify({
        title: courseTitle,
        categoryId: courseCategoryId || categories[0]?.id,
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
    setDrawer(null);
    notify(editingCourseId ? 'Course updated.' : `Created course "${data.course.title}".`);
    await onRefresh();
  };

  const handleTogglePublish = async (course: Course) => {
    const res = await authFetch(`/api/admin/courses/${course.id}`, {
      method: 'PUT',
      body: JSON.stringify({ isPublished: !course.isPublished }),
    });
    if (res.ok) {
      notify(`Course "${course.title}" is now ${!course.isPublished ? 'Published' : 'Draft'}.`);
      await onRefresh();
    }
  };

  const handleToggleArchive = async (course: Course) => {
    const res = await authFetch(`/api/admin/courses/${course.id}`, {
      method: 'PUT',
      body: JSON.stringify({ isArchived: !course.isArchived }),
    });
    if (res.ok) {
      notify(`Updated archive state for "${course.title}".`);
      await onRefresh();
    }
  };

  const handleDeleteCourse = async (course: Course) => {
    const res = await authFetch(`/api/admin/courses/${course.id}`, { method: 'DELETE' });
    if (res.ok) {
      if (selectedCourseId === course.id) {
        setSelectedCourseId('');
        setStep('courses');
      }
      notify(`Deleted course "${course.title}".`);
      await onRefresh();
    } else {
      const data = await res.json().catch(() => ({}));
      notifyErr(data.error || 'Could not delete course.');
    }
  };

  // Category CRUD
  const openNewCategory = () => {
    setEditingCategoryId(null);
    setCatName('');
    setCatDesc('');
    setCatTopics('');
    setDrawer('category');
  };

  const openEditCategory = (cat: CourseCategory) => {
    setEditingCategoryId(cat.id);
    setCatName(cat.name);
    setCatDesc(cat.description);
    setCatTopics((cat.topics || []).join(', '));
    setDrawer('category');
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const topics = catTopics
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const url = editingCategoryId
      ? `/api/admin/categories/${editingCategoryId}`
      : '/api/admin/categories';
    const method = editingCategoryId ? 'PUT' : 'POST';
    const res = await authFetch(url, {
      method,
      body: JSON.stringify({ name: catName, description: catDesc, topics }),
    });
    const data = await res.json();
    if (!res.ok) {
      notifyErr(data.error || 'Could not save category.');
      return;
    }
    setDrawer(null);
    notify(
      editingCategoryId
        ? `Updated category "${data.category.name}".`
        : `Created category "${data.category.name}".`
    );
    await onRefresh();
  };

  const handleDeleteCategory = async (cat: CourseCategory) => {
    const res = await authFetch(`/api/admin/categories/${cat.id}`, { method: 'DELETE' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      notifyErr(data.error || 'Could not delete category.');
      return;
    }
    notify(`Deleted category "${cat.name}".`);
    await onRefresh();
  };

  // Chapter CRUD
  const openNewChapter = () => {
    setEditingChapterId(null);
    setChapterTitle('');
    setChapterSummary('');
    setDrawer('chapter');
  };

  const openEditChapter = (ch: Chapter) => {
    setEditingChapterId(ch.id);
    setChapterTitle(ch.title);
    setChapterSummary(ch.summary || '');
    setDrawer('chapter');
  };

  const handleSaveChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse) return;
    const url = editingChapterId
      ? `/api/admin/chapters/${editingChapterId}`
      : '/api/admin/chapters';
    const method = editingChapterId ? 'PUT' : 'POST';
    const res = await authFetch(url, {
      method,
      body: JSON.stringify({
        courseId: selectedCourse.id,
        title: chapterTitle,
        summary: chapterSummary,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notifyErr(data.error || 'Failed to save chapter.');
      return;
    }
    setDrawer(null);
    notify(
      editingChapterId
        ? `Updated chapter "${data.chapter.title}".`
        : `Added chapter "${data.chapter.title}".`
    );
    await onRefresh();
  };

  const handleDeleteChapter = async (ch: Chapter) => {
    const res = await authFetch(`/api/admin/chapters/${ch.id}`, { method: 'DELETE' });
    if (res.ok) {
      if (selectedChapterId === ch.id) {
        setSelectedChapterId('');
        setStep('chapters');
      }
      notify(`Removed chapter "${ch.title}".`);
      await onRefresh();
    } else {
      const data = await res.json().catch(() => ({}));
      notifyErr(data.error || 'Could not remove chapter.');
    }
  };

  // Lesson / Learning Content CRUD
  const openNewLesson = () => {
    setEditingContentId(null);
    setContentTitle('');
    setContentType('WRITTEN');
    setContentBody('');
    setContentMediaUrl('');
    setContentNotes('');
    setContentDuration(10);
    setDrawer('lesson');
  };

  const openEditLesson = (cnt: LearningContent) => {
    setEditingContentId(cnt.id);
    setContentTitle(cnt.title);
    setContentType(cnt.contentType);
    setContentBody(cnt.bodyText);
    setContentMediaUrl(cnt.mediaUrl || '');
    setContentNotes(cnt.resourceNotes || '');
    setContentDuration(cnt.durationMinutes);
    setDrawer('lesson');
  };

  const handleSaveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse || !selectedChapter) return;
    const url = editingContentId
      ? `/api/admin/content/${editingContentId}`
      : '/api/admin/content';
    const method = editingContentId ? 'PUT' : 'POST';
    const res = await authFetch(url, {
      method,
      body: JSON.stringify({
        courseId: selectedCourse.id,
        chapterId: selectedChapter.id,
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
    setDrawer(null);
    notify(
      editingContentId
        ? `Updated lesson "${data.content.title}".`
        : `Added lesson "${data.content.title}".`
    );
    await onRefresh();
  };

  const handleDeleteLesson = async (cnt: LearningContent) => {
    const res = await authFetch(`/api/admin/content/${cnt.id}`, { method: 'DELETE' });
    if (res.ok) {
      notify(`Deleted lesson "${cnt.title}".`);
      await onRefresh();
    } else {
      const data = await res.json().catch(() => ({}));
      notifyErr(data.error || 'Could not delete lesson.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Step-by-Step Breadcrumb & Mode Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E6E3DC] bg-white px-5 py-4">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setStep('courses')}
            className={`font-semibold transition-colors ${
              step === 'courses' ? 'text-[#15131B]' : 'text-[#6D28D9] hover:underline'
            }`}
          >
            Courses ({courses.length})
          </button>
          {selectedCourse && (step === 'chapters' || step === 'lessons') && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-[#6E6A7C]" />
              <button
                type="button"
                onClick={() => setStep('chapters')}
                className={`font-semibold transition-colors ${
                  step === 'chapters' ? 'text-[#15131B]' : 'text-[#6D28D9] hover:underline'
                }`}
              >
                {selectedCourse.title}
              </button>
            </>
          )}
          {selectedChapter && step === 'lessons' && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-[#6E6A7C]" />
              <span className="font-semibold text-[#15131B]">{selectedChapter.title}</span>
            </>
          )}
          {step === 'categories' && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-[#6E6A7C]" />
              <span className="font-semibold text-[#15131B]">Categories</span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setStep(step === 'categories' ? 'courses' : 'categories')}
            className="rounded-lg border border-[#DDD9D0] bg-white px-3 py-1.5 text-xs font-semibold text-[#474454] hover:bg-[#FAF9F6]"
          >
            {step === 'categories' ? 'Back to Courses' : `Manage Categories (${categories.length})`}
          </button>

          {step === 'courses' && (
            <button
              type="button"
              onClick={openNewCourse}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#15131B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#262330] whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5 text-[#C4B5FD]" />
              <span>New Course</span>
            </button>
          )}
          {step === 'categories' && (
            <button
              type="button"
              onClick={openNewCategory}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#15131B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#262330] whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5 text-[#C4B5FD]" />
              <span>New Category</span>
            </button>
          )}
          {step === 'chapters' && selectedCourse && (
            <button
              type="button"
              onClick={openNewChapter}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#15131B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#262330] whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5 text-[#C4B5FD]" />
              <span>Add Chapter</span>
            </button>
          )}
          {step === 'lessons' && selectedChapter && (
            <button
              type="button"
              onClick={openNewLesson}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#15131B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#262330] whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5 text-[#C4B5FD]" />
              <span>Add Learning Content</span>
            </button>
          )}
        </div>
      </div>

      {/* STEP 1: COURSES LIST */}
      {step === 'courses' && (
        <div className="rounded-xl border border-[#E6E3DC] bg-white overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E6E3DC] p-4">
            <div className="relative w-full sm:w-80">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6E6A7C]" />
              <input
                type="search"
                aria-label="Search courses"
                placeholder="Search courses..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-lg border border-[#DDD9D0] pl-9 pr-3 py-2 text-xs focus:border-[#6D28D9] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['ALL', 'PUBLISHED', 'DRAFT', 'ARCHIVED'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                    statusFilter === st
                      ? 'bg-[#15131B] text-white'
                      : 'border border-[#E6E3DC] text-[#474454] hover:bg-[#FAF9F6]'
                  }`}
                >
                  {st === 'ALL' ? 'All' : st.charAt(0) + st.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>

          {filteredCourses.length === 0 ? (
            <div className="p-10 text-center text-xs text-[#6E6A7C]">
              No courses match your current search or filter.
            </div>
          ) : (
            <div className="divide-y divide-[#E6E3DC]">
              {filteredCourses.map((c) => {
                const catName =
                  categories.find((cat) => cat.id === c.categoryId)?.name || 'Uncategorized';
                const totalLessons = c.chapters.reduce((sum, ch) => sum + ch.contents.length, 0);
                return (
                  <div
                    key={c.id}
                    className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FAF9F6] transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-[#6D28D9]">{catName}</span>
                        <span className="text-[#DDD9D0]">·</span>
                        <span className="text-[#474454]">{c.level}</span>
                        <span className="text-[#DDD9D0]">·</span>
                        <span
                          className={`font-semibold ${
                            c.isArchived
                              ? 'text-[#6E6A7C]'
                              : c.isPublished
                              ? 'text-emerald-700'
                              : 'text-amber-700'
                          }`}
                        >
                          {c.isArchived ? 'Archived' : c.isPublished ? 'Published' : 'Draft'}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-[#15131B]">{c.title}</h3>
                      <p className="text-xs text-[#6E6A7C] line-clamp-1">{c.summary}</p>
                      <p className="font-mono text-[11px] tabular-nums text-[#6E6A7C]">
                        {c.chapters.length} chapters · {totalLessons} lessons · {c.quizzes.length} quizzes · {c.flashcards.length} flashcards
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCourseId(c.id);
                          setStep('chapters');
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#15131B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#262330]"
                      >
                        <FolderOpen className="h-3.5 w-3.5 text-[#C4B5FD]" />
                        <span>Manage Chapters</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditCourse(c)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#DDD9D0] bg-white px-3 py-2 text-xs font-semibold text-[#474454] hover:bg-[#FAF9F6]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(c)}
                        title={c.isPublished ? 'Unpublish course' : 'Publish course'}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E6E3DC] bg-white px-2.5 py-2 text-xs font-semibold text-[#474454] hover:bg-[#FAF9F6]"
                      >
                        {c.isPublished ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        <span>{c.isPublished ? 'Unpublish' : 'Publish'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleArchive(c)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E6E3DC] bg-white px-2.5 py-2 text-xs font-semibold text-[#474454] hover:bg-[#FAF9F6]"
                      >
                        <Archive className="h-3.5 w-3.5" />
                        <span>{c.isArchived ? 'Restore' : 'Archive'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCourse(c)}
                        aria-label={`Delete ${c.title}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* STEP 2: CHAPTERS FOR SELECTED COURSE */}
      {step === 'chapters' && selectedCourse && (
        <div className="rounded-xl border border-[#E6E3DC] bg-white overflow-hidden">
          <div className="border-b border-[#E6E3DC] bg-[#FAF9F6] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#6D28D9]">
                Step 2 · Chapters in Course
              </p>
              <h2 className="text-base font-semibold text-[#15131B]">{selectedCourse.title}</h2>
            </div>
            <span className="font-mono text-xs tabular-nums text-[#6E6A7C]">
              {selectedCourse.chapters.length} chapters
            </span>
          </div>

          {selectedCourse.chapters.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <BookOpen className="mx-auto h-7 w-7 text-[#6E6A7C]" />
              <p className="text-sm font-semibold text-[#15131B]">No chapters in this course yet</p>
              <p className="text-xs text-[#6E6A7C]">
                Add your first chapter, then attach written lessons, presentations, or videos inside it.
              </p>
              <button
                type="button"
                onClick={openNewChapter}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#15131B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#262330]"
              >
                <Plus className="h-3.5 w-3.5 text-[#C4B5FD]" />
                <span>Add First Chapter</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#E6E3DC]">
              {selectedCourse.chapters.map((ch, idx) => (
                <div
                  key={ch.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAF9F6]"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-[#6D28D9]">
                        Chapter {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="text-[#DDD9D0]">·</span>
                      <span className="font-mono tabular-nums text-[#6E6A7C]">
                        {ch.contents.length} learning items
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-[#15131B]">{ch.title}</h3>
                    {ch.summary && <p className="text-xs text-[#6E6A7C]">{ch.summary}</p>}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedChapterId(ch.id);
                        setStep('lessons');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#15131B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#262330]"
                    >
                      <FileText className="h-3.5 w-3.5 text-[#C4B5FD]" />
                      <span>Manage Content</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditChapter(ch)}
                      className="rounded-lg border border-[#DDD9D0] bg-white px-3 py-2 text-xs font-semibold text-[#474454] hover:bg-[#FAF9F6]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteChapter(ch)}
                      className="rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* STEP 3: LEARNING CONTENT FOR SELECTED CHAPTER */}
      {step === 'lessons' && selectedCourse && selectedChapter && (
        <div className="rounded-xl border border-[#E6E3DC] bg-white overflow-hidden">
          <div className="border-b border-[#E6E3DC] bg-[#FAF9F6] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#6D28D9]">
                Step 3 · Learning Content in Chapter
              </p>
              <h2 className="text-base font-semibold text-[#15131B]">
                {selectedCourse.title} — {selectedChapter.title}
              </h2>
            </div>
            <span className="font-mono text-xs tabular-nums text-[#6E6A7C]">
              {selectedChapter.contents.length} items
            </span>
          </div>

          {selectedChapter.contents.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <FileText className="mx-auto h-7 w-7 text-[#6E6A7C]" />
              <p className="text-sm font-semibold text-[#15131B]">No learning items in this chapter yet</p>
              <p className="text-xs text-[#6E6A7C]">
                Add written lessons, presentations, PDFs, or videos. Students can also listen to written lessons via Read Aloud.
              </p>
              <button
                type="button"
                onClick={openNewLesson}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#15131B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#262330]"
              >
                <Plus className="h-3.5 w-3.5 text-[#C4B5FD]" />
                <span>Add First Learning Item</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#E6E3DC]">
              {selectedChapter.contents.map((cnt, idx) => (
                <div
                  key={cnt.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAF9F6]"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs font-mono">
                      <span className="text-[#6E6A7C]">#{String(idx + 1).padStart(2, '0')}</span>
                      <span className="font-semibold text-[#6D28D9]">{cnt.contentType}</span>
                      <span className="text-[#DDD9D0]">·</span>
                      <span className="tabular-nums text-[#6E6A7C]">{cnt.durationMinutes} min</span>
                    </div>
                    <h3 className="text-sm font-semibold text-[#15131B]">{cnt.title}</h3>
                    <p className="text-xs text-[#6E6A7C] line-clamp-1">{cnt.bodyText}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditLesson(cnt)}
                      className="rounded-lg border border-[#DDD9D0] bg-white px-3 py-1.5 text-xs font-semibold text-[#474454] hover:bg-[#FAF9F6]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteLesson(cnt)}
                      className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CATEGORIES MANAGEMENT */}
      {step === 'categories' && (
        <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900">{cat.name}</h3>
                <p className="text-xs text-slate-600">{cat.description}</p>
                {cat.topics?.length > 0 && (
                  <p className="text-[11px] text-slate-400">Topics: {cat.topics.join(', ')}</p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openEditCategory(cat)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteCategory(cat)}
                  className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SLIDE-OVER DRAWERS (Open Only When Triggered) */}
      <AdminSlideOver
        open={drawer === 'course'}
        title={editingCourseId ? 'Edit Course' : 'Create Financial Course'}
        subtitle="Configure core curriculum metadata and thumbnail."
        onClose={() => setDrawer(null)}
      >
        <form onSubmit={handleSaveCourse} className="space-y-4">
          <div>
            <label htmlFor="adm-crs-title" className="block text-xs font-semibold text-slate-700">
              Course Title
            </label>
            <input
              id="adm-crs-title"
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
              <label htmlFor="adm-crs-cat" className="block text-xs font-semibold text-slate-700">
                Category
              </label>
              <select
                id="adm-crs-cat"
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
              <label htmlFor="adm-crs-lvl" className="block text-xs font-semibold text-slate-700">
                Level
              </label>
              <select
                id="adm-crs-lvl"
                value={courseLevel}
                onChange={(e) => setCourseLevel(e.target.value as typeof courseLevel)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="Foundational">Foundational</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="adm-crs-sum" className="block text-xs font-semibold text-slate-700">
              Short Summary
            </label>
            <input
              id="adm-crs-sum"
              type="text"
              required
              value={courseSummary}
              onChange={(e) => setCourseSummary(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label htmlFor="adm-crs-desc" className="block text-xs font-semibold text-slate-700">
              Detailed Description
            </label>
            <textarea
              id="adm-crs-desc"
              rows={4}
              required
              value={courseDescription}
              onChange={(e) => setCourseDescription(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label htmlFor="adm-crs-thumb" className="block text-xs font-semibold text-slate-700">
              Thumbnail Image (PNG/JPEG/WebP ≤ 1MB)
            </label>
            <input
              id="adm-crs-thumb"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleThumbnailUpload}
              className="mt-1 block w-full text-xs text-slate-600"
            />
          </div>
          <div className="flex items-center gap-2 pt-3 border-t border-[#E6E3DC]">
            <button
              type="submit"
              className="rounded-lg bg-[#15131B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#262330]"
            >
              {editingCourseId ? 'Save Changes' : 'Create & Publish Course'}
            </button>
            <button
              type="button"
              onClick={() => setDrawer(null)}
              className="rounded-lg border border-[#DDD9D0] px-3.5 py-2 text-xs font-semibold text-[#474454]"
            >
              Cancel
            </button>
          </div>
        </form>
      </AdminSlideOver>

      <AdminSlideOver
        open={drawer === 'category'}
        title={editingCategoryId ? 'Edit Category' : 'Create Course Category'}
        onClose={() => setDrawer(null)}
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          <div>
            <label htmlFor="adm-cat-name" className="block text-xs font-semibold text-slate-700">
              Category Name
            </label>
            <input
              id="adm-cat-name"
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label htmlFor="adm-cat-desc" className="block text-xs font-semibold text-slate-700">
              Description
            </label>
            <textarea
              id="adm-cat-desc"
              rows={3}
              required
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label htmlFor="adm-cat-topics" className="block text-xs font-semibold text-slate-700">
              Subtopics (comma-separated)
            </label>
            <input
              id="adm-cat-topics"
              type="text"
              value={catTopics}
              onChange={(e) => setCatTopics(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
            <button
              type="submit"
              className="rounded-lg bg-[#15131B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#262330]"
            >
              {editingCategoryId ? 'Save Category' : 'Create Category'}
            </button>
            <button
              type="button"
              onClick={() => setDrawer(null)}
              className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
          </div>
        </form>
      </AdminSlideOver>

      <AdminSlideOver
        open={drawer === 'chapter'}
        title={editingChapterId ? 'Edit Chapter' : 'Add Chapter'}
        subtitle={selectedCourse ? `Course: ${selectedCourse.title}` : undefined}
        onClose={() => setDrawer(null)}
      >
        <form onSubmit={handleSaveChapter} className="space-y-4">
          <div>
            <label htmlFor="adm-ch-title" className="block text-xs font-semibold text-slate-700">
              Chapter Title
            </label>
            <input
              id="adm-ch-title"
              type="text"
              required
              value={chapterTitle}
              onChange={(e) => setChapterTitle(e.target.value)}
              placeholder="e.g., Chapter 1: Cash Flow & Budgeting"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label htmlFor="adm-ch-sum" className="block text-xs font-semibold text-slate-700">
              Chapter Summary
            </label>
            <textarea
              id="adm-ch-sum"
              rows={3}
              value={chapterSummary}
              onChange={(e) => setChapterSummary(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
            <button
              type="submit"
              className="rounded-lg bg-[#15131B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#262330]"
            >
              {editingChapterId ? 'Save Chapter' : 'Add Chapter'}
            </button>
            <button
              type="button"
              onClick={() => setDrawer(null)}
              className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
          </div>
        </form>
      </AdminSlideOver>

      <AdminSlideOver
        open={drawer === 'lesson'}
        title={editingContentId ? 'Edit Learning Content' : 'Add Learning Content'}
        subtitle={selectedChapter ? `Chapter: ${selectedChapter.title}` : undefined}
        onClose={() => setDrawer(null)}
      >
        <form onSubmit={handleSaveLesson} className="space-y-4">
          <div>
            <label htmlFor="adm-lsn-title" className="block text-xs font-semibold text-slate-700">
              Lesson / Resource Title
            </label>
            <input
              id="adm-lsn-title"
              type="text"
              required
              value={contentTitle}
              onChange={(e) => setContentTitle(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="adm-lsn-type" className="block text-xs font-semibold text-slate-700">
                Content Format
              </label>
              <select
                id="adm-lsn-type"
                value={contentType}
                onChange={(e) => setContentType(e.target.value as LearningContentType)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="WRITTEN">Written Lesson</option>
                <option value="VIDEO">Video Lesson</option>
                <option value="PRESENTATION">Presentation</option>
                <option value="PDF">PDF Material</option>
                <option value="RESOURCE">Study Resource</option>
              </select>
            </div>
            <div>
              <label htmlFor="adm-lsn-dur" className="block text-xs font-semibold text-slate-700">
                Duration (Minutes)
              </label>
              <input
                id="adm-lsn-dur"
                type="number"
                min={1}
                value={contentDuration}
                onChange={(e) => setContentDuration(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
              />
            </div>
          </div>
          {contentType !== 'WRITTEN' && (
            <div>
              <label htmlFor="adm-lsn-url" className="block text-xs font-semibold text-slate-700">
                Optional Media / File URL
              </label>
              <input
                id="adm-lsn-url"
                type="url"
                value={contentMediaUrl}
                onChange={(e) => setContentMediaUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          )}
          <div>
            <label htmlFor="adm-lsn-body" className="block text-xs font-semibold text-slate-700">
              Lesson Content (Markdown supported)
            </label>
            <textarea
              id="adm-lsn-body"
              rows={7}
              required
              value={contentBody}
              onChange={(e) => setContentBody(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label htmlFor="adm-lsn-notes" className="block text-xs font-semibold text-slate-700">
              Practical Study Note (optional)
            </label>
            <textarea
              id="adm-lsn-notes"
              rows={2}
              value={contentNotes}
              onChange={(e) => setContentNotes(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
            <button
              type="submit"
              className="rounded-lg bg-[#15131B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#262330]"
            >
              {editingContentId ? 'Save Content Changes' : 'Add Learning Content'}
            </button>
            <button
              type="button"
              onClick={() => setDrawer(null)}
              className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
          </div>
        </form>
      </AdminSlideOver>
    </div>
  );
};
