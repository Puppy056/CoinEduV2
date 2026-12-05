import React, { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  MessageSquare,
  Send,
  Search,
  Trash2,
  Plus,
  X,
  CornerDownRight,
  AtSign,
  Flag,
  CheckCircle2,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { LoadingSkeleton } from './MotionPrimitives';
import { playSoundEffect } from '../utils/soundEffects';
import type { CommunityPost, RoleName } from '../types/models';

interface CommunitySectionProps {
  className?: string;
}

interface CommunityMemberResult {
  id: string;
  fullName: string;
  username: string;
  roleName: RoleName;
}

function formatTimestamp(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const CommunitySection: React.FC<CommunitySectionProps> = ({
  className = '',
}) => {
  const { user, overview, authFetch } = useAuth();
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Member directory search by @username
  const [memberSearch, setMemberSearch] = useState('');
  const [memberResults, setMemberResults] = useState<CommunityMemberResult[]>([]);
  const [memberDropdownOpen, setMemberDropdownOpen] = useState(false);

  // New question form
  const [composerOpen, setComposerOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [courseId, setCourseId] = useState('');
  const [targetUsername, setTargetUsername] = useState('');
  const [submittingPost, setSubmittingPost] = useState(false);

  // Per-post reply state
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [submittingReplyId, setSubmittingReplyId] = useState<string | null>(null);

  // Report state
  const [reportingPostId, setReportingPostId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportedPostIds, setReportedPostIds] = useState<Record<string, boolean>>({});

  const isAllowedRole =
    user !== null &&
    (user.roleName === 'STUDENT' ||
      user.roleName === 'ADMIN' ||
      user.roleName === 'SUPER_ADMIN');

  const isAdmin =
    user !== null &&
    (user.roleName === 'ADMIN' || user.roleName === 'SUPER_ADMIN');

  const loadPosts = useCallback(async () => {
    if (!isAllowedRole) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const res = await authFetch('/api/community/posts');
      if (res.ok) {
        const data = await res.json();
        setPosts(Array.isArray(data.posts) ? data.posts : []);
      } else {
        setError('Unable to load community discussions right now.');
      }
    } catch {
      setError('Network error while loading community discussions.');
    } finally {
      setLoading(false);
    }
  }, [authFetch, isAllowedRole]);

  useEffect(() => {
    void loadPosts();
  }, [loadPosts]);

  // Live @username member lookup
  useEffect(() => {
    if (!isAllowedRole || !memberDropdownOpen) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const res = await authFetch(
          `/api/community/members?q=${encodeURIComponent(memberSearch.replace(/^@+/, ''))}`
        );
        if (res.ok && !cancelled) {
          const data = await res.json();
          setMemberResults(Array.isArray(data.members) ? data.members : []);
        }
      } catch {
        // Ignore transient lookup error
      }
    }, 180);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [memberSearch, memberDropdownOpen, isAllowedRole, authFetch]);

  // Strictly visible only to signed-in students and administrators
  if (!isAllowedRole || !user) {
    return null;
  }

  const courses = overview?.courses || [];

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (title.trim().length < 3 || body.trim().length < 5) {
      setError('Please enter a clear question title and details.');
      return;
    }
    try {
      setSubmittingPost(true);
      const res = await authFetch('/api/community/posts', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          body: body.trim(),
          courseId: courseId || null,
          targetUsername: targetUsername.trim() ? targetUsername.trim().replace(/^@+/, '') : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not publish your question.');
        return;
      }
      if (data.post) {
        setPosts((prev) => [data.post as CommunityPost, ...prev]);
      }
      setTitle('');
      setBody('');
      setCourseId('');
      setTargetUsername('');
      setComposerOpen(false);
      playSoundEffect('success');
    } catch {
      setError('Failed to submit your question. Please try again.');
    } finally {
      setSubmittingPost(false);
    }
  };

  const handleCreateReply = async (e: React.FormEvent, postId: string) => {
    e.preventDefault();
    const draft = (replyDrafts[postId] || '').trim();
    if (draft.length < 2) return;
    setError(null);
    try {
      setSubmittingReplyId(postId);
      const res = await authFetch(`/api/community/posts/${postId}/replies`, {
        method: 'POST',
        body: JSON.stringify({ body: draft }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not post your reply.');
        return;
      }
      if (data.post) {
        setPosts((prev) =>
          prev.map((p) => (p.id === postId ? (data.post as CommunityPost) : p))
        );
      }
      setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
      playSoundEffect('success');
    } catch {
      setError('Failed to post reply. Please try again.');
    } finally {
      setSubmittingReplyId(null);
    }
  };

  const handleDeletePost = async (postId: string) => {
    setError(null);
    try {
      const res = await authFetch(`/api/community/posts/${postId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setPosts((prev) => prev.filter((p) => p.id !== postId));
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.error || 'Unable to delete question.');
      }
    } catch {
      setError('Failed to delete question.');
    }
  };

  const handleDeleteReply = async (postId: string, replyId: string) => {
    setError(null);
    try {
      const res = await authFetch(
        `/api/community/posts/${postId}/replies/${replyId}`,
        { method: 'DELETE' }
      );
      if (res.ok) {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId
              ? { ...p, replies: p.replies.filter((r) => r.id !== replyId) }
              : p
          )
        );
      }
    } catch {
      setError('Failed to delete reply.');
    }
  };

  const handleReportPost = async (e: React.FormEvent, postId: string) => {
    e.preventDefault();
    if (reportReason.trim().length < 3) {
      setError('Please describe why you are reporting this post.');
      return;
    }
    setError(null);
    setNotice(null);
    try {
      setSubmittingReport(true);
      const res = await authFetch(`/api/community/posts/${postId}/report`, {
        method: 'POST',
        body: JSON.stringify({ reason: reportReason.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not submit report.');
        return;
      }
      setReportedPostIds((prev) => ({ ...prev, [postId]: true }));
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, reportsCount: data.reportsCount ?? (p.reportsCount ?? 0) + 1 } : p
        )
      );
      setReportingPostId(null);
      setReportReason('');
      setNotice('Thank you. Your report has been logged for moderator review.');
    } catch {
      setError('Failed to report post. Please try again.');
    } finally {
      setSubmittingReport(false);
    }
  };

  const handleAskMember = (handle: string) => {
    setTargetUsername(handle);
    setComposerOpen(true);
    setMemberDropdownOpen(false);
  };

  const filteredPosts = posts.filter((post) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().replace(/^@+/, '');
    return (
      post.title.toLowerCase().includes(q) ||
      post.body.toLowerCase().includes(q) ||
      post.authorName.toLowerCase().includes(q) ||
      (post.authorUsername || '').toLowerCase().includes(q) ||
      (post.targetUsername || '').toLowerCase().includes(q) ||
      (post.courseTitle || '').toLowerCase().includes(q) ||
      post.replies.some(
        (r) =>
          r.body.toLowerCase().includes(q) ||
          (r.authorUsername || '').toLowerCase().includes(q)
      )
    );
  });

  return (
    <div id="community-section" className={className}>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
            Community
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Ask questions by topic or direct a query to another student using their <span className="font-semibold text-slate-800">@username</span>. Emails remain private.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setComposerOpen((prev) => !prev)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0A1124] px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition-all active:scale-[0.98] shrink-0"
        >
          {composerOpen ? (
            <>
              <X className="h-4 w-4" />
              <span>Close Form</span>
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" />
              <span>Ask a Question</span>
            </>
          )}
        </button>
      </div>

      {error && (
        <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {notice && (
        <div role="status" className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Ask a Question Form */}
      <AnimatePresence>
        {composerOpen && (
          <motion.form
            key="community-composer"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            onSubmit={handleCreatePost}
            className="mt-5 rounded-xl border border-slate-200 bg-white p-6 space-y-4 shadow-xs"
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="md:col-span-2">
                <label
                  htmlFor="community-post-title"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Question Title
                </label>
                <input
                  id="community-post-title"
                  type="text"
                  required
                  minLength={3}
                  maxLength={180}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., How does compounding frequency affect long-term SIP returns?"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="community-post-course"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Related Course (Optional)
                </label>
                <select
                  id="community-post-course"
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                >
                  <option value="">General Finance Question</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="community-post-target"
                className="block text-xs font-semibold text-slate-700"
              >
                Direct to Student / Member by @username (Optional)
              </label>
              <div className="relative mt-1.5 max-w-sm">
                <AtSign className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  id="community-post-target"
                  type="text"
                  value={targetUsername}
                  onChange={(e) => setTargetUsername(e.target.value.replace(/^@+/, ''))}
                  placeholder="e.g., priya_sharma"
                  className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="community-post-body"
                className="block text-xs font-semibold text-slate-700"
              >
                Details
              </label>
              <textarea
                id="community-post-body"
                required
                minLength={5}
                maxLength={3000}
                rows={3}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Explain your question clearly so other students and instructors can help..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingPost}
                className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-60 transition-all active:scale-[0.98]"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{submittingPost ? 'Posting...' : 'Post Question'}</span>
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Search discussions & Find students by @username */}
      <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            aria-label="Search community questions or @username"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search questions, topics, or @username..."
            className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-cyan-600 focus:outline-none"
          />
        </div>

        <div className="relative">
          <Users className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            aria-label="Find student by username"
            value={memberSearch}
            onFocus={() => setMemberDropdownOpen(true)}
            onBlur={() => window.setTimeout(() => setMemberDropdownOpen(false), 180)}
            onChange={(e) => {
              setMemberSearch(e.target.value);
              setMemberDropdownOpen(true);
            }}
            placeholder="Find a CoinEdu member by @username to ask..."
            className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-cyan-600 focus:outline-none"
          />
          {memberDropdownOpen && (
            <div className="absolute z-20 mt-1.5 w-full rounded-xl border border-slate-200 bg-white shadow-lg overflow-hidden">
              {memberResults.length === 0 ? (
                <p className="px-3.5 py-2.5 text-xs text-slate-500">
                  No matching members with a username found.
                </p>
              ) : (
                <ul className="max-h-52 overflow-y-auto divide-y divide-slate-100">
                  {memberResults.map((member) => (
                    <li key={member.id}>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleAskMember(member.username);
                        }}
                        className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left hover:bg-slate-50 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 truncate">
                            {member.fullName}
                          </p>
                          <p className="text-[11px] font-medium text-cyan-700 truncate">
                            @{member.username} · {member.roleName === 'STUDENT' ? 'Student' : 'Admin'}
                          </p>
                        </div>
                        <span className="text-[11px] font-semibold text-slate-700 shrink-0">
                          Ask @{member.username}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Discussions List */}
      <div className="mt-6 space-y-4">
        {loading ? (
          <LoadingSkeleton variant="list" label="Loading community discussions..." />
        ) : filteredPosts.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
            <MessageSquare className="mx-auto h-8 w-8 text-cyan-600" />
            <h3 className="mt-2.5 text-base font-bold text-slate-900">
              {posts.length === 0
                ? 'No community questions yet'
                : 'No matching questions found'}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              {posts.length === 0
                ? 'Be the first to post a question and start a discussion with other CoinEdu learners.'
                : 'Try a different search keyword or post a new question.'}
            </p>
          </div>
        ) : (
          filteredPosts.map((post) => {
            const canDeletePost = isAdmin || post.authorUserId === user.id;
            const authorIsAdmin =
              post.authorRole === 'ADMIN' || post.authorRole === 'SUPER_ADMIN';
            const canReport = post.authorUserId !== user.id && !reportedPostIds[post.id];
            return (
              <motion.article
                key={post.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22 }}
                className="rounded-xl border border-slate-200 bg-white p-6"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                      <span className="font-semibold text-slate-900">
                        {post.authorName}
                      </span>
                      {post.authorUsername && (
                        <button
                          type="button"
                          onClick={() => handleAskMember(post.authorUsername!)}
                          className="font-semibold text-cyan-700 hover:underline"
                        >
                          @{post.authorUsername}
                        </button>
                      )}
                      <span className="text-slate-400">·</span>
                      <span
                        className={`font-semibold ${
                          authorIsAdmin ? 'text-amber-700' : 'text-slate-500'
                        }`}
                      >
                        {authorIsAdmin ? 'Admin' : 'Student'}
                      </span>
                      {post.targetUsername && (
                        <>
                          <span className="text-slate-400">·</span>
                          <span className="font-semibold text-slate-800">
                            To @{post.targetUsername}
                          </span>
                        </>
                      )}
                      {post.courseTitle && (
                        <>
                          <span className="text-slate-400">·</span>
                          <span className="text-cyan-700 font-medium">
                            {post.courseTitle}
                          </span>
                        </>
                      )}
                      <span className="text-slate-400">
                        · {formatTimestamp(post.createdAt)}
                      </span>
                    </div>

                    <h3 className="mt-2 text-base font-bold text-slate-900">
                      {post.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                      {post.body}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {canReport && (
                      <button
                        type="button"
                        onClick={() => {
                          setReportingPostId((prev) => (prev === post.id ? null : post.id));
                          setReportReason('');
                        }}
                        aria-label={`Report "${post.title}"`}
                        title="Report inappropriate content"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-amber-50 hover:text-amber-700 transition-colors"
                      >
                        <Flag className="h-4 w-4" />
                      </button>
                    )}
                    {canDeletePost && (
                      <button
                        type="button"
                        onClick={() => handleDeletePost(post.id)}
                        aria-label={`Delete "${post.title}"`}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Inline Report Form */}
                <AnimatePresence>
                  {reportingPostId === post.id && (
                    <motion.form
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      onSubmit={(e) => handleReportPost(e, post.id)}
                      className="mt-4 overflow-hidden rounded-lg border border-amber-200 bg-amber-50/70 p-3.5 space-y-2.5"
                    >
                      <label
                        htmlFor={`report-reason-${post.id}`}
                        className="block text-xs font-semibold text-amber-900"
                      >
                        Report this discussion to CoinEdu moderators
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          id={`report-reason-${post.id}`}
                          type="text"
                          required
                          minLength={3}
                          maxLength={300}
                          value={reportReason}
                          onChange={(e) => setReportReason(e.target.value)}
                          placeholder="Reason (e.g., spam, misleading financial claim, off-topic)..."
                          className="flex-1 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-amber-600 focus:outline-none"
                        />
                        <div className="flex gap-2">
                          <button
                            type="submit"
                            disabled={submittingReport}
                            className="rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
                          >
                            {submittingReport ? 'Submitting...' : 'Submit Report'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setReportingPostId(null)}
                            className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </motion.form>
                  )}
                </AnimatePresence>

                {/* Replies */}
                <div className="mt-5 border-t border-slate-100 pt-4 space-y-3">
                  {post.replies.length > 0 && (
                    <div className="space-y-2.5">
                      {post.replies.map((reply) => {
                        const canDeleteReply =
                          isAdmin || reply.authorUserId === user.id;
                        const replyIsAdmin =
                          reply.authorRole === 'ADMIN' ||
                          reply.authorRole === 'SUPER_ADMIN';
                        return (
                          <div
                            key={reply.id}
                            className="flex items-start justify-between gap-3 rounded-lg bg-slate-50 px-3.5 py-2.5"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                                <CornerDownRight className="h-3 w-3 text-slate-400 shrink-0" />
                                <span className="font-semibold text-slate-900">
                                  {reply.authorName}
                                </span>
                                {reply.authorUsername && (
                                  <span className="font-semibold text-cyan-700">
                                    @{reply.authorUsername}
                                  </span>
                                )}
                                <span className="text-slate-400">·</span>
                                <span
                                  className={`font-semibold ${
                                    replyIsAdmin ? 'text-amber-700' : 'text-slate-500'
                                  }`}
                                >
                                  {replyIsAdmin ? 'Admin' : 'Student'}
                                </span>
                                <span className="text-slate-400">
                                  · {formatTimestamp(reply.createdAt)}
                                </span>
                              </div>
                              <p className="mt-1 pl-5 text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                                {reply.body}
                              </p>
                            </div>
                            {canDeleteReply && (
                              <button
                                type="button"
                                onClick={() => handleDeleteReply(post.id, reply.id)}
                                aria-label="Delete reply"
                                className="rounded p-1 text-slate-400 hover:text-red-600 transition-colors shrink-0"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Inline Reply Form */}
                  <form
                    onSubmit={(e) => handleCreateReply(e, post.id)}
                    className="flex items-center gap-2 pt-1"
                  >
                    <input
                      type="text"
                      aria-label={`Reply to ${post.title}`}
                      maxLength={2000}
                      value={replyDrafts[post.id] || ''}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({
                          ...prev,
                          [post.id]: e.target.value,
                        }))
                      }
                      placeholder="Write a helpful reply..."
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-cyan-600 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={
                        submittingReplyId === post.id ||
                        !(replyDrafts[post.id] || '').trim()
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A1124] px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 transition-all active:scale-[0.98] shrink-0"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Reply</span>
                    </button>
                  </form>
                </div>
              </motion.article>
            );
          })
        )}
      </div>
    </div>
  );
};
