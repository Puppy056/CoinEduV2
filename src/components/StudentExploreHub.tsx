import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Search,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { CommunitySection } from './CommunitySection';
import { ActivitySection } from './ActivitySection';
import { SpeakButton } from './ReadAloudBar';
import { SectionScroller } from './SectionScroller';
import type { EducationalResource, GlossaryTerm, LearningEvent } from '../types/models';

export type ExploreCategory =
  | 'calculators'
  | 'dictionary'
  | 'articles'
  | 'community'
  | 'events';

interface StudentExploreHubProps {
  initialCategory?: ExploreCategory;
  resources: EducationalResource[];
  glossary: GlossaryTerm[];
  events: LearningEvent[];
  savedResourceIds: string[];
}

const FEATURED_CALCULATORS = [
  {
    id: 'sip',
    title: 'SIP Wealth Calculator',
    summary: 'See how small monthly investments compound over 5 to 30 years.',
  },
  {
    id: 'compound',
    title: 'Compound Interest Calculator',
    summary: 'Compare starting early versus waiting 5 years with interactive growth math.',
  },
  {
    id: 'budget',
    title: '50 / 30 / 20 Budget Planner',
    summary: 'Split a stipend, allowance, or salary into needs, wants, and savings.',
  },
  {
    id: 'emi',
    title: 'Loan & EMI Calculator',
    summary: 'Measure true interest costs before financing gadgets, education, or vehicles.',
  },
  {
    id: 'inflation',
    title: 'Inflation Impact Calculator',
    summary: 'Check what today’s rupee will actually buy 10 or 20 years from now.',
  },
  {
    id: 'emergency',
    title: 'Emergency Fund Target',
    summary: 'Calculate your ideal 3 to 6 month financial safety cushion in seconds.',
  },
];

export const StudentExploreHub: React.FC<StudentExploreHubProps> = ({
  initialCategory = 'calculators',
  resources,
  glossary,
  events,
  savedResourceIds,
}) => {
  const [category, setCategory] = useState<ExploreCategory>(initialCategory);
  const [glossaryQuery, setGlossaryQuery] = useState('');

  const categories: { id: ExploreCategory; label: string }[] = [
    { id: 'calculators', label: 'Calculators' },
    { id: 'dictionary', label: 'Finance Dictionary' },
    { id: 'articles', label: 'Articles & Guides' },
    { id: 'community', label: 'Community' },
    { id: 'events', label: 'Events & Updates' },
  ];

  const filteredGlossary = glossary.filter((item) => {
    const q = glossaryQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.term.toLowerCase().includes(q) ||
      item.definition.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-8">
      {/* Subcategory Scroller */}
      <div className="flex justify-center sm:justify-start">
        <SectionScroller
          items={categories}
          activeId={category}
          onChange={setCategory}
          variant="light"
          prevAriaLabel="Previous explore section"
          nextAriaLabel="Next explore section"
        />
      </div>

      {/* 1. Financial Calculators */}
      {category === 'calculators' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E6E3DC] pb-4">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#15131B]">
                Interactive financial calculators
              </h2>
              <p className="mt-1 text-sm text-[#474454]">
                Run real numbers for SIPs, compounding, budgets, inflation, and EMIs — all tools are free.
              </p>
            </div>
            <Link
              to="/tools"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#15131B] px-4 py-2 text-xs font-medium text-white hover:bg-[#2A2635] transition-colors"
            >
              <span>Open full calculator suite</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#C4B5FD]" />
            </Link>
          </div>

          <div className="divide-y divide-[#E6E3DC] rounded-2xl border border-[#E6E3DC] bg-white">
            {FEATURED_CALCULATORS.map((calc, idx) => (
              <Link
                key={calc.id}
                to="/tools"
                className="group flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 sm:px-6 hover:bg-[#FAF9F6] transition-colors"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <span className="font-mono text-xs text-[#6E6A7C] pt-1 shrink-0">
                    0{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-[15.5px] font-semibold text-[#15131B] group-hover:text-[#6D28D9] transition-colors">
                      {calc.title}
                    </h3>
                    <p className="mt-0.5 text-sm text-[#474454] leading-relaxed">
                      {calc.summary}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#6D28D9] shrink-0 pl-8 sm:pl-0">
                  <span>Open tool</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* 2. Finance Dictionary (Glossary) */}
      {category === 'dictionary' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E6E3DC] pb-4">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#15131B]">
                Finance dictionary ({glossary.length} terms)
              </h2>
              <p className="mt-1 text-sm text-[#474454]">
                Plain-English definitions and practical examples for everyday financial concepts.
              </p>
            </div>
            <div className="relative w-full sm:w-80">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6E6A7C]" />
              <input
                type="search"
                aria-label="Search finance dictionary"
                placeholder="Search terms (e.g. SIP, Inflation, NAV)..."
                value={glossaryQuery}
                onChange={(e) => setGlossaryQuery(e.target.value)}
                className="w-full rounded-lg border border-[#DDD9D0] bg-white pl-9 pr-3 py-2 text-sm text-[#15131B] placeholder:text-[#6E6A7C] focus:border-[#6D28D9] focus:outline-none"
              />
            </div>
          </div>

          {filteredGlossary.length === 0 ? (
            <div className="rounded-xl border border-[#E6E3DC] bg-white p-8 text-center text-sm text-[#6E6A7C]">
              No glossary terms match your search.
            </div>
          ) : (
            <div className="divide-y divide-[#E6E3DC] rounded-2xl border border-[#E6E3DC] bg-white">
              {filteredGlossary.map((item) => (
                <div key={item.id} className="p-5 sm:px-6 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-[#6D28D9]">{item.category}</p>
                      <h3 className="mt-0.5 font-display text-lg font-semibold text-[#15131B]">
                        {item.term}
                      </h3>
                    </div>
                    <SpeakButton
                      sessionId={`glossary-${item.id}`}
                      text={`${item.term}. ${item.definition}${item.example ? ` Example: ${item.example}` : ''}`}
                      label="Listen"
                    />
                  </div>
                  <p className="text-[15px] text-[#2B2836] leading-relaxed">{item.definition}</p>
                  {item.example && (
                    <p className="pt-1 text-sm text-[#474454]">
                      <strong className="font-medium text-[#15131B]">Example:</strong>{' '}
                      {item.example}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. Articles & Learning Resources */}
      {category === 'articles' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#E6E3DC] pb-4">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#15131B]">
                Articles &amp; reading guides ({resources.length})
              </h2>
              <p className="mt-1 text-sm text-[#474454]">
                Structured explainers with built-in Read Aloud support and bookmarking.
              </p>
            </div>
            <Link
              to="/resources?tab=articles"
              className="text-xs font-medium text-[#6D28D9] hover:text-[#5B21B6] hover:underline"
            >
              Open full resource library →
            </Link>
          </div>

          {resources.length === 0 ? (
            <div className="rounded-xl border border-[#E6E3DC] bg-white p-8 text-center text-sm text-[#6E6A7C]">
              No educational articles published yet.
            </div>
          ) : (
            <div className="divide-y divide-[#E6E3DC] rounded-2xl border border-[#E6E3DC] bg-white">
              {resources.map((res) => {
                const isSaved = savedResourceIds.includes(res.id);
                return (
                  <div
                    key={res.id}
                    className="p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-medium text-[#6D28D9]">{res.type}</span>
                        <span className="text-[#DDD9D0]">·</span>
                        <span className="font-mono tabular-nums text-[#6E6A7C]">
                          {res.readingTimeMinutes} min read
                        </span>
                        {isSaved && (
                          <>
                            <span className="text-[#DDD9D0]">·</span>
                            <span className="text-emerald-700 font-medium">Saved in profile</span>
                          </>
                        )}
                      </div>
                      <h3 className="text-base font-semibold text-[#15131B]">{res.title}</h3>
                      <p className="text-sm text-[#474454] leading-relaxed">{res.summary}</p>
                    </div>
                    <Link
                      to={`/resources?tab=articles&article=${res.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#15131B] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#2A2635] transition-colors shrink-0 self-start sm:self-center"
                    >
                      <span>Read guide</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 4. Community Q&A */}
      {category === 'community' && <CommunitySection />}

      {/* 5. Live Classes, Events & New Courses */}
      {category === 'events' && (
        <div className="space-y-8">
          <div className="space-y-4">
            <div className="border-b border-[#E6E3DC] pb-4">
              <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#15131B]">
                Live classes &amp; workshops
              </h2>
              <p className="mt-1 text-sm text-[#474454]">
                Upcoming sessions scheduled by CoinEdu educators.
              </p>
            </div>
            {events.length === 0 ? (
              <div className="rounded-xl border border-[#E6E3DC] bg-white p-8 text-center">
                <Calendar className="mx-auto h-6 w-6 text-[#6D28D9]" />
                <p className="mt-2.5 text-sm font-semibold text-[#15131B]">
                  No live sessions scheduled right now
                </p>
                <p className="mt-1 text-xs text-[#6E6A7C]">
                  All self-paced courses, quizzes, flashcards, and calculators remain available anytime.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#E6E3DC] rounded-2xl border border-[#E6E3DC] bg-white">
                {events.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <p className="text-xs font-mono font-medium text-[#6D28D9]">
                        {ev.eventType} · {ev.durationMinutes} min · {ev.scheduledDate}
                      </p>
                      <h3 className="text-base font-semibold text-[#15131B]">{ev.title}</h3>
                      <p className="text-sm text-[#474454]">{ev.description}</p>
                    </div>
                    {ev.joinUrl && (
                      <a
                        href={ev.joinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#15131B] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#2A2635] shrink-0 self-start sm:self-center"
                      >
                        <span>Join session</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <ActivitySection maxItems={8} className="border-t border-[#E6E3DC] pt-6" />
        </div>
      )}
    </div>
  );
};
