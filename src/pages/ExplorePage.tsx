import React, { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PUBLIC_TOPICS, matchCourseToTopic } from '../utils/publicChallenges';
import { SectionScroller } from '../components/SectionScroller';
import { CourseArtwork } from '../components/CourseArtwork';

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
    <div className="bg-[#FAF9F6] text-[#15131B] pb-24">
      {/* Editorial Header */}
      <section className="border-b border-[#E6E3DC] bg-[#FAF9F6]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold tracking-[-0.025em] leading-[1.1] text-[#15131B]">
                Explore how money works.
              </h1>
              <p className="mt-4 text-base sm:text-[1.0625rem] text-[#474454] leading-relaxed">
                Browse subjects at your own pace. Calculators and guides are open right away, and a free student account saves your progress.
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
              variant="light"
              className="lg:max-w-sm"
            />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8 space-y-20">
        {/* Subject Directory (Editorial 2-Column Index) or Focused Topic Header */}
        {activeTopic ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-[#E6E3DC] pb-8">
            <div className="max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#15131B]">
                {activeTopic.title}
              </h2>
              <p className="mt-2 text-[15px] text-[#474454] leading-relaxed">
                {activeTopic.shortDescription}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleSelectTopic('all')}
              className="self-start sm:self-end text-sm font-medium text-[#6D28D9] hover:text-[#5B21B6] underline underline-offset-4 whitespace-nowrap"
            >
              Show all subjects
            </button>
          </div>
        ) : (
          <section aria-labelledby="explore-topics-heading">
            <div className="max-w-xl">
              <h2
                id="explore-topics-heading"
                className="text-2xl sm:text-[1.75rem] font-semibold tracking-tight text-[#15131B]"
              >
                Choose a subject
              </h2>
              <p className="mt-1.5 text-[15px] text-[#474454]">
                Select any subject to filter the curated courses below.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-x-14 border-b border-[#E6E3DC]">
              {PUBLIC_TOPICS.map((topic, idx) => (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => handleSelectTopic(topic.id)}
                  className="group flex items-start justify-between gap-6 border-t border-[#E6E3DC] py-6 text-left transition-colors hover:bg-white/60 px-2 -mx-2"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <span className="font-mono text-xs font-medium text-[#6D28D9] pt-1 shrink-0">
                      0{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-lg font-semibold text-[#15131B] group-hover:text-[#6D28D9] transition-colors">
                        {topic.title}
                      </h3>
                      <p className="mt-1 text-[15px] text-[#474454] leading-relaxed">
                        {topic.shortDescription}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-[#8D889B] group-hover:text-[#6D28D9] group-hover:translate-x-0.5 transition-all" />
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Curated Courses */}
        <section aria-labelledby="course-previews-heading">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E6E3DC] pb-5">
            <div>
              <h2
                id="course-previews-heading"
                className="text-2xl sm:text-[1.75rem] font-semibold tracking-tight text-[#15131B]"
              >
                {activeTopic ? `${activeTopic.title} courses` : 'Curated courses'}
              </h2>
              <p className="mt-1 text-[15px] text-[#474454]">
                Structured lessons built around real decisions—free for registered learners.
              </p>
            </div>
            <Link
              to="/courses"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#15131B] hover:text-[#6D28D9] transition-colors"
            >
              <span>View all courses</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loadingOverview && courses.length === 0 ? (
            <div className="mt-8 grid grid-cols-1 gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((idx) => (
                <div key={idx} className="space-y-4">
                  <div className="aspect-[16/10] w-full animate-pulse rounded-xl bg-[#ECE9E2]" />
                  <div className="h-5 w-2/3 animate-pulse rounded bg-[#ECE9E2]" />
                  <div className="h-10 w-full animate-pulse rounded bg-[#ECE9E2]" />
                </div>
              ))}
            </div>
          ) : filteredCourses.length > 0 ? (
            <div className="mt-8 grid grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
              {filteredCourses.map((course) => (
                <article key={course.id} className="group flex flex-col justify-between">
                  <div>
                    <Link
                      to={`/courses/${course.slug || course.id}`}
                      className="block overflow-hidden rounded-xl border border-[#E6E3DC]"
                    >
                      <CourseArtwork
                        title={course.title}
                        categoryName={course.categoryName}
                        slug={course.slug}
                        thumbnailUrl={course.thumbnailUrl}
                      />
                    </Link>

                    <div className="mt-4">
                      {course.level && (
                        <p className="text-xs font-medium text-[#6D28D9]">
                          {course.level}
                        </p>
                      )}
                      <h3 className="mt-1 text-xl font-semibold tracking-tight text-[#15131B] group-hover:text-[#6D28D9] transition-colors">
                        <Link to={`/courses/${course.slug || course.id}`}>
                          {course.title}
                        </Link>
                      </h3>
                      <p className="mt-2 text-[15px] text-[#474454] leading-relaxed line-clamp-2">
                        {course.summary || course.description}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#ECE9E2]">
                    <Link
                      to={`/courses/${course.slug || course.id}`}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[#15131B] hover:text-[#6D28D9] transition-colors"
                    >
                      <span>Start learning</span>
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="mt-8 border-y border-[#E6E3DC] py-12 text-center">
              <p className="text-lg font-semibold text-[#15131B]">
                {activeTopic?.title} concepts are covered across our core courses.
              </p>
              <p className="mt-1.5 text-[15px] text-[#474454] max-w-lg mx-auto">
                View the full course catalogue or test scenarios right away in the calculators.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={() => handleSelectTopic('all')}
                  className="rounded-lg bg-[#15131B] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#2A2635] transition-colors"
                >
                  Browse all courses
                </button>
                <Link
                  to="/tools"
                  className="text-sm font-medium text-[#15131B] hover:text-[#6D28D9] underline underline-offset-4"
                >
                  Open calculators
                </Link>
              </div>
            </div>
          )}
        </section>

        {/* Clean Two-Column Split: Open Public Tools vs Free Student Account */}
        <section
          aria-labelledby="access-comparison-heading"
          className="border-t border-[#E6E3DC] pt-14 grid grid-cols-1 gap-12 lg:grid-cols-12"
        >
          {/* Left: Open Public Tools (Editorial Link List, zero nested cards) */}
          <div className="lg:col-span-7">
            <h2
              id="access-comparison-heading"
              className="text-2xl font-semibold tracking-tight text-[#15131B]"
            >
              Open right away, no account needed
            </h2>
            <p className="mt-2 text-[15px] text-[#474454] max-w-xl">
              Try practical tools, plain-English definitions, and full course outlines before you sign up.
            </p>

            <div className="mt-7 divide-y divide-[#E6E3DC] border-y border-[#E6E3DC]">
              <Link
                to="/tools"
                className="group flex items-center justify-between gap-6 py-5 transition-colors"
              >
                <div>
                  <p className="text-base font-semibold text-[#15131B] group-hover:text-[#6D28D9] transition-colors">
                    Financial Calculators
                  </p>
                  <p className="mt-0.5 text-sm text-[#474454]">
                    Model SIPs, compound interest, loan EMIs, inflation, savings goals, and margins.
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#8D889B] group-hover:text-[#6D28D9] group-hover:translate-x-0.5 transition-all" />
              </Link>

              <Link
                to="/resources"
                className="group flex items-center justify-between gap-6 py-5 transition-colors"
              >
                <div>
                  <p className="text-base font-semibold text-[#15131B] group-hover:text-[#6D28D9] transition-colors">
                    Guides &amp; Financial Glossary
                  </p>
                  <p className="mt-0.5 text-sm text-[#474454]">
                    Plain-English definitions, study articles, and built-in Read Aloud narration.
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#8D889B] group-hover:text-[#6D28D9] group-hover:translate-x-0.5 transition-all" />
              </Link>

              <Link
                to="/courses"
                className="group flex items-center justify-between gap-6 py-5 transition-colors"
              >
                <div>
                  <p className="text-base font-semibold text-[#15131B] group-hover:text-[#6D28D9] transition-colors">
                    Course Outlines
                  </p>
                  <p className="mt-0.5 text-sm text-[#474454]">
                    Read chapter syllabi and see what each track covers before enrolling.
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#8D889B] group-hover:text-[#6D28D9] group-hover:translate-x-0.5 transition-all" />
              </Link>
            </div>
          </div>

          {/* Right: Free Student Account Editorial Panel */}
          <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl bg-[#14121A] p-8 sm:p-9 text-white">
            <div>
              <h3 className="text-2xl font-semibold tracking-tight text-white">
                Save progress with a free account
              </h3>
              <p className="mt-2.5 text-[15px] text-[#B8B3C5] leading-relaxed">
                Keep your lessons, quizzes, Coins, and reading preferences synced across devices.
              </p>

              <ul className="mt-6 space-y-3 border-t border-[#262330] pt-6 text-sm text-[#D8D4E2]">
                <li>Structured lessons with built-in Read Aloud audio</li>
                <li>Daily real-world scenarios, quizzes, and flashcards</li>
                <li>Coins, streaks, and milestone tracking</li>
              </ul>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to={user ? '/student' : '/register'}
                className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#15131B] hover:bg-[#F3F1EC] transition-colors"
              >
                <span>{user ? 'Open Student Portal' : 'Get started free'}</span>
                <ArrowRight className="h-4 w-4 text-[#6D28D9]" />
              </Link>
              {!user && (
                <Link
                  to="/login"
                  className="text-sm font-medium text-[#C8C4D4] hover:text-white transition-colors"
                >
                  Sign in
                </Link>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
