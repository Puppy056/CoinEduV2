import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useParams, useSearchParams, useNavigate } from 'react-router-dom';
import {
  Search,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  PlayCircle,
  ArrowRight,
  ChevronRight,
  GraduationCap,
  Layers,
  Award,
  BarChart3,
  FileText,
  Sparkles,
  Lock,
  ExternalLink,
  ClipboardCheck,
  NotebookPen,
  FolderOpen,
  Save,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { TermSearchBar } from '../components/TermSearchBar';

export interface HydratedTerm {
  id: string;
  slug: string;
  term: string;
  aliases: string[];
  officialDefinition: string;
  detailedExplanation: string;
  videoUrl: string;
  practicalExamples: string[];
  categoryId: string;
  categoryName: string;
  subjectIds: string[];
  subjects: Array<{ id: string; slug: string; name: string }>;
  relatedTermIds: string[];
  relatedTerms: Array<{ id: string; slug: string; term: string; officialDefinition: string }>;
  status: string;
  viewCount: number;
  searchCount: number;
  saveCount: number;
  videoViewCount: number;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface DictionaryOverviewPayload {
  totalTerms: number;
  totalSubjects: number;
  totalCategories: number;
  popularTerms: HydratedTerm[];
  recentTerms: HydratedTerm[];
  subjects: Array<{ id: string; slug: string; name: string; description: string; termCount: number }>;
  categories: Array<{ id: string; slug: string; name: string; description: string; termCount: number }>;
}

function getEmbedVideoUrl(url: string): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    if (host.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${encodeURIComponent(v)}`;
      if (parsed.pathname.startsWith('/embed/')) return url;
    }
    if (host === 'youtu.be') {
      const id = parsed.pathname.replace('/', '');
      if (id) return `https://www.youtube.com/embed/${encodeURIComponent(id)}`;
    }
    if (host.includes('vimeo.com')) {
      const id = parsed.pathname.split('/').filter(Boolean).pop();
      if (id && /^\d+$/.test(id)) return `https://player.vimeo.com/video/${id}`;
    }
  } catch {
    return null;
  }
  return null;
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Search',
    description: 'Look up any financial term, ratio, accounting concept, or acronym instantly from the dictionary.',
    icon: Search,
  },
  {
    step: '02',
    title: 'Understand',
    description: 'Read verified official definitions, deep conceptual explanations, practical examples, and video walkthroughs.',
    icon: BookOpen,
  },
  {
    step: '03',
    title: 'Save',
    description: 'Build your private notebook with saved terms and write your own personal meaning in plain language.',
    icon: NotebookPen,
  },
  {
    step: '04',
    title: 'Practise',
    description: 'Test recall across Multiple Choice, QnA, True or False, Fill in the Blanks, and Business Case Studies.',
    icon: ClipboardCheck,
  },
  {
    step: '05',
    title: 'Master',
    description: 'Track Known Terms, Searched Terms, and Terms Mastered as real activity unlocks verified achievements.',
    icon: Award,
  },
];

// ============================================================================
// 1. PUBLIC HOME PAGE (/)
// ============================================================================
export const CoinEduHomePage: React.FC = () => {
  const { user, authFetch } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<DictionaryOverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/dictionary/overview');
        if (res.ok && active) {
          setData(await res.json());
        }
      } catch (err) {
        console.error('Failed to load dictionary overview:', err);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleQuickTermOpen = async (term: HydratedTerm) => {
    try {
      await authFetch('/api/student/search-track', {
        method: 'POST',
        body: JSON.stringify({ termId: term.id, query: term.term }),
      });
    } catch {
      // ignore
    }
    navigate(`/dictionary/${term.slug}`);
  };

  return (
    <div className="bg-white text-black">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-[#0B2F61] text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 18% 20%, #00B8DB 0%, transparent 45%), radial-gradient(circle at 85% 80%, #00B8DB 0%, transparent 40%)',
          }}
        />
        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="mx-auto max-w-4xl text-center">
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl leading-[1.12]">
              Search, Understand, and Master Financial Terminology
            </h1>

            {/* PROMINENT SEARCH BAR */}
            <div className="mx-auto mt-8 max-w-3xl text-left">
              <TermSearchBar
                size="lg"
                variant="onDark"
                placeholder="Search any financial term (e.g., Working Capital, EBITDA, WACC, Repo Rate, NPV)..."
              />
            </div>

            {/* QUICK SEARCH SUGGESTIONS */}
            {data && data.popularTerms.length > 0 && (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-xs text-slate-300">
                <span className="font-semibold text-slate-400">Try searching:</span>
                {data.popularTerms.slice(0, 5).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleQuickTermOpen(t)}
                    className="font-medium text-white underline decoration-[#00B8DB]/70 underline-offset-4 hover:text-[#00B8DB] transition-colors cursor-pointer"
                  >
                    {t.term}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* POPULAR FINANCIAL TERMS */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0B2F61]">
              Popular Financial Terms
            </h2>
          </div>
          <Link
            to="/dictionary?sort=popular"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B2F61] hover:text-[#00B8DB] transition-colors"
          >
            <span>Browse all terms</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-40 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
            ))}
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {(data?.popularTerms || []).map((item) => (
              <Link
                key={item.id}
                to={`/dictionary/${item.slug}`}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-all hover:border-[#00B8DB] hover:shadow-md"
              >
                <div>
                  <p className="text-xs font-semibold text-[#00B8DB]">{item.categoryName}</p>
                  <h3 className="mt-1.5 font-display text-lg font-bold text-[#0B2F61] group-hover:text-[#00B8DB] transition-colors">
                    {item.term}
                  </h3>
                  <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-700">
                    {item.officialDefinition}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <span className="tabular-nums">{item.searchCount} searches</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#0B2F61] group-hover:text-[#00B8DB]">
                    Read term <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* RECENTLY ADDED TERMS */}
      <section className="border-y border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#0B2F61]">
                Recently Added Terms
              </h2>
            </div>
            <Link
              to="/dictionary?sort=recent"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B2F61] hover:text-[#00B8DB] transition-colors"
            >
              <span>View newest entries</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {(data?.recentTerms || []).slice(0, 4).map((item) => (
              <Link
                key={item.id}
                to={`/dictionary/${item.slug}`}
                className="group rounded-xl border border-slate-200 bg-white p-5 transition-all hover:border-[#00B8DB] hover:shadow-sm"
              >
                <p className="text-xs font-semibold text-[#00B8DB]">{item.categoryName}</p>
                <h3 className="mt-2 font-display text-base font-bold text-[#0B2F61] group-hover:text-[#00B8DB] transition-colors">
                  {item.term}
                </h3>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                  {item.officialDefinition}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* BROWSE BY SUBJECT & BROWSE BY CATEGORY */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-2">
          {/* Subjects */}
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0B2F61]">
              Browse by Subject
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Filter financial terminology tailored to your university syllabus or professional qualification.
            </p>
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(data?.subjects || []).map((subj) => (
                <Link
                  key={subj.id}
                  to={`/dictionary?subjectId=${encodeURIComponent(subj.id)}`}
                  className="group flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 transition-all hover:border-[#00B8DB] hover:bg-[#E6F8FC]/30"
                >
                  <div className="min-w-0">
                    <h3 className="font-display text-sm font-bold text-[#0B2F61] group-hover:text-[#00B8DB]">
                      {subj.name}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-600">{subj.description}</p>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-slate-500">
                    {subj.termCount}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {/* Categories */}
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0B2F61]">
              Browse by Category
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Explore terms grouped by financial ratios, statements, valuation metrics, and policy tools.
            </p>
            <div className="mt-5 space-y-3">
              {(data?.categories || []).map((cat) => (
                <Link
                  key={cat.id}
                  to={`/dictionary?categoryId=${encodeURIComponent(cat.id)}`}
                  className="group flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 transition-all hover:border-[#00B8DB] hover:bg-[#E6F8FC]/30"
                >
                  <div className="min-w-0">
                    <h3 className="font-display text-sm font-bold text-[#0B2F61] group-hover:text-[#00B8DB]">
                      {cat.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600">{cat.description}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 text-xs font-semibold text-[#0B2F61]">
                    <span className="font-mono tabular-nums">{cat.termCount} terms</span>
                    <ChevronRight className="h-4 w-4 text-[#00B8DB]" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* HOW COINEDU WORKS */}
      <section className="border-y border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold text-[#0B2F61] sm:text-3xl">
              How CoinEdu Works
            </h2>
            <p className="mt-2 text-sm text-slate-700">
              Move beyond passive reading with a five-stage workflow built specifically for financial mastery.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-[#00B8DB]">{item.step}</span>
                      <Icon className="h-5 w-5 text-[#0B2F61]" />
                    </div>
                    <h3 className="mt-3 font-display text-base font-bold text-[#0B2F61]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* STUDENT PORTAL INTRODUCTION */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h2 className="font-display text-2xl font-bold text-[#0B2F61] sm:text-3xl">
              Your Dedicated Student Portal
            </h2>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-700">
              Create a free student account to turn the Financial Dictionary into your personal study system. Save terms with your own custom meanings, practise across five assessment formats, and watch your real mastery statistics grow.
            </p>

            <div className="mt-6 space-y-4">
              <div className="flex items-start gap-3">
                <NotebookPen className="mt-0.5 h-5 w-5 shrink-0 text-[#00B8DB]" />
                <div>
                  <h3 className="text-sm font-bold text-black">My Notes & Personal Meanings</h3>
                  <p className="text-xs text-slate-600">
                    Keep official definitions intact while writing your own private, plain-English explanations for faster revision.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ClipboardCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#00B8DB]" />
                <div>
                  <h3 className="text-sm font-bold text-black">Five Assessment Formats</h3>
                  <p className="text-xs text-slate-600">
                    Practise Multiple Choice, QnA, True or False, Fill in the Blanks, and real Business Case Studies filtered by subject, term, and difficulty.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <BarChart3 className="mt-0.5 h-5 w-5 shrink-0 text-[#00B8DB]" />
                <div>
                  <h3 className="text-sm font-bold text-black">Verified Learning Statistics & Achievements</h3>
                  <p className="text-xs text-slate-600">
                    Track Known Terms, Searched Terms, and Terms Mastered—calculated strictly from real searches and test performance.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              {user ? (
                <Link
                  to={user.roleName === 'STUDENT' ? '/student' : '/admin'}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#00B8DB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#009AB8] transition-colors"
                >
                  <span>Open My Portal</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#00B8DB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#009AB8] transition-colors"
                  >
                    <span>Create Student Account</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 rounded-lg border border-[#0B2F61] px-5 py-2.5 text-sm font-semibold text-[#0B2F61] hover:bg-[#0B2F61] hover:text-white transition-colors"
                  >
                    <span>Student Sign In</span>
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0B2F61]">
                Example: Official Definition vs Personal Meaning
              </p>
              <div className="mt-4 space-y-4">
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#0B2F61]">Working Capital</span>
                    <span className="font-medium text-slate-500">Official Definition</span>
                  </div>
                  <p className="mt-2 text-sm text-black leading-relaxed">
                    The amount of current assets remaining after deducting current liabilities, representing short-term operating liquidity.
                  </p>
                </div>
                <div className="rounded-xl border border-[#00B8DB] bg-[#E6F8FC]/40 p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#0B2F61]">My Personal Meaning</span>
                    <span className="font-semibold text-[#00B8DB]">Private Note</span>
                  </div>
                  <p className="mt-2 text-sm text-black leading-relaxed">
                    The cash and short-term assets a business has left to run daily operations after paying its immediate bills.
                  </p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-3 gap-3 border-t border-slate-200 pt-5 text-center">
                <div className="rounded-lg bg-white border border-slate-200 p-3">
                  <p className="font-mono text-lg font-bold text-[#0B2F61]">Known</p>
                  <p className="text-[11px] text-slate-600">Total Searches</p>
                </div>
                <div className="rounded-lg bg-white border border-slate-200 p-3">
                  <p className="font-mono text-lg font-bold text-[#00B8DB]">Mastered</p>
                  <p className="text-[11px] text-slate-600">Search + ≥80% Test</p>
                </div>
                <div className="rounded-lg bg-white border border-slate-200 p-3">
                  <p className="font-mono text-lg font-bold text-black">Searched</p>
                  <p className="text-[11px] text-slate-600">Unique Terms</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BECOME A SPECIALIST SECTION */}
      <section className="bg-[#0B2F61] text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
                Contribute Verified Financial Terms as a CoinEdu Specialist
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-200 leading-relaxed">
                Are you a CA/CMA finalist, ACCA candidate, MBA Finance student, or educator? Join the CoinEdu Specialist programme to submit structured financial definitions, practical examples, and video recommendations—reviewed and published by our editorial administrators.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                to="/become-specialist"
                className="inline-flex items-center gap-2 rounded-lg bg-[#00B8DB] px-6 py-3 text-sm font-semibold text-white hover:bg-[#009AB8] transition-colors"
              >
                <span>Become a Specialist</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

// ============================================================================
// 2. PUBLIC FINANCIAL DICTIONARY PAGE (/dictionary)
// ============================================================================
export const DictionaryPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [overview, setOverview] = useState<DictionaryOverviewPayload | null>(null);
  const [terms, setTerms] = useState<HydratedTerm[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const q = searchParams.get('q') || '';
  const subjectId = searchParams.get('subjectId') || 'ALL';
  const categoryId = searchParams.get('categoryId') || 'ALL';
  const letter = searchParams.get('letter') || 'ALL';
  const sort = searchParams.get('sort') || 'alphabetical';

  useEffect(() => {
    fetch('/api/dictionary/overview')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setOverview(d);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (q) params.set('q', q);
        if (subjectId !== 'ALL') params.set('subjectId', subjectId);
        if (categoryId !== 'ALL') params.set('categoryId', categoryId);
        if (letter !== 'ALL') params.set('letter', letter);
        if (sort) params.set('sort', sort);
        params.set('limit', '150');

        const res = await fetch(`/api/dictionary/search?${params.toString()}`);
        if (res.ok && active) {
          const data = await res.json();
          setTerms(Array.isArray(data.terms) ? data.terms : []);
          setTotal(Number(data.total) || 0);
        }
      } catch (err) {
        console.error('Dictionary search failed:', err);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [q, subjectId, categoryId, letter, sort]);

  const updateFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'ALL') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next);
  };

  const resetAllFilters = () => {
    setSearchParams({});
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      {/* Header Banner */}
      <section className="bg-[#0B2F61] text-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              Financial Dictionary
            </h1>
            <p className="mt-2 text-sm text-slate-200">
              Search verified financial terms, browse alphabetically from A to Z, or filter by finance subject and category.
            </p>
          </div>
          <div className="mt-6 max-w-3xl">
            <TermSearchBar
              initialQuery={q}
              variant="onDark"
              size="lg"
              onQuerySubmitted={(submitted) => updateFilter('q', submitted)}
            />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        {/* Alphabetical A-Z Browser */}
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-center gap-1.5" role="navigation" aria-label="Alphabetical index">
            <button
              type="button"
              onClick={() => updateFilter('letter', 'ALL')}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                letter === 'ALL'
                  ? 'bg-[#0B2F61] text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              All
            </button>
            {ALPHABET.map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => updateFilter('letter', ch)}
                className={`h-7 w-7 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  letter.toUpperCase() === ch
                    ? 'bg-[#00B8DB] text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {ch}
              </button>
            ))}
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="mt-5 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'alphabetical', label: 'All Terms' },
              { id: 'popular', label: 'Popular Terms' },
              { id: 'recent', label: 'Recently Added' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => updateFilter('sort', tab.id)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  sort === tab.id
                    ? 'bg-[#0B2F61] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Filter by Subject"
              value={subjectId}
              onChange={(e) => updateFilter('subjectId', e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-black focus:border-[#00B8DB] focus:outline-none"
            >
              <option value="ALL">All Subjects</option>
              {(overview?.subjects || []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.termCount})
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by Category"
              value={categoryId}
              onChange={(e) => updateFilter('categoryId', e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-black focus:border-[#00B8DB] focus:outline-none"
            >
              <option value="ALL">All Categories</option>
              {(overview?.categories || []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.termCount})
                </option>
              ))}
            </select>

            {(q || subjectId !== 'ALL' || categoryId !== 'ALL' || letter !== 'ALL') && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs font-semibold text-[#00B8DB] hover:text-[#0B2F61] cursor-pointer"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>

        {/* Results Count */}
        <div className="mt-5 flex items-center justify-between text-xs text-slate-600">
          <p>
            Showing <strong className="font-mono text-black tabular-nums">{terms.length}</strong> of{' '}
            <strong className="font-mono text-black tabular-nums">{total}</strong> financial terms
            {q ? ` matching “${q}”` : ''}
            {letter !== 'ALL' ? ` starting with “${letter}”` : ''}
          </p>
        </div>

        {/* Term Cards */}
        {loading ? (
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-36 animate-pulse rounded-xl border border-slate-200 bg-white" />
            ))}
          </div>
        ) : terms.length === 0 ? (
          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-10 text-center">
            <BookOpen className="mx-auto h-8 w-8 text-[#0B2F61]" />
            <h2 className="mt-3 font-display text-lg font-bold text-[#0B2F61]">
              No matching financial terms found
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Try clearing your filters or searching with a different keyword or financial acronym.
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-4 rounded-lg bg-[#00B8DB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#009AB8] cursor-pointer"
            >
              Show All Dictionary Terms
            </button>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {terms.map((item) => (
              <Link
                key={item.id}
                to={`/dictionary/${item.slug}`}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-all hover:border-[#00B8DB] hover:shadow-md"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#00B8DB]">{item.categoryName}</span>
                  </div>
                  <h2 className="mt-2 font-display text-xl font-bold text-[#0B2F61] group-hover:text-[#00B8DB] transition-colors">
                    {item.term}
                  </h2>
                  {item.aliases.length > 0 && (
                    <p className="mt-0.5 text-xs text-slate-500">
                      Also known as: {item.aliases.slice(0, 3).join(', ')}
                    </p>
                  )}
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-800 line-clamp-3">
                    {item.officialDefinition}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <span className="tabular-nums">
                    {item.searchCount} searches · {item.viewCount} views
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#0B2F61] group-hover:text-[#00B8DB]">
                    Open full explanation <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 3. INDIVIDUAL FINANCIAL TERM PAGE (/dictionary/:slug)
// ============================================================================
export const TermDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { user, authFetch } = useAuth();
  const navigate = useNavigate();

  const [term, setTerm] = useState<HydratedTerm | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [personalMeaning, setPersonalMeaning] = useState('');
  const [folderTag, setFolderTag] = useState('General');
  const [practiceCount, setPracticeCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [savingTerm, setSavingTerm] = useState(false);
  const [savingNote, setSavingNote] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showSignInPrompt, setShowSignInPrompt] = useState(false);
  const [videoTracked, setVideoTracked] = useState(false);

  const loadTerm = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    setNotFound(false);
    setFeedback(null);
    setShowSignInPrompt(false);
    setVideoTracked(false);
    try {
      const res = await authFetch(`/api/dictionary/terms/${encodeURIComponent(slug)}`);
      if (res.status === 404) {
        setNotFound(true);
        setTerm(null);
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setTerm(data.term);
        setIsSaved(Boolean(data.isSaved));
        setPersonalMeaning(data.savedNote?.personalMeaning || '');
        setFolderTag(data.savedNote?.folderTag || 'General');
        setPracticeCount(Number(data.practiceQuestionCount) || 0);
      }
    } catch (err) {
      console.error('Error loading term:', err);
    } finally {
      setLoading(false);
    }
  }, [slug, authFetch]);

  useEffect(() => {
    loadTerm();
  }, [loadTerm]);

  const handleSaveToggle = async () => {
    if (!term) return;
    if (!user) {
      setShowSignInPrompt(true);
      return;
    }

    setSavingTerm(true);
    setFeedback(null);
    try {
      if (isSaved) {
        const res = await authFetch(`/api/student/notes/${encodeURIComponent(term.id)}`, {
          method: 'DELETE',
        });
        if (res.ok) {
          setIsSaved(false);
          setPersonalMeaning('');
          setFeedback('Removed from your personal notebook.');
        }
      } else {
        const res = await authFetch('/api/student/notes/save', {
          method: 'POST',
          body: JSON.stringify({
            termId: term.id,
            personalMeaning: personalMeaning.trim(),
            folderTag: folderTag.trim() || 'General',
          }),
        });
        if (res.ok) {
          setIsSaved(true);
          setFeedback('Saved to My Notes. You can now add your own personal meaning below.');
        }
      }
    } finally {
      setSavingTerm(false);
    }
  };

  const handleSavePersonalMeaning = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!term || !user) return;
    setSavingNote(true);
    setFeedback(null);
    try {
      const res = await authFetch('/api/student/notes/save', {
        method: 'POST',
        body: JSON.stringify({
          termId: term.id,
          personalMeaning,
          folderTag: folderTag.trim() || 'General',
        }),
      });
      if (res.ok) {
        setIsSaved(true);
        setFeedback('Your private personal meaning has been saved.');
      }
    } finally {
      setSavingNote(false);
    }
  };

  const handleVideoInteraction = async () => {
    if (!term || videoTracked) return;
    setVideoTracked(true);
    try {
      await fetch(`/api/dictionary/terms/${encodeURIComponent(term.id)}/video-view`, {
        method: 'POST',
      });
    } catch {
      // ignore
    }
  };

  const embedUrl = useMemo(() => (term ? getEmbedVideoUrl(term.videoUrl) : null), [term]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="h-10 w-64 animate-pulse rounded-lg bg-slate-200" />
        <div className="mt-6 h-48 animate-pulse rounded-xl bg-slate-100" />
      </div>
    );
  }

  if (notFound || !term) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <BookOpen className="mx-auto h-10 w-10 text-[#0B2F61]" />
        <h1 className="mt-4 font-display text-2xl font-bold text-[#0B2F61]">
          Financial Term Not Found
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          This term may not be published yet or the link may be outdated.
        </p>
        <Link
          to="/dictionary"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#00B8DB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#009AB8]"
        >
          <span>Return to Financial Dictionary</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      {/* Top Breadcrumb & Term Header */}
      <section className="bg-[#0B2F61] text-white">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-300">
            <Link to="/" className="hover:text-[#00B8DB]">Home</Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link to="/dictionary" className="hover:text-[#00B8DB]">Dictionary</Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-white font-medium">{term.term}</span>
          </nav>

          <div className="mt-5 flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-3xl">
              <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                {term.term}
              </h1>
              {term.aliases.length > 0 && (
                <p className="mt-2 text-xs sm:text-sm text-slate-300">
                  Also known as: <span className="text-white font-medium">{term.aliases.join(', ')}</span>
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                disabled={savingTerm}
                onClick={handleSaveToggle}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                  isSaved
                    ? 'bg-white text-[#0B2F61] hover:bg-slate-100'
                    : 'bg-[#00B8DB] text-white hover:bg-[#009AB8]'
                }`}
              >
                {isSaved ? (
                  <>
                    <BookmarkCheck className="h-4 w-4 text-[#00B8DB]" />
                    <span>Saved in My Notes</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="h-4 w-4" />
                    <span>Save Term</span>
                  </>
                )}
              </button>

              {practiceCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (!user) {
                      setShowSignInPrompt(true);
                      return;
                    }
                    navigate(`/student?tab=tests&termId=${encodeURIComponent(term.id)}`);
                  }}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/20 transition-colors cursor-pointer"
                >
                  <ClipboardCheck className="h-4 w-4 text-[#00B8DB]" />
                  <span>Practise ({practiceCount})</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 lg:px-8">
        {/* Sign-In Prompt for Unauthenticated Visitors Attempting to Save */}
        {showSignInPrompt && !user && (
          <div
            role="region"
            aria-label="Sign in required"
            className="mb-6 flex flex-col items-start justify-between gap-4 rounded-xl border border-[#00B8DB] bg-[#E6F8FC] p-5 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-3">
              <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#0B2F61]" />
              <div>
                <h2 className="text-sm font-bold text-[#0B2F61]">
                  Sign in to save “{term.term}” to your personal notebook
                </h2>
                <p className="mt-0.5 text-xs text-slate-700">
                  Create a free CoinEdu student account to save financial terms, write private personal meanings, take tests, and track mastery.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                to={`/login?redirect=${encodeURIComponent(`/dictionary/${term.slug}`)}`}
                className="rounded-lg bg-[#0B2F61] px-4 py-2 text-xs font-semibold text-white hover:bg-[#082247]"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-[#00B8DB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#009AB8]"
              >
                Create Account
              </Link>
            </div>
          </div>
        )}

        {feedback && (
          <div className="mb-6 flex items-center gap-2 rounded-xl border border-[#00B8DB]/40 bg-white px-4 py-3 text-sm font-medium text-[#0B2F61]">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#00B8DB]" />
            <span>{feedback}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Primary Content Column */}
          <div className="space-y-6 lg:col-span-8">
            {/* Official Definition */}
            <article className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#00B8DB]">
                  Official Definition
                </h2>
                <span className="text-xs font-medium text-slate-500">
                  Verified by CoinEdu · Read-only
                </span>
              </div>
              <p className="mt-4 text-base sm:text-lg font-medium leading-relaxed text-black">
                {term.officialDefinition}
              </p>
            </article>

            {/* Student Private Personal Meaning Card (When Authenticated) */}
            {user && (
              <section className="rounded-xl border border-[#00B8DB]/50 bg-white p-6 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <NotebookPen className="h-4 w-4 text-[#00B8DB]" />
                    <h2 className="font-display text-base font-bold text-[#0B2F61]">
                      My Personal Meaning (Private Notebook)
                    </h2>
                  </div>
                  <span className="text-xs text-slate-500">
                    Stored privately · Official definition remains unchanged
                  </span>
                </div>

                <form onSubmit={handleSavePersonalMeaning} className="mt-4 space-y-4">
                  <div>
                    <label htmlFor="term-personal-meaning" className="block text-xs font-semibold text-black">
                      Write how you understand “{term.term}” in your own words
                    </label>
                    <textarea
                      id="term-personal-meaning"
                      rows={3}
                      value={personalMeaning}
                      onChange={(e) => setPersonalMeaning(e.target.value)}
                      placeholder="Example: The cash and short-term assets a business has available after paying its immediate short-term dues..."
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-black placeholder:text-slate-400 focus:border-[#00B8DB] focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2">
                      <FolderOpen className="h-4 w-4 text-slate-500" />
                      <label htmlFor="term-folder-tag" className="text-xs font-medium text-slate-700">
                        Notebook Folder:
                      </label>
                      <input
                        id="term-folder-tag"
                        type="text"
                        value={folderTag}
                        onChange={(e) => setFolderTag(e.target.value)}
                        placeholder="General, Exam Revision, CA Final..."
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-black focus:border-[#00B8DB] focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={savingNote}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#00B8DB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#009AB8] disabled:opacity-60 cursor-pointer"
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>{savingNote ? 'Saving...' : isSaved ? 'Update Personal Meaning' : 'Save Term & Note'}</span>
                    </button>
                  </div>
                </form>
              </section>
            )}

            {/* Detailed Explanation */}
            <article className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
              <h2 className="font-display text-lg font-bold text-[#0B2F61]">
                Detailed Explanation
              </h2>
              <div className="mt-3 space-y-3 text-sm sm:text-base leading-relaxed text-slate-800 whitespace-pre-line">
                {term.detailedExplanation}
              </div>
            </article>

            {/* Explanation Video */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <PlayCircle className="h-5 w-5 text-[#00B8DB]" />
                  <h2 className="font-display text-lg font-bold text-[#0B2F61]">
                    Explanation Video
                  </h2>
                </div>
                {term.videoUrl && (
                  <a
                    href={term.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleVideoInteraction}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#00B8DB] hover:text-[#0B2F61]"
                  >
                    <span>Open source</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>

              {embedUrl ? (
                <div
                  onMouseEnter={handleVideoInteraction}
                  className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-black aspect-video"
                >
                  <iframe
                    src={embedUrl}
                    title={`${term.term} explanation video`}
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : term.videoUrl ? (
                <div className="mt-4 flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-sm text-slate-700">
                    Watch the guided video explanation for <strong>{term.term}</strong>.
                  </p>
                  <a
                    href={term.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleVideoInteraction}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B2F61] px-4 py-2 text-xs font-semibold text-white hover:bg-[#082247] shrink-0"
                  >
                    <PlayCircle className="h-4 w-4 text-[#00B8DB]" />
                    <span>Watch Video</span>
                  </a>
                </div>
              ) : (
                <p className="mt-3 text-sm text-slate-600">
                  A curated video walkthrough for {term.term} is currently being reviewed by our finance specialists.
                </p>
              )}
            </section>

            {/* Practical Examples */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
              <h2 className="font-display text-lg font-bold text-[#0B2F61]">
                Practical Examples
              </h2>
              {term.practicalExamples.length > 0 ? (
                <ol className="mt-4 space-y-3">
                  {term.practicalExamples.map((example, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3 rounded-lg border border-slate-100 bg-slate-50 p-4 text-sm leading-relaxed text-black"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#0B2F61] font-mono text-xs font-bold text-white">
                        {idx + 1}
                      </span>
                      <span>{example}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-3 text-sm text-slate-600">
                  No worked examples listed yet.
                </p>
              )}
            </section>
          </div>

          {/* Right Sidebar */}
          <aside className="space-y-6 lg:col-span-4">
            {/* Quick Search Another Term */}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="font-display text-sm font-bold text-[#0B2F61]">
                Search Another Term
              </h2>
              <div className="mt-3">
                <TermSearchBar
                  size="md"
                  variant="onLight"
                  placeholder="Search another term..."
                />
              </div>
            </div>

            {/* Related Subjects */}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="font-display text-sm font-bold text-[#0B2F61]">
                Related Subjects
              </h2>
              <div className="mt-3 space-y-2">
                {term.subjects.map((subj) => (
                  <Link
                    key={subj.id}
                    to={`/dictionary?subjectId=${encodeURIComponent(subj.id)}`}
                    className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-xs font-medium text-black hover:border-[#00B8DB] hover:text-[#0B2F61] transition-colors"
                  >
                    <span>{subj.name}</span>
                    <ChevronRight className="h-3.5 w-3.5 text-[#00B8DB]" />
                  </Link>
                ))}
              </div>
            </div>

            {/* Related Terms */}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="font-display text-sm font-bold text-[#0B2F61]">
                Related Financial Terms
              </h2>
              {term.relatedTerms.length > 0 ? (
                <div className="mt-3 divide-y divide-slate-100">
                  {term.relatedTerms.map((rel) => (
                    <Link
                      key={rel.id}
                      to={`/dictionary/${rel.slug}`}
                      className="block py-3 first:pt-1 last:pb-1 group"
                    >
                      <p className="font-display text-sm font-bold text-[#0B2F61] group-hover:text-[#00B8DB]">
                        {rel.term}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">
                        {rel.officialDefinition}
                      </p>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-xs text-slate-500">
                  Explore more terms in{' '}
                  <Link
                    to={`/dictionary?categoryId=${encodeURIComponent(term.categoryId)}`}
                    className="font-semibold text-[#00B8DB] hover:underline"
                  >
                    {term.categoryName}
                  </Link>
                  .
                </p>
              )}
            </div>

            {/* Term Record Info */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 text-xs text-slate-600 space-y-2">
              <p className="font-semibold text-[#0B2F61]">Term Metadata</p>
              <div className="flex justify-between">
                <span>Category</span>
                <span className="font-medium text-black">{term.categoryName}</span>
              </div>
              <div className="flex justify-between">
                <span>Dictionary Searches</span>
                <span className="font-mono tabular-nums font-medium text-black">{term.searchCount}</span>
              </div>
              <div className="flex justify-between">
                <span>Page Views</span>
                <span className="font-mono tabular-nums font-medium text-black">{term.viewCount}</span>
              </div>
              <div className="flex justify-between">
                <span>Saved by Students</span>
                <span className="font-mono tabular-nums font-medium text-black">{term.saveCount}</span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
