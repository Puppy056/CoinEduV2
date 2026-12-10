import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calculator,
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
    summary: 'See how small monthly student investments compound over 5 to 30 years.',
  },
  {
    id: 'compound',
    title: 'Compound Interest Calculator',
    summary: 'Compare starting early vs. waiting 5 years with interactive growth math.',
  },
  {
    id: 'budget',
    title: '50 / 30 / 20 Budget Planner',
    summary: 'Split your stipend, allowance, or salary into needs, wants, and savings.',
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
    summary: 'Calculate your ideal 3–6 month financial safety cushion in seconds.',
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
    <div className="space-y-6">
      {/* Subcategory Scroller */}
      <div className="flex justify-center sm:justify-start">
        <SectionScroller
          items={categories}
          activeId={category}
          onChange={setCategory}
          prevAriaLabel="Previous explore section"
          nextAriaLabel="Next explore section"
        />
      </div>

      {/* 1. Financial Calculators */}
      {category === 'calculators' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                Interactive Financial Calculators
              </h2>
              <p className="text-xs text-slate-500">
                Run real numbers for SIPs, compounding, budgets, inflation, and EMIs — all 10 tools are free.
              </p>
            </div>
            <Link
              to="/tools"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A1124] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
            >
              <span>Open Full Calculator Suite</span>
              <ArrowRight className="h-3.5 w-3.5 text-cyan-400" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURED_CALCULATORS.map((calc) => (
              <Link
                key={calc.id}
                to="/tools"
                className="group rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between hover:border-cyan-500/60 transition-colors"
              >
                <div>
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-[#0A1124] group-hover:bg-[#0A1124] group-hover:text-cyan-400 transition-colors">
                    <Calculator className="h-4 w-4" />
                  </div>
                  <h3 className="mt-3 text-base font-bold text-slate-900">{calc.title}</h3>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">{calc.summary}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-cyan-700">
                  <span>Launch tool</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* 2. Finance Dictionary (Glossary) */}
      {category === 'dictionary' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                Finance Dictionary ({glossary.length} Terms)
              </h2>
              <p className="text-xs text-slate-500">
                Plain-English definitions and practical examples for everyday financial concepts.
              </p>
            </div>
            <div className="relative w-full sm:w-80">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="search"
                aria-label="Search finance dictionary"
                placeholder="Search terms (e.g. SIP, Inflation, NAV)..."
                value={glossaryQuery}
                onChange={(e) => setGlossaryQuery(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 focus:border-cyan-600 focus:outline-none"
              />
            </div>
          </div>

          {filteredGlossary.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
              No glossary terms match your search.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredGlossary.map((item) => (
                <div key={item.id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold text-cyan-700">{item.category}</p>
                      <h3 className="text-base font-bold text-slate-900">{item.term}</h3>
                    </div>
                    <SpeakButton
                      sessionId={`glossary-${item.id}`}
                      text={`${item.term}. ${item.definition}${item.example ? ` Example: ${item.example}` : ''}`}
                      label="Listen"
                    />
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{item.definition}</p>
                  {item.example && (
                    <p className="border-t border-slate-100 pt-2 text-xs text-slate-500">
                      <strong className="text-slate-700">Example:</strong> {item.example}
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
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                Articles &amp; Reading Guides ({resources.length})
              </h2>
              <p className="text-xs text-slate-500">
                Structured explainers with built-in Read Aloud support and bookmarking.
              </p>
            </div>
            <Link
              to="/resources?tab=articles"
              className="text-xs font-semibold text-cyan-700 hover:underline"
            >
              Open Full Resource Library →
            </Link>
          </div>

          {resources.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
              No educational articles published yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {resources.map((res) => {
                const isSaved = savedResourceIds.includes(res.id);
                return (
                  <div
                    key={res.id}
                    className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span className="font-semibold text-cyan-700">{res.type}</span>
                        <span className="font-mono tabular-nums">{res.readingTimeMinutes} min read</span>
                      </div>
                      <h3 className="mt-1.5 text-base font-bold text-slate-900">{res.title}</h3>
                      <p className="mt-1 text-xs text-slate-600 leading-relaxed">{res.summary}</p>
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                      <span className="text-[11px] font-medium text-slate-500">
                        {isSaved ? 'Saved in Profile' : 'Audio reading supported'}
                      </span>
                      <Link
                        to={`/resources?tab=articles&article=${res.id}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0A1124] px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
                      >
                        <span>Read Guide</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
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
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                Live Classes &amp; Workshops
              </h2>
              <p className="text-xs text-slate-500">
                Upcoming sessions scheduled by CoinEdu educators.
              </p>
            </div>
            {events.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
                <Calendar className="mx-auto h-7 w-7 text-cyan-600" />
                <p className="mt-2 text-sm font-bold text-slate-900">No Live Sessions Scheduled Right Now</p>
                <p className="mt-1 text-xs text-slate-500">
                  All self-paced courses, quizzes, flashcards, and calculators remain available anytime.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {events.map((ev) => (
                  <div key={ev.id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
                    <p className="text-xs font-mono font-semibold text-cyan-700">
                      {ev.eventType} · {ev.durationMinutes} min
                    </p>
                    <h3 className="text-base font-bold text-slate-900">{ev.title}</h3>
                    <p className="text-xs text-slate-600">{ev.description}</p>
                    <p className="text-xs font-mono text-slate-500">Scheduled: {ev.scheduledDate}</p>
                    {ev.joinUrl && (
                      <a
                        href={ev.joinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#0A1124] px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        <span>Join Session</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <ActivitySection maxItems={8} className="border-t border-slate-200 pt-6" />
        </div>
      )}
    </div>
  );
};
