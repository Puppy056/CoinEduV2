import React, { useEffect, useMemo, useState } from 'react';
import { Volume2, Play, Pause, Square, ChevronDown, ChevronUp, VolumeX } from 'lucide-react';
import {
  speechController,
  extractReadableSegmentsFromMarkdown,
  extractReadableSegmentsFromPlainText,
  getTtsPreferences,
  saveTtsPreferences,
  TTS_SPEED_OPTIONS,
  type SpeechControllerState,
  type SpeechSpeed,
} from '../utils/textToSpeech';

interface ReadAloudBarProps {
  sessionId: string;
  title?: string;
  markdownContent: string;
  extraNotes?: string;
  label?: string;
  onActiveSegmentTextChange?: (activeText: string | null) => void;
  className?: string;
}

/**
 * Compact, non-intrusive browser-native Text-to-Speech player for CoinEdu lessons and articles.
 * Uses window.speechSynthesis exclusively (zero external APIs, zero server calls).
 */
export const ReadAloudBar: React.FC<ReadAloudBarProps> = ({
  sessionId,
  title,
  markdownContent,
  extraNotes,
  label = 'Listen to this lesson',
  onActiveSegmentTextChange,
  className = '',
}) => {
  const [state, setState] = useState<SpeechControllerState>(() => speechController.getState());
  const [showVoicePicker, setShowVoicePicker] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState<boolean>(() => getTtsPreferences().enabled);

  const segments = useMemo(
    () => extractReadableSegmentsFromMarkdown(markdownContent, title, extraNotes),
    [markdownContent, title, extraNotes]
  );

  useEffect(() => {
    const unsub = speechController.subscribe(setState);
    const syncPrefs = () => setTtsEnabled(getTtsPreferences().enabled);
    window.addEventListener('coinedu:tts-pref-changed', syncPrefs);
    return () => {
      unsub();
      window.removeEventListener('coinedu:tts-pref-changed', syncPrefs);
    };
  }, []);

  // Stop speech automatically when switching lessons or navigating away
  useEffect(() => {
    return () => {
      const current = speechController.getState();
      if (current.sessionId === sessionId) {
        speechController.stop();
      }
    };
  }, [sessionId]);

  const isThisSession = state.sessionId === sessionId;
  const isPlaying = isThisSession && state.status === 'playing';
  const isPaused = isThisSession && state.status === 'paused';
  const isActive = isPlaying || isPaused;

  const activeSegment =
    isActive && state.activeSegmentIndex >= 0 ? segments[state.activeSegmentIndex] : null;

  useEffect(() => {
    if (!onActiveSegmentTextChange) return;
    onActiveSegmentTextChange(activeSegment ? activeSegment.text : null);
  }, [activeSegment, onActiveSegmentTextChange]);

  useEffect(() => {
    return () => {
      onActiveSegmentTextChange?.(null);
    };
  }, [onActiveSegmentTextChange]);

  if (!ttsEnabled) {
    return (
      <div
        className={`flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-500 ${className}`}
      >
        <span className="inline-flex items-center gap-2">
          <VolumeX className="h-3.5 w-3.5 text-slate-400" />
          <span>Read Aloud is turned off in your reading preferences.</span>
        </span>
        <button
          type="button"
          onClick={() => {
            saveTtsPreferences({ enabled: true });
            setTtsEnabled(true);
          }}
          className="font-semibold text-cyan-700 hover:underline whitespace-nowrap shrink-0"
        >
          Enable Read Aloud
        </button>
      </div>
    );
  }

  if (!state.supported) {
    return (
      <div
        className={`flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-500 ${className}`}
      >
        <VolumeX className="h-3.5 w-3.5 shrink-0 text-slate-400" />
        <span>Read Aloud is unavailable in this browser.</span>
      </div>
    );
  }

  if (segments.length === 0) return null;

  const handlePrimaryToggle = () => {
    if (isPlaying) {
      speechController.pause();
    } else if (isPaused) {
      speechController.resume();
    } else {
      speechController.play(sessionId, segments, 0);
    }
  };

  const progressPct =
    isActive && segments.length > 0
      ? Math.min(100, Math.round(((state.activeSegmentIndex + 1) / segments.length) * 100))
      : 0;

  return (
    <div
      role="region"
      aria-label="Lesson Read Aloud Controls"
      className={`rounded-xl border transition-colors ${
        isActive
          ? 'border-cyan-500/50 bg-cyan-50/40'
          : 'border-slate-200 bg-slate-50/80'
      } px-4 py-3 ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: Primary Play/Pause + Label */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={handlePrimaryToggle}
            aria-label={isPlaying ? 'Pause reading aloud' : isPaused ? 'Resume reading aloud' : label}
            className="inline-flex min-h-[38px] items-center gap-2 rounded-lg bg-[#0A1124] px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 transition-colors shrink-0"
          >
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5 text-cyan-400" />
                <span>Pause</span>
              </>
            ) : isPaused ? (
              <>
                <Play className="h-3.5 w-3.5 text-cyan-400" />
                <span>Resume</span>
              </>
            ) : (
              <>
                <Volume2 className="h-3.5 w-3.5 text-cyan-400" />
                <span>{label}</span>
              </>
            )}
          </button>

          {isActive && (
            <button
              type="button"
              onClick={() => speechController.stop()}
              aria-label="Stop reading aloud"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 transition-colors shrink-0"
            >
              <Square className="h-3 w-3 fill-current" />
              <span>Stop</span>
            </button>
          )}

          {isActive && (
            <span className="hidden sm:inline text-[11px] font-mono tabular-nums text-cyan-800 font-semibold">
              {state.activeSegmentIndex + 1} / {segments.length}
            </span>
          )}
        </div>

        {/* Right: Speed Pills & Voice Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Reading speed"
            className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5"
          >
            {TTS_SPEED_OPTIONS.map((spd: SpeechSpeed) => {
              const selected = state.rate === spd;
              return (
                <button
                  key={spd}
                  type="button"
                  onClick={() => speechController.setRate(spd)}
                  aria-pressed={selected}
                  className={`rounded-md px-2 py-1 text-[11px] font-mono tabular-nums font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                    selected
                      ? 'bg-[#0A1124] text-cyan-300'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {spd}×
                </button>
              );
            })}
          </div>

          {state.voices.length > 0 && (
            <button
              type="button"
              onClick={() => setShowVoicePicker((v) => !v)}
              aria-expanded={showVoicePicker}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <span>Voice</span>
              {showVoicePicker ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Optional Voice / Language Selector */}
      {showVoicePicker && state.voices.length > 0 && (
        <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-slate-200/80 pt-3">
          <label htmlFor={`tts-voice-${sessionId}`} className="text-[11px] font-semibold text-slate-600">
            Device Voice & Language
          </label>
          <select
            id={`tts-voice-${sessionId}`}
            value={state.voiceURI}
            onChange={(e) => speechController.setVoice(e.target.value)}
            className="w-full sm:w-72 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-cyan-600 focus:outline-none"
          >
            <option value="">System Default Voice</option>
            {state.voices.map((v) => (
              <option key={v.voiceURI} value={v.voiceURI}>
                {v.name} ({v.lang})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Live spoken sentence highlight strip */}
      {isActive && activeSegment && (
        <div className="mt-3 space-y-2 border-t border-cyan-200/70 pt-2.5">
          <div className="h-1 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full bg-cyan-600 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <p className="text-xs leading-relaxed text-slate-800" aria-live="polite">
            <span className="mr-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-700">
              Reading now
            </span>
            <span className="rounded bg-cyan-100/90 px-1.5 py-0.5 font-medium text-slate-950">
              {activeSegment.text}
            </span>
          </p>
        </div>
      )}

      {isThisSession && state.error && (
        <p role="alert" className="mt-2 text-xs font-medium text-amber-800">
          {state.error}
        </p>
      )}
    </div>
  );
};

interface SpeakButtonProps {
  sessionId: string;
  text: string;
  label?: string;
  className?: string;
}

/**
 * Minimal inline Read Aloud button for quiz questions, explanations, and glossary definitions.
 */
export const SpeakButton: React.FC<SpeakButtonProps> = ({
  sessionId,
  text,
  label = 'Listen',
  className = '',
}) => {
  const [state, setState] = useState<SpeechControllerState>(() => speechController.getState());
  const [ttsEnabled, setTtsEnabled] = useState<boolean>(() => getTtsPreferences().enabled);

  useEffect(() => {
    const unsub = speechController.subscribe(setState);
    const syncPrefs = () => setTtsEnabled(getTtsPreferences().enabled);
    window.addEventListener('coinedu:tts-pref-changed', syncPrefs);
    return () => {
      unsub();
      window.removeEventListener('coinedu:tts-pref-changed', syncPrefs);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (speechController.getState().sessionId === sessionId) {
        speechController.stop();
      }
    };
  }, [sessionId]);

  if (!ttsEnabled || !state.supported || !text.trim()) return null;

  const isPlaying = state.sessionId === sessionId && state.status === 'playing';

  const handleClick = () => {
    if (isPlaying) {
      speechController.stop();
    } else {
      speechController.play(sessionId, extractReadableSegmentsFromPlainText(text), 0);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={isPlaying ? 'Stop listening' : label}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
        isPlaying
          ? 'border-cyan-600 bg-cyan-50 text-cyan-800'
          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900'
      } ${className}`}
    >
      {isPlaying ? (
        <>
          <Square className="h-3 w-3 fill-current" />
          <span>Stop</span>
        </>
      ) : (
        <>
          <Volume2 className="h-3.5 w-3.5 text-cyan-700" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
};
