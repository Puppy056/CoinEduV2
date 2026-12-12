import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ArrowRight, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export interface SearchSuggestionTerm {
  id: string;
  slug: string;
  term: string;
  aliases: string[];
  officialDefinition: string;
  categoryName: string;
  matchedViaAlias?: boolean;
  matchedAlias?: string;
}

interface TermSearchBarProps {
  placeholder?: string;
  initialQuery?: string;
  size?: 'md' | 'lg';
  variant?: 'onDark' | 'onLight';
  onTermTracked?: () => void;
  onQuerySubmitted?: (query: string) => void;
  autoFocus?: boolean;
  className?: string;
}

export const TermSearchBar: React.FC<TermSearchBarProps> = ({
  placeholder = 'Search any financial term (e.g., Working Capital, EBITDA, WACC, Repo Rate, NWC)...',
  initialQuery = '',
  size = 'lg',
  variant = 'onDark',
  onTermTracked,
  onQuerySubmitted,
  autoFocus = false,
  className = '',
}) => {
  const { authFetch } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState(initialQuery);
  const [suggestions, setSuggestions] = useState<SearchSuggestionTerm[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [emptyFeedback, setEmptyFeedback] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  // Fetch suggestions on typing — NEVER increments search statistics on keystrokes
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setSuggestions([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        setLoading(true);
        const res = await fetch(
          `/api/dictionary/search?q=${encodeURIComponent(trimmed)}&limit=6`,
          { signal: controller.signal }
        );
        if (res.ok) {
          const data = await res.json();
          setSuggestions(Array.isArray(data.terms) ? data.terms : []);
        }
      } catch {
        // Ignore aborted requests
      } finally {
        setLoading(false);
      }
    }, 140);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const trackSearchAndNavigate = async (term: SearchSuggestionTerm, submittedQuery: string) => {
    setOpen(false);
    setEmptyFeedback(null);
    try {
      await authFetch('/api/student/search-track', {
        method: 'POST',
        body: JSON.stringify({ termId: term.id, query: submittedQuery || term.term }),
      });
      onTermTracked?.();
    } catch {
      // Proceed to term page even if tracking fails offline
    }
    navigate(`/dictionary/${term.slug}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      setEmptyFeedback('Enter a financial term, acronym, or concept to search.');
      return;
    }
    setEmptyFeedback(null);

    if (activeIndex >= 0 && suggestions[activeIndex]) {
      await trackSearchAndNavigate(suggestions[activeIndex], trimmed);
      return;
    }

    try {
      const res = await fetch(`/api/dictionary/search?q=${encodeURIComponent(trimmed)}&limit=5`);
      if (res.ok) {
        const data = await res.json();
        const terms: SearchSuggestionTerm[] = Array.isArray(data.terms) ? data.terms : [];
        if (terms.length > 0) {
          const top = terms[0];
          const exactMatch =
            top.term.toLowerCase() === trimmed.toLowerCase() ||
            (top.aliases || []).some((a) => a.toLowerCase() === trimmed.toLowerCase()) ||
            terms.length === 1;

          await authFetch('/api/student/search-track', {
            method: 'POST',
            body: JSON.stringify({ termId: top.id, query: trimmed }),
          });
          onTermTracked?.();

          if (exactMatch) {
            setOpen(false);
            navigate(`/dictionary/${top.slug}`);
            return;
          }
        }
      }
    } catch {
      // Fallback to dictionary results page
    }

    setOpen(false);
    onQuerySubmitted?.(trimmed);
    navigate(`/dictionary?q=${encodeURIComponent(trimmed)}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const wrapperStyles =
    variant === 'onDark'
      ? 'bg-white border-2 border-[#00B8DB]/80 shadow-lg focus-within:border-[#00B8DB]'
      : 'bg-white border border-slate-300 shadow-2xs focus-within:border-[#00B8DB] focus-within:ring-2 focus-within:ring-[#00B8DB]/20';

  const inputPadding =
    size === 'lg'
      ? 'py-3.5 pl-12 pr-28 text-sm sm:text-base'
      : 'py-2.5 pl-10 pr-24 text-xs sm:text-sm';

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <form onSubmit={handleSubmit} role="search" aria-label="Search financial dictionary">
        <div className={`relative flex items-center rounded-xl transition-all ${wrapperStyles}`}>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-4 h-5 w-5 text-[#0B2F61]"
          />
          <input
            type="search"
            value={query}
            autoFocus={autoFocus}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(-1);
              setEmptyFeedback(null);
              setOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            aria-label="Search financial terms"
            aria-autocomplete="list"
            aria-expanded={open && query.trim().length > 0}
            className={`w-full rounded-xl bg-transparent text-black placeholder:text-slate-500 focus:outline-none ${inputPadding}`}
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSuggestions([]);
                setEmptyFeedback(null);
              }}
              aria-label="Clear search query"
              className="absolute right-24 sm:right-28 rounded-md p-1.5 text-slate-400 hover:text-black transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="submit"
            className={`absolute right-1.5 inline-flex items-center gap-1.5 rounded-lg bg-[#00B8DB] font-semibold text-white hover:bg-[#009AB8] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              size === 'lg' ? 'px-4 py-2 text-xs sm:text-sm' : 'px-3 py-1.5 text-xs'
            }`}
          >
            <span>Search</span>
            {size === 'lg' && <ArrowRight className="hidden sm:inline h-3.5 w-3.5" />}
          </button>
        </div>
      </form>

      {emptyFeedback && (
        <p
          role="alert"
          className={`mt-2 text-xs font-medium ${variant === 'onDark' ? 'text-[#00B8DB]' : 'text-[#0B2F61]'}`}
        >
          {emptyFeedback}
        </p>
      )}

      {open && query.trim().length > 0 && (
        <div
          role="listbox"
          aria-label="Matching financial terms"
          className="absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
        >
          {loading && suggestions.length === 0 ? (
            <div className="px-4 py-4 text-xs text-slate-500">Searching CoinEdu Dictionary...</div>
          ) : suggestions.length === 0 ? (
            <div className="px-4 py-5 text-left">
              <p className="text-sm font-semibold text-black">
                No exact term found for “{query.trim()}”
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Try searching by acronym (e.g., WACC, NPV, GDP, SLR, EBITDA) or browse the full dictionary.
              </p>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  navigate(`/dictionary?q=${encodeURIComponent(query.trim())}`);
                }}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#00B8DB] hover:text-[#0B2F61]"
              >
                <span>Explore all financial terms</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {suggestions.map((item, index) => (
                <li key={item.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={index === activeIndex}
                    onClick={() => trackSearchAndNavigate(item, query.trim())}
                    className={`flex w-full items-start justify-between gap-4 px-4 py-3 text-left transition-colors cursor-pointer ${
                      index === activeIndex ? 'bg-[#E6F8FC]' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="font-display text-sm font-bold text-[#0B2F61]">
                          {item.term}
                        </span>
                        {item.matchedViaAlias && item.matchedAlias && (
                          <span className="text-xs text-[#00B8DB] font-medium">
                            Alias: {item.matchedAlias}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-600">
                        {item.officialDefinition}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-medium text-slate-500">
                      {item.categoryName}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};
