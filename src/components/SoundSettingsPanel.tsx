import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX, Music, Sparkles, BookOpen } from 'lucide-react';
import {
  getSoundSettings,
  saveSoundSettings,
  playSoundEffect,
  SOUND_PREF_CHANGED_EVENT,
  type SoundSettings,
} from '../utils/soundEffects';
import {
  getTtsPreferences,
  saveTtsPreferences,
  TTS_SPEED_OPTIONS,
  type TtsPreferences,
  type SpeechSpeed,
} from '../utils/textToSpeech';

interface SoundSettingsPanelProps {
  showReadingPreferences?: boolean;
  compact?: boolean;
}

export const SoundSettingsPanel: React.FC<SoundSettingsPanelProps> = ({
  showReadingPreferences = true,
  compact = false,
}) => {
  const [settings, setSettings] = useState<SoundSettings>(() => getSoundSettings());
  const [ttsPrefs, setTtsPrefs] = useState<TtsPreferences>(() => getTtsPreferences());

  useEffect(() => {
    const syncSound = () => setSettings(getSoundSettings());
    const syncTts = () => setTtsPrefs(getTtsPreferences());
    window.addEventListener(SOUND_PREF_CHANGED_EVENT, syncSound);
    window.addEventListener('coinedu:tts-pref-changed', syncTts);
    return () => {
      window.removeEventListener(SOUND_PREF_CHANGED_EVENT, syncSound);
      window.removeEventListener('coinedu:tts-pref-changed', syncTts);
    };
  }, []);

  const updateAudio = (patch: Partial<SoundSettings>) => {
    const next = saveSoundSettings(patch);
    setSettings(next);
  };

  const updateTts = (patch: Partial<TtsPreferences>) => {
    const next = saveTtsPreferences(patch);
    setTtsPrefs(next);
  };

  const handleTestSound = () => {
    if (settings.mutedAll) {
      updateAudio({ mutedAll: false, sfxEnabled: true });
    }
    playSoundEffect('earnCoins');
  };

  return (
    <div className="space-y-5">
      {/* Sound & Background Music Card */}
      <div className={`rounded-xl border border-slate-200 bg-white ${compact ? 'p-5' : 'p-6'} shadow-2xs space-y-5`}>
        <div className="flex flex-wrap sm:flex-nowrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Sound & Audio Settings
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Customize interactive learning cues and optional ambient study music. Saved locally on your device.
            </p>
          </div>
          <button
            type="button"
            onClick={() => updateAudio({ mutedAll: !settings.mutedAll })}
            aria-pressed={settings.mutedAll}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
              settings.mutedAll
                ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {settings.mutedAll ? (
              <>
                <VolumeX className="h-3.5 w-3.5" />
                <span>All Audio Muted</span>
              </>
            ) : (
              <>
                <Volume2 className="h-3.5 w-3.5 text-cyan-700" />
                <span>Mute All</span>
              </>
            )}
          </button>
        </div>

        <div className="space-y-4">
          {/* Sound Effects Toggle & Volume */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3.5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0A1124] text-cyan-400">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">Sound Effects</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Subtle chimes for correct answers, completed lessons, Coins earned, and achievements.
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={!settings.mutedAll && settings.sfxEnabled}
                aria-label="Toggle sound effects"
                onClick={() =>
                  updateAudio({
                    sfxEnabled: !settings.sfxEnabled,
                    mutedAll: !settings.sfxEnabled ? false : settings.mutedAll,
                  })
                }
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                  !settings.mutedAll && settings.sfxEnabled ? 'bg-cyan-500' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                    !settings.mutedAll && settings.sfxEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <label htmlFor="sfx-volume-slider" className="text-xs font-semibold text-slate-700 w-36">
                Effects Volume:{' '}
                <span className="font-mono tabular-nums text-cyan-700">
                  {Math.round(settings.sfxVolume * 100)}%
                </span>
              </label>
              <input
                id="sfx-volume-slider"
                type="range"
                min={0}
                max={100}
                step={5}
                disabled={settings.mutedAll || !settings.sfxEnabled}
                value={Math.round(settings.sfxVolume * 100)}
                onChange={(e) => updateAudio({ sfxVolume: Number(e.target.value) / 100 })}
                className="coinedu-slider flex-1 min-w-[140px] disabled:opacity-40"
              />
              <button
                type="button"
                onClick={handleTestSound}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Test Sound
              </button>
            </div>
          </div>

          {/* Background Music Toggle & Volume */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3.5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0A1124] text-cyan-400">
                  <Music className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">Ambient Background Music</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Off by default. Plays soft focus chords only on Student learning &amp; play screens and pauses automatically while lessons are read aloud.
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={!settings.mutedAll && settings.musicEnabled}
                aria-label="Toggle ambient background music"
                onClick={() =>
                  updateAudio({
                    musicEnabled: !settings.musicEnabled,
                    mutedAll: !settings.musicEnabled ? false : settings.mutedAll,
                  })
                }
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                  !settings.mutedAll && settings.musicEnabled ? 'bg-cyan-500' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                    !settings.mutedAll && settings.musicEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <label htmlFor="music-volume-slider" className="text-xs font-semibold text-slate-700 w-36">
                Music Volume:{' '}
                <span className="font-mono tabular-nums text-cyan-700">
                  {Math.round(settings.musicVolume * 100)}%
                </span>
              </label>
              <input
                id="music-volume-slider"
                type="range"
                min={5}
                max={100}
                step={5}
                disabled={settings.mutedAll || !settings.musicEnabled}
                value={Math.round(settings.musicVolume * 100)}
                onChange={(e) => updateAudio({ musicVolume: Number(e.target.value) / 100 })}
                className="coinedu-slider flex-1 min-w-[140px] disabled:opacity-40"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Reading & Text-to-Speech Preferences */}
      {showReadingPreferences && (
        <div className={`rounded-xl border border-slate-200 bg-white ${compact ? 'p-5' : 'p-6'} shadow-2xs space-y-4`}>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0A1124] text-cyan-400">
                <BookOpen className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Read Aloud (Text-to-Speech)
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Uses your browser&apos;s built-in voice synthesizer to read lessons, articles, and quiz questions aloud privately on your device.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={ttsPrefs.enabled}
              aria-label="Toggle Read Aloud controls"
              onClick={() => updateTts({ enabled: !ttsPrefs.enabled })}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                ttsPrefs.enabled ? 'bg-cyan-500' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                  ttsPrefs.enabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
            <span className="text-xs font-semibold text-slate-700">Default Reading Speed</span>
            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              {TTS_SPEED_OPTIONS.map((spd: SpeechSpeed) => (
                <button
                  key={spd}
                  type="button"
                  disabled={!ttsPrefs.enabled}
                  onClick={() => updateTts({ rate: spd })}
                  className={`rounded-md px-3 py-1.5 text-xs font-mono tabular-nums font-semibold transition-colors disabled:opacity-40 ${
                    ttsPrefs.rate === spd
                      ? 'bg-[#0A1124] text-cyan-300'
                      : 'text-slate-600 hover:bg-white hover:text-slate-900'
                  }`}
                >
                  {spd}×
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
