import React, { useState } from 'react';
import { Calendar, FileText, BookMarked } from 'lucide-react';
import type {
  CourseCategory,
  EducationalResource,
  GlossaryTerm,
  LearningEvent,
} from '../../types/models';

interface AdminResourcesEventsTabProps {
  categories: CourseCategory[];
  events: LearningEvent[];
  resources: EducationalResource[];
  glossary: GlossaryTerm[];
  authFetch: (input: string, init?: RequestInit) => Promise<Response>;
  onRefresh: () => Promise<void>;
  notify: (msg: string) => void;
  notifyErr: (msg: string) => void;
}

export const AdminResourcesEventsTab: React.FC<AdminResourcesEventsTabProps> = ({
  categories,
  events,
  resources,
  glossary,
  authFetch,
  onRefresh,
  notify,
  notifyErr,
}) => {
  const [subSection, setSubSection] = useState<'events' | 'resources' | 'glossary'>('events');

  // Event state
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [evtTitle, setEvtTitle] = useState('');
  const [evtDesc, setEvtDesc] = useState('');
  const [evtType, setEvtType] = useState<'LIVE_CLASS' | 'WORKSHOP' | 'QNA_SESSION'>('LIVE_CLASS');
  const [evtDate, setEvtDate] = useState('');
  const [evtDuration, setEvtDuration] = useState(60);
  const [evtJoinUrl, setEvtJoinUrl] = useState('');
  const [evtActive, setEvtActive] = useState(true);

  // Resource state
  const [editingResId, setEditingResId] = useState<string | null>(null);
  const [resTitle, setResTitle] = useState('');
  const [resCategoryId, setResCategoryId] = useState(categories[0]?.id || 'cat_personal_finance');
  const [resType, setResType] = useState<'ARTICLE' | 'GUIDE' | 'WORKSHEET'>('ARTICLE');
  const [resSummary, setResSummary] = useState('');
  const [resBody, setResBody] = useState('');
  const [resReadMinutes, setResReadMinutes] = useState(5);
  const [resPublished, setResPublished] = useState(true);

  // Glossary state
  const [editingGlosId, setEditingGlosId] = useState<string | null>(null);
  const [glosTerm, setGlosTerm] = useState('');
  const [glosCategory, setGlosCategory] = useState('Personal Finance');
  const [glosDefinition, setGlosDefinition] = useState('');
  const [glosExample, setGlosExample] = useState('');

  const resetEventForm = () => {
    setEditingEventId(null);
    setEvtTitle('');
    setEvtDesc('');
    setEvtType('LIVE_CLASS');
    setEvtDate('');
    setEvtDuration(60);
    setEvtJoinUrl('');
    setEvtActive(true);
  };

  const resetResourceForm = () => {
    setEditingResId(null);
    setResTitle('');
    setResCategoryId(categories[0]?.id || 'cat_personal_finance');
    setResType('ARTICLE');
    setResSummary('');
    setResBody('');
    setResReadMinutes(5);
    setResPublished(true);
  };

  const resetGlossaryForm = () => {
    setEditingGlosId(null);
    setGlosTerm('');
    setGlosCategory('Personal Finance');
    setGlosDefinition('');
    setGlosExample('');
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingEventId ? `/api/admin/events/${editingEventId}` : '/api/admin/events';
    const method = editingEventId ? 'PUT' : 'POST';
    const res = await authFetch(url, {
      method,
      body: JSON.stringify({
        title: evtTitle,
        description: evtDesc,
        eventType: evtType,
        scheduledDate: evtDate,
        durationMinutes: evtDuration,
        joinUrl: evtJoinUrl,
        isActive: evtActive,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notifyErr(data.error || 'Failed to save live learning event.');
      return;
    }
    notify(editingEventId ? 'Updated live learning event.' : `Scheduled event "${data.event.title}".`);
    resetEventForm();
    await onRefresh();
  };

  const handleDeleteEvent = async (id: string) => {
    const res = await authFetch(`/api/admin/events/${id}`, { method: 'DELETE' });
    if (res.ok) {
      if (editingEventId === id) resetEventForm();
      notify('Deleted live learning event.');
      await onRefresh();
    } else {
      const data = await res.json().catch(() => ({}));
      notifyErr(data.error || 'Failed to delete event.');
    }
  };

  const handleSaveResource = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingResId ? `/api/admin/resources/${editingResId}` : '/api/admin/resources';
    const method = editingResId ? 'PUT' : 'POST';
    const res = await authFetch(url, {
      method,
      body: JSON.stringify({
        title: resTitle,
        categoryId: resCategoryId,
        type: resType,
        summary: resSummary,
        contentBody: resBody,
        readingTimeMinutes: resReadMinutes,
        isPublished: resPublished,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notifyErr(data.error || 'Failed to save educational resource.');
      return;
    }
    notify(editingResId ? 'Updated educational resource.' : `Published resource "${data.resource.title}".`);
    resetResourceForm();
    await onRefresh();
  };

  const handleDeleteResource = async (id: string) => {
    const res = await authFetch(`/api/admin/resources/${id}`, { method: 'DELETE' });
    if (res.ok) {
      if (editingResId === id) resetResourceForm();
      notify('Deleted educational resource.');
      await onRefresh();
    } else {
      const data = await res.json().catch(() => ({}));
      notifyErr(data.error || 'Failed to delete resource.');
    }
  };

  const handleSaveGlossary = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingGlosId ? `/api/admin/glossary/${editingGlosId}` : '/api/admin/glossary';
    const method = editingGlosId ? 'PUT' : 'POST';
    const res = await authFetch(url, {
      method,
      body: JSON.stringify({
        term: glosTerm,
        category: glosCategory,
        definition: glosDefinition,
        example: glosExample,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notifyErr(data.error || 'Failed to save glossary term.');
      return;
    }
    notify(editingGlosId ? 'Updated glossary term.' : `Added glossary term "${data.term.term}".`);
    resetGlossaryForm();
    await onRefresh();
  };

  const handleDeleteGlossary = async (id: string) => {
    const res = await authFetch(`/api/admin/glossary/${id}`, { method: 'DELETE' });
    if (res.ok) {
      if (editingGlosId === id) resetGlossaryForm();
      notify('Deleted glossary term.');
      await onRefresh();
    } else {
      const data = await res.json().catch(() => ({}));
      notifyErr(data.error || 'Failed to delete glossary term.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSubSection('events')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            subSection === 'events'
              ? 'bg-[#0A1124] text-white'
              : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Calendar className="h-3.5 w-3.5" />
          <span>Live Learning Events ({events.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubSection('resources')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            subSection === 'resources'
              ? 'bg-[#0A1124] text-white'
              : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          <FileText className="h-3.5 w-3.5" />
          <span>Educational Resources ({resources.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubSection('glossary')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            subSection === 'glossary'
              ? 'bg-[#0A1124] text-white'
              : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          <BookMarked className="h-3.5 w-3.5" />
          <span>Financial Glossary ({glossary.length})</span>
        </button>
      </div>

      {/* LIVE LEARNING EVENTS */}
      {subSection === 'events' && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 self-start">
            <h2 className="text-base font-bold text-slate-900">
              {editingEventId ? 'Edit Live Learning Event' : 'Schedule Live Learning Event'}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Active events appear publicly under Resources → Live Classes & Events.
            </p>
            <form onSubmit={handleSaveEvent} className="mt-4 space-y-3">
              <div>
                <label htmlFor="evt-title" className="block text-xs font-semibold text-slate-700">
                  Event Title
                </label>
                <input
                  id="evt-title"
                  type="text"
                  required
                  value={evtTitle}
                  onChange={(e) => setEvtTitle(e.target.value)}
                  placeholder="Enter live session title"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="evt-type" className="block text-xs font-semibold text-slate-700">
                    Session Type
                  </label>
                  <select
                    id="evt-type"
                    value={evtType}
                    onChange={(e) => setEvtType(e.target.value as any)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  >
                    <option value="LIVE_CLASS">Live Class</option>
                    <option value="WORKSHOP">Workshop</option>
                    <option value="QNA_SESSION">Q&A Session</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="evt-dur" className="block text-xs font-semibold text-slate-700">
                    Duration (Minutes)
                  </label>
                  <input
                    id="evt-dur"
                    type="number"
                    min={15}
                    value={evtDuration}
                    onChange={(e) => setEvtDuration(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="evt-date" className="block text-xs font-semibold text-slate-700">
                  Scheduled Date & Time
                </label>
                <input
                  id="evt-date"
                  type="text"
                  required
                  value={evtDate}
                  onChange={(e) => setEvtDate(e.target.value)}
                  placeholder="e.g., Saturday, 7:00 PM IST"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label htmlFor="evt-desc" className="block text-xs font-semibold text-slate-700">
                  Description
                </label>
                <textarea
                  id="evt-desc"
                  rows={3}
                  value={evtDesc}
                  onChange={(e) => setEvtDesc(e.target.value)}
                  placeholder="Topics covered in this session..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label htmlFor="evt-url" className="block text-xs font-semibold text-slate-700">
                  Optional Meeting / Join URL (https://...)
                </label>
                <input
                  id="evt-url"
                  type="url"
                  value={evtJoinUrl}
                  onChange={(e) => setEvtJoinUrl(e.target.value)}
                  placeholder="https://..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={evtActive}
                  onChange={(e) => setEvtActive(e.target.checked)}
                />
                <span>Show publicly as an active upcoming session</span>
              </label>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  className="rounded-lg bg-[#0A1124] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  {editingEventId ? 'Save Event Changes' : 'Schedule Event'}
                </button>
                {editingEventId && (
                  <button
                    type="button"
                    onClick={resetEventForm}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-3">
            <h2 className="text-base font-bold text-slate-900">
              Configured Live Learning Events ({events.length})
            </h2>
            {events.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
                No live learning events are currently scheduled. Use the form on the left when you have a real upcoming session to publish.
              </div>
            ) : (
              events.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-cyan-700">{ev.eventType}</span>
                      <span aria-hidden="true">·</span>
                      <span>{ev.isActive ? 'Active' : 'Hidden'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{ev.durationMinutes} min</span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{ev.title}</h3>
                    <p className="text-xs text-slate-600">{ev.description}</p>
                    <p className="text-xs font-mono text-slate-500">Scheduled: {ev.scheduledDate}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingEventId(ev.id);
                        setEvtTitle(ev.title);
                        setEvtDesc(ev.description);
                        setEvtType(ev.eventType);
                        setEvtDate(ev.scheduledDate);
                        setEvtDuration(ev.durationMinutes);
                        setEvtJoinUrl(ev.joinUrl || '');
                        setEvtActive(ev.isActive);
                      }}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteEvent(ev.id)}
                      className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* EDUCATIONAL RESOURCES */}
      {subSection === 'resources' && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 self-start">
            <h2 className="text-base font-bold text-slate-900">
              {editingResId ? 'Edit Educational Resource' : 'Create Educational Resource'}
            </h2>
            <form onSubmit={handleSaveResource} className="mt-4 space-y-3">
              <div>
                <label htmlFor="res-title" className="block text-xs font-semibold text-slate-700">
                  Article / Guide Title
                </label>
                <input
                  id="res-title"
                  type="text"
                  required
                  value={resTitle}
                  onChange={(e) => setResTitle(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label htmlFor="res-cat" className="block text-xs font-semibold text-slate-700">
                    Category
                  </label>
                  <select
                    id="res-cat"
                    value={resCategoryId}
                    onChange={(e) => setResCategoryId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-2 text-xs"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="res-type" className="block text-xs font-semibold text-slate-700">
                    Type
                  </label>
                  <select
                    id="res-type"
                    value={resType}
                    onChange={(e) => setResType(e.target.value as any)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-2 text-xs"
                  >
                    <option value="ARTICLE">Article</option>
                    <option value="GUIDE">Guide</option>
                    <option value="WORKSHEET">Worksheet</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="res-min" className="block text-xs font-semibold text-slate-700">
                    Read Min
                  </label>
                  <input
                    id="res-min"
                    type="number"
                    min={1}
                    value={resReadMinutes}
                    onChange={(e) => setResReadMinutes(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-2 text-xs font-mono"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="res-summary" className="block text-xs font-semibold text-slate-700">
                  Short Summary
                </label>
                <input
                  id="res-summary"
                  type="text"
                  required
                  value={resSummary}
                  onChange={(e) => setResSummary(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label htmlFor="res-body" className="block text-xs font-semibold text-slate-700">
                  Article Body (Supports Markdown headings, lists & bold text)
                </label>
                <textarea
                  id="res-body"
                  rows={6}
                  required
                  value={resBody}
                  onChange={(e) => setResBody(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={resPublished}
                  onChange={(e) => setResPublished(e.target.checked)}
                />
                <span>Published publicly on CoinEdu Resources page</span>
              </label>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  className="rounded-lg bg-[#0A1124] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  {editingResId ? 'Save Resource Changes' : 'Create Resource'}
                </button>
                {editingResId && (
                  <button
                    type="button"
                    onClick={resetResourceForm}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-3">
            <h2 className="text-base font-bold text-slate-900">
              Educational Articles & Guides ({resources.length})
            </h2>
            {resources.map((r) => (
              <div
                key={r.id}
                className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-cyan-700">{r.type}</span>
                    <span aria-hidden="true">·</span>
                    <span>{r.readingTimeMinutes} min read</span>
                    <span aria-hidden="true">·</span>
                    <span>{r.isPublished ? 'Published' : 'Draft'}</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">{r.title}</h3>
                  <p className="text-xs text-slate-600">{r.summary}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingResId(r.id);
                      setResTitle(r.title);
                      setResCategoryId(r.categoryId);
                      setResType(r.type);
                      setResSummary(r.summary);
                      setResBody(r.contentBody);
                      setResReadMinutes(r.readingTimeMinutes);
                      setResPublished(r.isPublished);
                    }}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteResource(r.id)}
                    className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* FINANCIAL GLOSSARY */}
      {subSection === 'glossary' && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 self-start">
            <h2 className="text-base font-bold text-slate-900">
              {editingGlosId ? 'Edit Glossary Term' : 'Add Financial Glossary Term'}
            </h2>
            <form onSubmit={handleSaveGlossary} className="mt-4 space-y-3">
              <div>
                <label htmlFor="glos-term" className="block text-xs font-semibold text-slate-700">
                  Term
                </label>
                <input
                  id="glos-term"
                  type="text"
                  required
                  value={glosTerm}
                  onChange={(e) => setGlosTerm(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label htmlFor="glos-cat" className="block text-xs font-semibold text-slate-700">
                  Category
                </label>
                <input
                  id="glos-cat"
                  type="text"
                  required
                  value={glosCategory}
                  onChange={(e) => setGlosCategory(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label htmlFor="glos-def" className="block text-xs font-semibold text-slate-700">
                  Definition
                </label>
                <textarea
                  id="glos-def"
                  rows={3}
                  required
                  value={glosDefinition}
                  onChange={(e) => setGlosDefinition(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label htmlFor="glos-ex" className="block text-xs font-semibold text-slate-700">
                  Practical Example
                </label>
                <textarea
                  id="glos-ex"
                  rows={2}
                  value={glosExample}
                  onChange={(e) => setGlosExample(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  className="rounded-lg bg-[#0A1124] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  {editingGlosId ? 'Save Term Changes' : 'Add Glossary Term'}
                </button>
                {editingGlosId && (
                  <button
                    type="button"
                    onClick={resetGlossaryForm}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-3">
            <h2 className="text-base font-bold text-slate-900">
              Financial Glossary Terms ({glossary.length})
            </h2>
            {glossary.map((g) => (
              <div
                key={g.id}
                className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900">{g.term}</h3>
                    <span className="text-[11px] font-semibold text-cyan-700">{g.category}</span>
                  </div>
                  <p className="text-xs text-slate-700">{g.definition}</p>
                  {g.example && (
                    <p className="text-[11px] text-slate-500">
                      <strong>Example:</strong> {g.example}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingGlosId(g.id);
                      setGlosTerm(g.term);
                      setGlosCategory(g.category);
                      setGlosDefinition(g.definition);
                      setGlosExample(g.example || '');
                    }}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteGlossary(g.id)}
                    className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
