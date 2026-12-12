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
        className={`flex items-center justify-between gap-3 rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] px-4 py-2.5 text-xs text-[#6E6A7C] ${className}`}
      >
        <span className="inline-flex items-center gap-2">
          <VolumeX className="h-3.5 w-3.5 text-[#6E6A7C]" />
          <span>Read Aloud is turned off in your reading preferences.</span>
        </span>
        <button
          type="button"
          onClick={() => {
            saveTtsPreferences({ enabled: true });
            setTtsEnabled(true);
          }}
          className="font-semibold text-[#6D28D9] hover:text-[#5B21B6] hover:underline whitespace-nowrap shrink-0"
        >
          Enable Read Aloud
        </button>
      </div>
    );
  }

  if (!state.supported) {
    return (
      <div
        className={`flex items-center gap-2 rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] px-4 py-2.5 text-xs text-[#6E6A7C] ${className}`}
      >
        <VolumeX className="h-3.5 w-3.5 shrink-0 text-[#6E6A7C]" />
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
          ? 'border-[#6D28D9]/40 bg-[#F5F3FF]/60'
          : 'border-[#E6E3DC] bg-[#FAF9F6]'
      } px-4 py-3 ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: Primary Play/Pause + Label */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={handlePrimaryToggle}
            aria-label={isPlaying ? 'Pause reading aloud' : isPaused ? 'Resume reading aloud' : label}
            className="inline-flex min-h-[38px] items-center gap-2 rounded-lg bg-[#15131B] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#2A2635] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] transition-colors shrink-0"
          >
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5 text-[#C4B5FD]" />
                <span>Pause</span>
              </>
            ) : isPaused ? (
              <>
                <Play className="h-3.5 w-3.5 text-[#C4B5FD]" />
                <span>Resume</span>
              </>
            ) : (
              <>
                <Volume2 className="h-3.5 w-3.5 text-[#C4B5FD]" />
                <span>{label}</span>
              </>
            )}
          </button>

          {isActive && (
            <button
              type="button"
              onClick={() => speechController.stop()}
              aria-label="Stop reading aloud"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#DDD9D0] bg-white px-3 py-2 text-xs font-medium text-[#474454] hover:bg-[#F3F1EC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] transition-colors shrink-0"
            >
              <Square className="h-3 w-3 fill-current" />
              <span>Stop</span>
            </button>
          )}

          {isActive && (
            <span className="hidden sm:inline text-xs font-mono tabular-nums text-[#6D28D9] font-medium">
              {state.activeSegmentIndex + 1} / {segments.length}
            </span>
          )}
        </div>

        {/* Right: Speed Controls & Voice Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Reading speed"
            className="inline-flex items-center rounded-lg border border-[#E6E3DC] bg-white p-0.5"
          >
            {TTS_SPEED_OPTIONS.map((spd: SpeechSpeed) => {
              const selected = state.rate === spd;
              return (
                <button
                  key={spd}
                  type="button"
                  onClick={() => speechController.setRate(spd)}
                  aria-pressed={selected}
                  className={`rounded-md px-2 py-1 text-xs font-mono tabular-nums font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] ${
                    selected
                      ? 'bg-[#15131B] text-[#C4B5FD]'
                      : 'text-[#474454] hover:bg-[#F3F1EC] hover:text-[#15131B]'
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
              className="inline-flex items-center gap-1 rounded-lg border border-[#E6E3DC] bg-white px-2.5 py-1.5 text-xs font-medium text-[#474454] hover:bg-[#F3F1EC] hover:text-[#15131B] transition-colors"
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
        <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-[#E6E3DC] pt-3">
          <label htmlFor={`tts-voice-${sessionId}`} className="text-xs font-medium text-[#474454]">
            Device voice &amp; language
          </label>
          <select
            id={`tts-voice-${sessionId}`}
            value={state.voiceURI}
            onChange={(e) => speechController.setVoice(e.target.value)}
            className="w-full sm:w-72 rounded-lg border border-[#DDD9D0] bg-white px-2.5 py-1.5 text-xs text-[#15131B] focus:border-[#6D28D9] focus:outline-none"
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
        <div className="mt-3 space-y-2 border-t border-[#6D28D9]/20 pt-2.5">
          <div className="h-1 w-full overflow-hidden rounded-full bg-[#E6E3DC]">
            <div
              className="h-full bg-[#6D28D9] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <p className="text-xs leading-relaxed text-[#2B2836]" aria-live="polite">
            <span className="mr-2 font-medium text-[#6D28D9]">Reading now:</span>
            <span className="rounded bg-white px-1.5 py-0.5 font-medium text-[#15131B] ring-1 ring-[#6D28D9]/20">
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
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] ${
        isPlaying
          ? 'border-[#6D28D9] bg-[#F5F3FF] text-[#6D28D9]'
          : 'border-[#E6E3DC] bg-white text-[#474454] hover:border-[#DDD9D0] hover:bg-[#FAF9F6] hover:text-[#15131B]'
      } ${className}`}
    >
      {isPlaying ? (
        <>
          <Square className="h-3 w-3 fill-current" />
          <span>Stop</span>
        </>
      ) : (
        <>
          <Volume2 className="h-3.5 w-3.5 text-[#6D28D9]" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
};
