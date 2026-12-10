import React, { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  FileText,
  Landmark,
  Briefcase,
  Percent,
  Scale,
  PiggyBank,
  LineChart,
  Gamepad2,
  Coins,
  Volume2,
  CheckCircle2,
  Compass,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PUBLIC_TOPICS, matchCourseToTopic } from '../utils/publicChallenges';
import { SectionScroller } from '../components/SectionScroller';

const TOPIC_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  'money-banking': Landmark,
  'business-accounting': Briefcase,
  'loans-interest': Percent,
  'taxes-government': Scale,
  'saving-investing': PiggyBank,
  'financial-markets': LineChart,
};

export const ExplorePage: React.FC = () => {
  const { user, overview, loadingOverview } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const courses = overview?.courses || [];
  const activeTopicId = searchParams.get('topic') || 'all';
  const activeTopic = PUBLIC_TOPICS.find((t) => t.id === activeTopicId) || null;

  const filteredCourses = useMemo(() => {
    if (activeTopicId === 'all') return courses;
    return courses.filter((c) =>
      matchCourseToTopic(
        {
          title: c.title,
          category: c.categoryName,
          description: `${c.summary} ${c.description}`,
        },
        activeTopicId
      )
    );
  }, [courses, activeTopicId]);

  const handleSelectTopic = (topicId: string) => {
    if (topicId === 'all') {
      setSearchParams({});
    } else {
      setSearchParams({ topic: topicId });
    }
  };

  return (
    <div className="bg-slate-50 pb-20">
      {/* Header */}
      <section className="border-b border-slate-800 bg-[#0A1124] text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
          <div className="max-w-3xl">
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white text-balance">
              Explore how money really works.
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-300 leading-relaxed">
              Browse topics at your own pace. Try our calculators and guides right away, or create a free student account for interactive lessons, quizzes, and Coins.
            </p>
          </div>

          <SectionScroller
            items={[
              { id: 'all', label: 'All Topics' },
              ...PUBLIC_TOPICS.map((topic) => ({ id: topic.id, label: topic.title })),
            ]}
            activeId={activeTopicId}
            onChange={handleSelectTopic}
            prevAriaLabel="Previous topic"
            nextAriaLabel="Next topic"
            className="mt-8"
          />
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8 space-y-16">
        {/* Topic Overview Grid (when viewing All) or Focused Topic Banner */}
        {activeTopic ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#0A1124] text-cyan-400">
                {React.createElement(TOPIC_ICONS[activeTopic.id] || Compass, {
                  className: 'h-6 w-6',
                })}
              </div>
              <div>
                <h2 className="font-display text-2xl font-black tracking-tight text-slate-900">
                  {activeTopic.title}
                </h2>
                <p className="mt-1.5 text-sm text-slate-600 max-w-2xl">
                  {activeTopic.shortDescription}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleSelectTopic('all')}
              className="self-start sm:self-center rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              Show All 6 Topics
            </button>
          </div>
        ) : (
          <section aria-labelledby="explore-topics-heading">
            <div>
              <h2
                id="explore-topics-heading"
                className="font-display text-2xl font-black tracking-tight text-slate-900"
              >
                Choose a topic to start
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Select any area to filter matching public courses below.
              </p>
            </div>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {PUBLIC_TOPICS.map((topic) => {
                const Icon = TOPIC_ICONS[topic.id] || Compass;
                const matchCount = courses.filter((c) =>
                  matchCourseToTopic(
                    {
                      title: c.title,
                      category: c.categoryName,
                      description: `${c.summary} ${c.description}`,
                    },
                    topic.id
                  )
                ).length;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => handleSelectTopic(topic.id)}
                    className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 text-left transition-all hover:border-cyan-400 hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-900 group-hover:bg-[#0A1124] group-hover:text-cyan-400 transition-colors">
                          <Icon className="h-5 w-5" />
                        </div>
                        <span className="text-xs font-medium text-slate-400 tabular-nums">
                          {matchCount > 0 ? `${matchCount} course${matchCount === 1 ? '' : 's'}` : 'Topic guide'}
                        </span>
                      </div>
                      <h3 className="mt-4 font-display text-lg font-bold text-slate-900 group-hover:text-cyan-800">
                        {topic.title}
                      </h3>
                      <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                        {topic.shortDescription}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-cyan-700">
                      <span>Explore topic</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Public Course Previews */}
        <section aria-labelledby="course-previews-heading">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2
                id="course-previews-heading"
                className="font-display text-2xl font-black tracking-tight text-slate-900"
              >
                {activeTopic ? `${activeTopic.title} Courses` : 'Course Previews'}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Inspect chapters, lesson counts, and difficulty before you enrol.
              </p>
            </div>
            <Link
              to="/courses"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-700 hover:text-cyan-800"
            >
              <span>View full course catalogue</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loadingOverview && courses.length === 0 ? (
            <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="h-52 animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
                />
              ))}
            </div>
          ) : filteredCourses.length > 0 ? (
            <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filteredCourses.map((course) => (
                <article
                  key={course.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 transition-all hover:border-slate-300 hover:shadow-sm"
                >
                  <div>
                    <p className="text-xs font-semibold text-cyan-700">
                      {course.categoryName} · {course.level} ·{' '}
                      {course.totalMinutes > 0 ? `${course.totalMinutes} min` : 'Self-paced'}
                    </p>
                    <h3 className="mt-2 font-display text-lg font-bold tracking-tight text-slate-900">
                      {course.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-2">
                      {course.summary || course.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                    <span className="text-xs font-medium text-slate-500 tabular-nums">
                      {course.chapterCount} chapters · {course.contentCount} lessons
                    </span>
                    <Link
                      to={`/courses/${course.slug || course.id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 hover:text-cyan-700"
                    >
                      <span>Preview</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-center">
              <p className="font-display text-lg font-bold text-slate-900">
                {activeTopic?.title} concepts are woven across our core courses
              </p>
              <p className="mt-1.5 text-sm text-slate-600 max-w-lg mx-auto">
                Browse the full published curriculum or test real numbers right now using our interactive financial calculators.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => handleSelectTopic('all')}
                  className="rounded-xl bg-[#0A1124] px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Browse All Courses
                </button>
                <Link
                  to="/tools"
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Try Calculators
                </Link>
              </div>
            </div>
          )}
        </section>

        {/* Clear Public Access vs Free Student Account Distinction */}
        <section
          aria-labelledby="access-comparison-heading"
          className="grid grid-cols-1 gap-6 lg:grid-cols-12"
        >
          {/* Open Public Tools */}
          <div className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-7 sm:p-8">
            <h2
              id="access-comparison-heading"
              className="font-display text-2xl font-black tracking-tight text-slate-900"
            >
              No account required to explore
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Jump straight into real financial tools, plain-English guides, and full course outlines.
            </p>

            <div className="mt-6 space-y-3">
              <Link
                to="/tools"
                className="group flex items-center justify-between gap-4 rounded-2xl border border-slate-200 p-4 hover:border-cyan-400 hover:bg-cyan-50/30 transition-colors"
              >
                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-900 group-hover:bg-[#0A1124] group-hover:text-cyan-400 transition-colors">
                    <Calculator className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-display text-sm font-bold text-slate-900">
                      9 Financial Calculators & Simulators
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      SIP, Compound Interest, Loan EMI, Inflation, Savings Goal, Profit & Loss, and more.
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-cyan-700" />
              </Link>

              <Link
                to="/resources"
                className="group flex items-center justify-between gap-4 rounded-2xl border border-slate-200 p-4 hover:border-cyan-400 hover:bg-cyan-50/30 transition-colors"
              >
                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-900 group-hover:bg-[#0A1124] group-hover:text-cyan-400 transition-colors">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-display text-sm font-bold text-slate-900">
                      Guides, Worksheets & Financial Glossary
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Clear definitions for everyday terms, study articles, and built-in Read Aloud audio.
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-cyan-700" />
              </Link>

              <Link
                to="/courses"
                className="group flex items-center justify-between gap-4 rounded-2xl border border-slate-200 p-4 hover:border-cyan-400 hover:bg-cyan-50/30 transition-colors"
              >
                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-900 group-hover:bg-[#0A1124] group-hover:text-cyan-400 transition-colors">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-display text-sm font-bold text-slate-900">
                      Full Course Outlines & Syllabi
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Preview every chapter, learning objective, and time estimate before enrolling.
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-cyan-700" />
              </Link>
            </div>
          </div>

          {/* Free Student Account Features */}
          <div className="lg:col-span-5 flex flex-col justify-between rounded-3xl border border-slate-800 bg-[#0A1124] p-7 sm:p-8 text-white">
            <div>
              <h3 className="font-display text-2xl font-black tracking-tight text-white">
                Save progress & play daily challenges
              </h3>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                Creating a free account takes less than a minute and keeps your learning synced across devices.
              </p>

              <ul className="mt-6 space-y-3.5 text-sm text-slate-200">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-cyan-400 mt-0.5" />
                  <span>Step-by-step interactive lessons inside structured chapters</span>
                </li>
                <li className="flex items-start gap-3">
                  <Gamepad2 className="h-4 w-4 shrink-0 text-cyan-400 mt-0.5" />
                  <span>Daily challenges, quizzes, and spaced-repetition flashcards</span>
                </li>
                <li className="flex items-start gap-3">
                  <Coins className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
                  <span>Earn Coins, streaks, levels, and milestone achievements</span>
                </li>
                <li className="flex items-start gap-3">
                  <Volume2 className="h-4 w-4 shrink-0 text-cyan-400 mt-0.5" />
                  <span>Built-in Read Aloud narration and optional study sound controls</span>
                </li>
              </ul>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to={user ? '/student' : '/register'}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-cyan-300 transition-colors"
              >
                <span>{user ? 'Open Student Portal' : 'Get Started Free'}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              {!user && (
                <Link
                  to="/login"
                  className="px-3 py-2 text-sm font-semibold text-slate-300 hover:text-white transition-colors"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
