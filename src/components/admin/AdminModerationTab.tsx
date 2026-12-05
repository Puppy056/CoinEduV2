import React from 'react';
import { Flag, CheckCircle2, Trash2 } from 'lucide-react';

export interface ModeratedCommunityReport {
  id: string;
  postId: string;
  reason: string;
  createdAt: string;
  reporterName: string;
  reporterEmail: string;
  reporterUsername: string | null;
  post: {
    id: string;
    title: string;
    body: string;
    authorName: string;
    authorUsername: string | null;
    authorRole: string;
    courseTitle: string | null;
    repliesCount: number;
    reportsCount: number;
    createdAt: string;
  } | null;
}

interface AdminModerationTabProps {
  reports: ModeratedCommunityReport[];
  authFetch: (input: string, init?: RequestInit) => Promise<Response>;
  onRefresh: () => Promise<void>;
  notify: (msg: string) => void;
  notifyErr: (msg: string) => void;
}

export const AdminModerationTab: React.FC<AdminModerationTabProps> = ({
  reports,
  authFetch,
  onRefresh,
  notify,
  notifyErr,
}) => {
  const handleDismissReport = async (reportId: string) => {
    const res = await authFetch(`/api/admin/community/reports/${reportId}/dismiss`, {
      method: 'POST',
    });
    if (res.ok) {
      notify('Community report dismissed.');
      await onRefresh();
    } else {
      const data = await res.json().catch(() => ({}));
      notifyErr(data.error || 'Could not dismiss report.');
    }
  };

  const handleDeletePost = async (postId: string) => {
    const res = await authFetch(`/api/admin/community/posts/${postId}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      notify('Reported community post removed.');
      await onRefresh();
    } else {
      const data = await res.json().catch(() => ({}));
      notifyErr(data.error || 'Could not delete community post.');
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Community Report Moderation Queue ({reports.length})
          </h2>
          <p className="text-xs text-slate-500">
            Review student-reported community Q&A posts, dismiss valid discussions, or remove inappropriate posts.
          </p>
        </div>
      </div>

      {reports.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-10 text-center">
          <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
          <p className="mt-2 text-sm font-bold text-slate-900">No Open Community Reports</p>
          <p className="mt-1 text-xs text-slate-500">
            All reported community discussions have been reviewed.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {reports.map((rpt) => (
            <div
              key={rpt.id}
              className="rounded-xl border border-amber-200 bg-amber-50/30 p-5 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <Flag className="h-3.5 w-3.5 text-amber-600" />
                    <span className="font-semibold text-amber-900">
                      Reported by {rpt.reporterName}
                      {rpt.reporterUsername ? ` (@${rpt.reporterUsername})` : ''}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="font-mono text-[11px] text-slate-500">
                      {new Date(rpt.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-800">
                    <strong className="text-slate-900">Reason:</strong> {rpt.reason}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleDismissReport(rpt.id)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Dismiss Report
                  </button>
                  {rpt.post && (
                    <button
                      type="button"
                      onClick={() => handleDeletePost(rpt.post!.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete Post</span>
                    </button>
                  )}
                </div>
              </div>

              {rpt.post ? (
                <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-1.5 text-xs">
                  <div className="flex flex-wrap items-center gap-2 text-slate-500">
                    <span className="font-semibold text-slate-900">{rpt.post.authorName}</span>
                    {rpt.post.authorUsername && (
                      <span className="text-cyan-700">@{rpt.post.authorUsername}</span>
                    )}
                    <span>·</span>
                    <span>{rpt.post.repliesCount} replies</span>
                    {rpt.post.courseTitle && (
                      <>
                        <span>·</span>
                        <span>{rpt.post.courseTitle}</span>
                      </>
                    )}
                  </div>
                  <p className="font-bold text-slate-900">{rpt.post.title}</p>
                  <p className="text-slate-700 whitespace-pre-line">{rpt.post.body}</p>
                </div>
              ) : (
                <p className="text-xs italic text-slate-500">
                  The referenced post has already been deleted. You may dismiss this report.
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
