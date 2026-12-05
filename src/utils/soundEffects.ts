export type SoundEffectType =
  | 'welcome'
  | 'correct'
  | 'incorrect'
  | 'quizComplete'
  | 'chapterComplete'
  | 'achievement'
  | 'success'
  | 'flip';

const SOUND_PREF_KEY = 'coinedu_sound_enabled';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  try {
    if (!sharedAudioCtx) {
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

export function isSoundEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const stored = window.localStorage.getItem(SOUND_PREF_KEY);
    if (stored === null) return true;
    return stored === 'true';
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SOUND_PREF_KEY, String(enabled));
    window.dispatchEvent(
      new CustomEvent('coinedu:sound-pref-changed', { detail: { enabled } })
    );
  } catch {
    // Ignore storage restriction errors
  }
}

function scheduleTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  gainPeak: number,
  waveType: OscillatorType = 'sine'
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = waveType;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/**
 * Plays a short, pleasant, studio-grade synthesized UI sound effect.
 * Never throws, never delays navigation, and always respects user sound preference and browser autoplay rules.
 */
export function playSoundEffect(effect: SoundEffectType): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    switch (effect) {
      case 'welcome':
        // Warm ascending triad chime (C5 -> E5 -> G5)
        scheduleTone(ctx, 523.25, 0.0, 0.24, 0.09, 'sine');
        scheduleTone(ctx, 659.25, 0.09, 0.26, 0.085, 'sine');
        scheduleTone(ctx, 783.99, 0.18, 0.34, 0.095, 'triangle');
        break;
      case 'correct':
        // Crisp positive two-note confirmation (E5 -> A5)
        scheduleTone(ctx, 659.25, 0.0, 0.14, 0.085, 'sine');
        scheduleTone(ctx, 880.0, 0.08, 0.2, 0.09, 'sine');
        break;
      case 'incorrect':
        // Gentle muted descending nudge (never harsh)
        scheduleTone(ctx, 329.63, 0.0, 0.14, 0.075, 'triangle');
        scheduleTone(ctx, 277.18, 0.09, 0.18, 0.07, 'triangle');
        break;
      case 'quizComplete':
        // Refined 4-note celebratory arpeggio (C5 -> E5 -> G5 -> C6)
        scheduleTone(ctx, 523.25, 0.0, 0.18, 0.085, 'sine');
        scheduleTone(ctx, 659.25, 0.08, 0.18, 0.085, 'sine');
        scheduleTone(ctx, 783.99, 0.16, 0.2, 0.09, 'sine');
        scheduleTone(ctx, 1046.5, 0.25, 0.38, 0.1, 'triangle');
        break;
      case 'chapterComplete':
      case 'achievement':
        // Clean upward confirmation chord
        scheduleTone(ctx, 587.33, 0.0, 0.16, 0.08, 'sine');
        scheduleTone(ctx, 880.0, 0.09, 0.28, 0.09, 'triangle');
        break;
      case 'success':
        scheduleTone(ctx, 698.46, 0.0, 0.16, 0.07, 'sine');
        break;
      case 'flip':
        scheduleTone(ctx, 440.0, 0.0, 0.055, 0.035, 'sine');
        break;
    }
  } catch {
    // Respect browser audio restrictions silently
  }
}
