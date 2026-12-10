export type SoundEffectType =
  // Existing & backwards-compatible identifiers
  | 'welcome'
  | 'correct'
  | 'incorrect'
  | 'quizComplete'
  | 'chapterComplete'
  | 'achievement'
  | 'success'
  | 'flip'
  // Navigation & interaction (meaningful interactive transitions only)
  | 'openActivity'
  | 'selectAnswer'
  | 'completeAction'
  | 'unlockFeature'
  // Learning progression
  | 'lessonComplete'
  | 'courseComplete'
  | 'quizPass'
  // Rewards & achievements
  | 'earnCoins'
  | 'unlockAchievement'
  | 'levelUp'
  | 'maintainStreak'
  | 'dailyChallengeComplete'
  // Challenges & competition
  | 'startChallenge'
  | 'winChallenge'
  | 'loseChallenge'
  | 'reachLeaderboard';

export interface SoundSettings {
  sfxEnabled: boolean;
  musicEnabled: boolean;
  sfxVolume: number; // 0 to 1
  musicVolume: number; // 0 to 1
  mutedAll: boolean;
}

const LEGACY_SOUND_PREF_KEY = 'coinedu_sound_enabled';
const SOUND_SETTINGS_KEY = 'coinedu_audio_settings_v2';
export const SOUND_PREF_CHANGED_EVENT = 'coinedu:sound-pref-changed';

export const DEFAULT_SOUND_SETTINGS: SoundSettings = {
  sfxEnabled: true,
  musicEnabled: false, // Strictly OFF by default
  sfxVolume: 0.7,
  musicVolume: 0.25,
  mutedAll: false,
};

export function clampVolume(value: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(1, Math.round(value * 100) / 100));
}

export function normalizeSoundSettings(
  partial: Partial<SoundSettings> | null | undefined
): SoundSettings {
  return {
    sfxEnabled:
      typeof partial?.sfxEnabled === 'boolean'
        ? partial.sfxEnabled
        : DEFAULT_SOUND_SETTINGS.sfxEnabled,
    musicEnabled:
      typeof partial?.musicEnabled === 'boolean'
        ? partial.musicEnabled
        : DEFAULT_SOUND_SETTINGS.musicEnabled,
    sfxVolume: clampVolume(
      typeof partial?.sfxVolume === 'number' ? partial.sfxVolume : DEFAULT_SOUND_SETTINGS.sfxVolume,
      DEFAULT_SOUND_SETTINGS.sfxVolume
    ),
    musicVolume: clampVolume(
      typeof partial?.musicVolume === 'number'
        ? partial.musicVolume
        : DEFAULT_SOUND_SETTINGS.musicVolume,
      DEFAULT_SOUND_SETTINGS.musicVolume
    ),
    mutedAll:
      typeof partial?.mutedAll === 'boolean'
        ? partial.mutedAll
        : DEFAULT_SOUND_SETTINGS.mutedAll,
  };
}

/**
 * Determines whether subtle ambient background music is permitted on a given route.
 * Music is strictly restricted to student learning/play spaces and NEVER allowed on
 * login, registration, password reset, settings, admin, or public marketing pages.
 */
export function isRouteMusicEligible(pathname: string, isStudentEligible: boolean): boolean {
  if (!isStudentEligible) return false;
  const cleanPath = (pathname || '/').split('?')[0].toLowerCase();
  if (
    cleanPath.startsWith('/admin') ||
    cleanPath.startsWith('/login') ||
    cleanPath.startsWith('/register') ||
    cleanPath.startsWith('/forgot-password') ||
    cleanPath.startsWith('/reset-password') ||
    cleanPath.startsWith('/settings')
  ) {
    return false;
  }
  return cleanPath === '/student' || cleanPath.startsWith('/student/courses/');
}

export function getSoundSettings(): SoundSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_SOUND_SETTINGS };
  try {
    const raw = window.localStorage.getItem(SOUND_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SoundSettings>;
      return normalizeSoundSettings(parsed);
    }
    // Migrate legacy single boolean preference gracefully (background music still stays OFF by default)
    const legacy = window.localStorage.getItem(LEGACY_SOUND_PREF_KEY);
    if (legacy !== null) {
      return normalizeSoundSettings({
        sfxEnabled: legacy === 'true',
        musicEnabled: false,
      });
    }
    return { ...DEFAULT_SOUND_SETTINGS };
  } catch {
    return { ...DEFAULT_SOUND_SETTINGS };
  }
}

export function saveSoundSettings(next: Partial<SoundSettings>): SoundSettings {
  const merged = normalizeSoundSettings({ ...getSoundSettings(), ...next });
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SOUND_SETTINGS_KEY, JSON.stringify(merged));
      window.localStorage.setItem(
        LEGACY_SOUND_PREF_KEY,
        String(!merged.mutedAll && merged.sfxEnabled)
      );
      window.dispatchEvent(
        new CustomEvent(SOUND_PREF_CHANGED_EVENT, {
          detail: {
            enabled: !merged.mutedAll && merged.sfxEnabled,
            settings: merged,
          },
        })
      );
    } catch {
      // Ignore storage restrictions
    }
  }
  syncAmbientGain();
  if (merged.mutedAll || !merged.musicEnabled) {
    stopBackgroundMusic();
  } else if (lastEligibleRoute && userInteracted) {
    startBackgroundMusic();
  }
  return merged;
}

// Backwards-compatible helpers used by AuthContext & existing callers
export function isSoundEnabled(): boolean {
  const s = getSoundSettings();
  return !s.mutedAll && s.sfxEnabled;
}

export function setSoundEnabled(enabled: boolean): void {
  const current = getSoundSettings();
  saveSoundSettings({
    sfxEnabled: enabled,
    mutedAll: enabled ? false : current.mutedAll,
  });
}

// ============================================================================
// WEB AUDIO API ENGINE (Synthesized, zero copyrighted assets, anti-overlap)
// ============================================================================

let sharedAudioCtx: AudioContext | null = null;
let userInteracted = false;
let interactionListenerBound = false;
let lastPlayTimestamp = 0;
let lastEffectPlayed: SoundEffectType | null = null;

function bindUserInteractionListeners(): void {
  if (typeof window === 'undefined' || interactionListenerBound) return;
  interactionListenerBound = true;
  const markInteracted = () => {
    userInteracted = true;
    const settings = getSoundSettings();
    if (settings.musicEnabled && !settings.mutedAll && lastEligibleRoute) {
      startBackgroundMusic();
    }
  };
  window.addEventListener('pointerdown', markInteracted, { passive: true });
  window.addEventListener('keydown', markInteracted, { passive: true });
}

if (typeof window !== 'undefined') {
  bindUserInteractionListeners();
}

function getAudioContext(allowCreate = true): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  try {
    if (!sharedAudioCtx) {
      if (!allowCreate) return null;
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function scheduleTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  gainPeak: number,
  waveType: OscillatorType = 'sine',
  volumeMultiplier = 1,
  endFreq?: number
) {
  const scaledPeak = Math.max(0.0002, gainPeak * volumeMultiplier);
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = waveType;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq && endFreq > 0) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(scaledPeak, now + Math.min(0.02, duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.025);
}

/**
 * Plays a short, refined, original Web Audio synthesized sound effect.
 * Enforces anti-overlap throttling, user volume & mute preferences, and fails silently.
 */
export function playSoundEffect(effect: SoundEffectType): void {
  const settings = getSoundSettings();
  if (settings.mutedAll || !settings.sfxEnabled || settings.sfxVolume <= 0.01) return;

  const nowMs = Date.now();
  // Prevent overlapping clashes from rapid consecutive taps
  if (nowMs - lastPlayTimestamp < 55 && lastEffectPlayed === effect) {
    return;
  }
  if (nowMs - lastPlayTimestamp < 32) {
    return;
  }
  lastPlayTimestamp = nowMs;
  lastEffectPlayed = effect;

  const ctx = getAudioContext(true);
  if (!ctx) return;

  const vol = settings.sfxVolume;

  try {
    switch (effect) {
      // Navigation & Meaningful Interaction
      case 'welcome':
        scheduleTone(ctx, 523.25, 0.0, 0.22, 0.085, 'sine', vol);
        scheduleTone(ctx, 659.25, 0.08, 0.24, 0.08, 'sine', vol);
        scheduleTone(ctx, 783.99, 0.17, 0.34, 0.09, 'triangle', vol);
        break;
      case 'openActivity':
        scheduleTone(ctx, 440.0, 0.0, 0.1, 0.055, 'sine', vol);
        scheduleTone(ctx, 587.33, 0.055, 0.14, 0.06, 'sine', vol);
        break;
      case 'selectAnswer':
        scheduleTone(ctx, 493.88, 0.0, 0.06, 0.045, 'sine', vol, 523.25);
        break;
      case 'completeAction':
      case 'success':
        scheduleTone(ctx, 587.33, 0.0, 0.12, 0.065, 'sine', vol);
        scheduleTone(ctx, 783.99, 0.065, 0.18, 0.07, 'sine', vol);
        break;
      case 'unlockFeature':
        scheduleTone(ctx, 659.25, 0.0, 0.14, 0.07, 'sine', vol);
        scheduleTone(ctx, 880.0, 0.08, 0.16, 0.075, 'sine', vol);
        scheduleTone(ctx, 1174.66, 0.16, 0.28, 0.07, 'triangle', vol);
        break;
      case 'flip':
        scheduleTone(ctx, 420.0, 0.0, 0.055, 0.038, 'sine', vol, 510.0);
        break;

      // Learning
      case 'correct':
        scheduleTone(ctx, 587.33, 0.0, 0.13, 0.08, 'sine', vol);
        scheduleTone(ctx, 880.0, 0.075, 0.22, 0.09, 'sine', vol);
        break;
      case 'incorrect':
        // Warm, gentle muted nudge — never harsh
        scheduleTone(ctx, 329.63, 0.0, 0.13, 0.065, 'triangle', vol);
        scheduleTone(ctx, 277.18, 0.085, 0.18, 0.06, 'triangle', vol);
        break;
      case 'lessonComplete':
        scheduleTone(ctx, 523.25, 0.0, 0.15, 0.075, 'sine', vol);
        scheduleTone(ctx, 659.25, 0.08, 0.16, 0.08, 'sine', vol);
        scheduleTone(ctx, 783.99, 0.16, 0.26, 0.085, 'triangle', vol);
        break;
      case 'chapterComplete':
        scheduleTone(ctx, 523.25, 0.0, 0.14, 0.075, 'sine', vol);
        scheduleTone(ctx, 659.25, 0.07, 0.15, 0.08, 'sine', vol);
        scheduleTone(ctx, 783.99, 0.14, 0.18, 0.085, 'sine', vol);
        scheduleTone(ctx, 1046.5, 0.22, 0.32, 0.09, 'triangle', vol);
        break;
      case 'courseComplete':
        scheduleTone(ctx, 523.25, 0.0, 0.18, 0.08, 'sine', vol);
        scheduleTone(ctx, 659.25, 0.09, 0.18, 0.08, 'sine', vol);
        scheduleTone(ctx, 783.99, 0.18, 0.22, 0.085, 'sine', vol);
        scheduleTone(ctx, 987.77, 0.27, 0.24, 0.085, 'sine', vol);
        scheduleTone(ctx, 1046.5, 0.36, 0.45, 0.1, 'triangle', vol);
        break;
      case 'quizComplete':
      case 'quizPass':
        scheduleTone(ctx, 523.25, 0.0, 0.16, 0.08, 'sine', vol);
        scheduleTone(ctx, 659.25, 0.08, 0.16, 0.08, 'sine', vol);
        scheduleTone(ctx, 783.99, 0.16, 0.18, 0.085, 'sine', vol);
        scheduleTone(ctx, 1046.5, 0.25, 0.36, 0.095, 'triangle', vol);
        break;

      // Rewards & Achievements
      case 'earnCoins':
        scheduleTone(ctx, 987.77, 0.0, 0.09, 0.065, 'sine', vol);
        scheduleTone(ctx, 1318.51, 0.065, 0.2, 0.07, 'triangle', vol);
        break;
      case 'achievement':
      case 'unlockAchievement':
        scheduleTone(ctx, 587.33, 0.0, 0.16, 0.08, 'sine', vol);
        scheduleTone(ctx, 739.99, 0.085, 0.18, 0.08, 'sine', vol);
        scheduleTone(ctx, 880.0, 0.17, 0.32, 0.09, 'triangle', vol);
        break;
      case 'levelUp':
        scheduleTone(ctx, 440.0, 0.0, 0.12, 0.075, 'sine', vol);
        scheduleTone(ctx, 554.37, 0.075, 0.14, 0.08, 'sine', vol);
        scheduleTone(ctx, 659.25, 0.15, 0.16, 0.085, 'sine', vol);
        scheduleTone(ctx, 880.0, 0.23, 0.38, 0.095, 'triangle', vol);
        break;
      case 'maintainStreak':
        scheduleTone(ctx, 523.25, 0.0, 0.14, 0.07, 'sine', vol);
        scheduleTone(ctx, 783.99, 0.08, 0.26, 0.08, 'triangle', vol);
        break;
      case 'dailyChallengeComplete':
        scheduleTone(ctx, 587.33, 0.0, 0.14, 0.075, 'sine', vol);
        scheduleTone(ctx, 783.99, 0.08, 0.16, 0.08, 'sine', vol);
        scheduleTone(ctx, 1174.66, 0.17, 0.34, 0.085, 'triangle', vol);
        break;

      // Competition & Challenges
      case 'startChallenge':
        scheduleTone(ctx, 440.0, 0.0, 0.09, 0.065, 'triangle', vol);
        scheduleTone(ctx, 659.25, 0.1, 0.16, 0.075, 'sine', vol);
        break;
      case 'winChallenge':
        scheduleTone(ctx, 523.25, 0.0, 0.14, 0.08, 'sine', vol);
        scheduleTone(ctx, 659.25, 0.08, 0.14, 0.08, 'sine', vol);
        scheduleTone(ctx, 783.99, 0.16, 0.16, 0.085, 'sine', vol);
        scheduleTone(ctx, 1046.5, 0.24, 0.36, 0.095, 'triangle', vol);
        break;
      case 'loseChallenge':
        scheduleTone(ctx, 392.0, 0.0, 0.16, 0.06, 'sine', vol);
        scheduleTone(ctx, 349.23, 0.12, 0.24, 0.055, 'triangle', vol);
        break;
      case 'reachLeaderboard':
        scheduleTone(ctx, 659.25, 0.0, 0.12, 0.075, 'sine', vol);
        scheduleTone(ctx, 783.99, 0.08, 0.14, 0.08, 'sine', vol);
        scheduleTone(ctx, 1046.5, 0.16, 0.28, 0.085, 'triangle', vol);
        break;
    }
  } catch {
    // Fail gracefully if browser blocks audio
  }
}

// ============================================================================
// SUBTLE AMBIENT BACKGROUND MUSIC SYNTHESIZER (Opt-in, OFF by default)
// ============================================================================

let ambientTimerId: number | null = null;
let ambientMasterGain: GainNode | null = null;
let ambientStep = 0;
let ambientRunning = false;
let lastEligibleRoute = false;
let speechDuckingActive = false;

// Warm pentatonic study progression (C major 9 / A minor 7 feel, calm & non-distracting)
const AMBIENT_CHORDS: number[][] = [
  [261.63, 329.63, 392.0], // C4, E4, G4
  [220.0, 261.63, 329.63], // A3, C4, E4
  [174.61, 220.0, 261.63], // F3, A3, C4
  [196.0, 246.94, 293.66], // G3, B3, D4
];

function computeTargetMusicGain(settings: SoundSettings): number {
  if (settings.mutedAll || !settings.musicEnabled || speechDuckingActive) {
    return 0.0001;
  }
  // Keep ambient music genuinely subtle (max ~0.045 master gain)
  return Math.max(0.0001, settings.musicVolume * 0.042);
}

function syncAmbientGain(): void {
  if (!ambientMasterGain || !sharedAudioCtx) return;
  try {
    const target = computeTargetMusicGain(getSoundSettings());
    ambientMasterGain.gain.setTargetAtTime(target, sharedAudioCtx.currentTime, 0.25);
  } catch {
    // Ignore audio context state errors
  }
}

function playAmbientPhrase(): void {
  const settings = getSoundSettings();
  if (!ambientRunning || settings.mutedAll || !settings.musicEnabled || !lastEligibleRoute) {
    return;
  }
  if (speechDuckingActive) return;

  const ctx = getAudioContext(false);
  if (!ctx || ctx.state !== 'running' || !ambientMasterGain) return;

  try {
    const chord = AMBIENT_CHORDS[ambientStep % AMBIENT_CHORDS.length];
    ambientStep++;
    const now = ctx.currentTime;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(680, now);
    filter.connect(ambientMasterGain);

    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);

      env.gain.setValueAtTime(0.0001, now + idx * 0.14);
      env.gain.linearRampToValueAtTime(0.32 / chord.length, now + idx * 0.14 + 0.9);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 3.6);

      osc.connect(env);
      env.connect(filter);
      osc.start(now + idx * 0.14);
      osc.stop(now + 3.7);
    });
  } catch {
    // Fail silently
  }
}

export function startBackgroundMusic(): void {
  if (typeof window === 'undefined') return;
  const settings = getSoundSettings();
  if (settings.mutedAll || !settings.musicEnabled || !lastEligibleRoute) return;
  if (!userInteracted) return;
  if (ambientRunning) {
    syncAmbientGain();
    return;
  }

  const ctx = getAudioContext(true);
  if (!ctx) return;

  try {
    if (!ambientMasterGain) {
      ambientMasterGain = ctx.createGain();
      ambientMasterGain.gain.setValueAtTime(computeTargetMusicGain(settings), ctx.currentTime);
      ambientMasterGain.connect(ctx.destination);
    } else {
      syncAmbientGain();
    }

    ambientRunning = true;
    playAmbientPhrase();
    ambientTimerId = window.setInterval(playAmbientPhrase, 3800);
  } catch {
    ambientRunning = false;
  }
}

export function stopBackgroundMusic(): void {
  ambientRunning = false;
  if (ambientTimerId !== null && typeof window !== 'undefined') {
    window.clearInterval(ambientTimerId);
    ambientTimerId = null;
  }
  if (ambientMasterGain && sharedAudioCtx) {
    try {
      ambientMasterGain.gain.setTargetAtTime(0.0001, sharedAudioCtx.currentTime, 0.12);
    } catch {
      // Ignore
    }
  }
}

/**
 * Synchronizes background music playback with the current route and auth state.
 * Automatically stops music on auth, settings, admin, and public routes.
 */
export function syncMusicForRoute(pathname: string, isStudentEligible: boolean): void {
  const eligible = isRouteMusicEligible(pathname, isStudentEligible);
  lastEligibleRoute = eligible;
  const settings = getSoundSettings();

  if (!eligible || settings.mutedAll || !settings.musicEnabled) {
    stopBackgroundMusic();
    return;
  }

  if (userInteracted) {
    startBackgroundMusic();
  }
}

/**
 * Gently mutes ambient music while Text-to-Speech is actively speaking a lesson.
 */
export function setMusicDuckingForSpeech(active: boolean): void {
  speechDuckingActive = active;
  syncAmbientGain();
}

export function isBackgroundMusicActive(): boolean {
  return ambientRunning && !speechDuckingActive;
}
