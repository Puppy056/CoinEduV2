import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock } from 'lucide-react';
import { useAuth, type PublicCourseSummary } from '../context/AuthContext';

interface ActivitySectionProps {
  maxItems?: number;
  className?: string;
}

function formatAddedDate(iso: string): string {
  if (!iso) return 'Recently added';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return 'Recently added';
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export const ActivitySection: React.FC<ActivitySectionProps> = ({
  maxItems = 6,
  className = '',
}) => {
  const { overview } = useAuth();
  const courses = overview?.courses || [];

  const recentCourses: PublicCourseSummary[] = [...courses]
    .sort((a, b) => {
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return timeB - timeA;
    })
    .slice(0, maxItems);

  return (
    <div id="activity-section" className={className}>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
            Activity
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Recently added courses across CoinEdu.
          </p>
        </div>
        <Link
          to="/courses"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-700 hover:text-cyan-800 shrink-0"
        >
          <span>View all courses</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {recentCourses.length === 0 ? (
        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          No new courses have been published yet.
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {recentCourses.map((course) => (
            <div
              key={course.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 hover:border-slate-300 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-cyan-700 truncate">
                    {course.categoryName}
                  </span>
                  <span className="inline-flex items-center gap-1 shrink-0 font-mono tabular-nums text-[11px] text-slate-500">
                    <Clock className="h-3 w-3" />
                    {formatAddedDate(course.createdAt)}
                  </span>
                </div>
                <h3 className="mt-2.5 text-base font-bold text-slate-900">
                  {course.title}
                </h3>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed line-clamp-3">
                  {course.summary}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100">
                <Link
                  to={`/courses/${course.slug}`}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0A1124] px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
                >
                  <span>View Course</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
