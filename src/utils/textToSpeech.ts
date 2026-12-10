import { setMusicDuckingForSpeech } from './soundEffects';

export type SpeechSpeed = 0.75 | 1 | 1.25 | 1.5;

export interface ReadableSegment {
  id: string;
  text: string;
  kind: 'heading' | 'paragraph' | 'list-item';
  blockIndex: number;
}

export interface TtsPreferences {
  rate: SpeechSpeed;
  voiceURI: string;
  enabled: boolean;
}

export interface SpeechControllerState {
  supported: boolean;
  status: 'idle' | 'playing' | 'paused';
  sessionId: string | null;
  activeSegmentIndex: number;
  totalSegments: number;
  rate: SpeechSpeed;
  voiceURI: string;
  voices: SpeechSynthesisVoice[];
  error: string | null;
}

const TTS_PREFS_KEY = 'coinedu_tts_prefs_v1';
export const TTS_SPEED_OPTIONS: SpeechSpeed[] = [0.75, 1, 1.25, 1.5];

export const DEFAULT_TTS_PREFS: TtsPreferences = {
  rate: 1,
  voiceURI: '',
  enabled: true,
};

export function normalizeSpeechSpeed(rate: unknown): SpeechSpeed {
  const num = Number(rate);
  if (num === 0.75 || num === 1 || num === 1.25 || num === 1.5) return num;
  return 1;
}

export function getTtsPreferences(): TtsPreferences {
  if (typeof window === 'undefined') return { ...DEFAULT_TTS_PREFS };
  try {
    const raw = window.localStorage.getItem(TTS_PREFS_KEY);
    if (!raw) return { ...DEFAULT_TTS_PREFS };
    const parsed = JSON.parse(raw) as Partial<TtsPreferences>;
    return {
      rate: normalizeSpeechSpeed(parsed.rate),
      voiceURI: typeof parsed.voiceURI === 'string' ? parsed.voiceURI : '',
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : true,
    };
  } catch {
    return { ...DEFAULT_TTS_PREFS };
  }
}

export function saveTtsPreferences(patch: Partial<TtsPreferences>): TtsPreferences {
  const next: TtsPreferences = {
    ...getTtsPreferences(),
    ...patch,
    rate: normalizeSpeechSpeed(patch.rate ?? getTtsPreferences().rate),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(TTS_PREFS_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent('coinedu:tts-pref-changed', { detail: next }));
    } catch {
      // Ignore storage errors
    }
  }
  return next;
}

// ============================================================================
// PURE TEXT EXTRACTION & CHUNKING (Unit-Tested, Safe for Long Lessons)
// ============================================================================

/**
 * Strips inline Markdown formatting (**bold**, *italic*, `code`, [label](url))
 * and normalizes whitespace so spoken output sounds natural and clear.
 */
export function cleanMarkdownInlineForSpeech(raw: string): string {
  return (raw || '')
    // Replace markdown links [text](url) with just text
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
    // Strip inline bold/italic/code markers
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    // Remove bare URLs so speech doesn't read "h t t p s colon slash slash"
    .replace(/https?:\/\/\S+/gi, '')
    // Remove decorative emojis / control characters while keeping currency & punctuation
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Splits a clean paragraph into natural sentence chunks capped at maxChars
 * so Chromium/mobile Web Speech engines do not cut off long utterances.
 */
export function splitIntoSpeechChunks(text: string, maxChars = 210): string[] {
  const normalized = cleanMarkdownInlineForSpeech(text);
  if (!normalized) return [];

  // Split on sentence boundaries (. ! ?) followed by whitespace
  const rawSentences = normalized
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];

  for (const sentence of rawSentences) {
    if (sentence.length <= maxChars) {
      chunks.push(sentence);
      continue;
    }

    // Split long sentences on clause boundaries (; : , —) or word boundaries
    const clauses = sentence
      .split(/(?<=[;:,—–])\s+/)
      .map((c) => c.trim())
      .filter(Boolean);

    const pushOversizedClause = (oversized: string) => {
      const words = oversized.split(/\s+/);
      let wordBuf = '';
      for (const w of words) {
        if ((wordBuf + ' ' + w).trim().length > maxChars && wordBuf) {
          chunks.push(wordBuf.trim());
          wordBuf = w;
        } else {
          wordBuf = (wordBuf + ' ' + w).trim();
        }
      }
      if (wordBuf) {
        chunks.push(wordBuf.trim());
      }
    };

    let buffer = '';
    for (const clause of clauses) {
      if (clause.length > maxChars) {
        if (buffer.trim()) {
          chunks.push(buffer.trim());
          buffer = '';
        }
        pushOversizedClause(clause);
      } else if (!buffer) {
        buffer = clause;
      } else if ((buffer + ' ' + clause).length <= maxChars) {
        buffer = `${buffer} ${clause}`;
      } else {
        chunks.push(buffer.trim());
        buffer = clause;
      }
    }
    if (buffer.trim()) {
      chunks.push(buffer.trim());
    }
  }

  return chunks;
}

function isTableSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  return trimmed.includes('|') && /^\|?[\s:-]+(\|[\s:-]+)+\|?$/.test(trimmed);
}

/**
 * Extracts ordered readable speech segments from Markdown lesson/article content.
 * Preserves headings, paragraphs, list items, and readable table rows in natural reading order.
 * Skips decorative horizontal rules and empty lines.
 */
export function extractReadableSegmentsFromMarkdown(
  markdown: string,
  title?: string,
  extraNotes?: string
): ReadableSegment[] {
  const segments: ReadableSegment[] = [];
  let blockIndex = 0;
  let segSeq = 0;

  const pushChunks = (text: string, kind: ReadableSegment['kind'], bIdx: number) => {
    const chunks = splitIntoSpeechChunks(text);
    for (const chunk of chunks) {
      segments.push({
        id: `seg-${segSeq++}`,
        text: chunk,
        kind,
        blockIndex: bIdx,
      });
    }
  };

  if (title && title.trim()) {
    pushChunks(title.trim(), 'heading', blockIndex++);
  }

  const lines = (markdown || '').replace(/\r\n/g, '\n').split('\n');
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed || /^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      i++;
      continue;
    }

    // Heading
    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      pushChunks(headingMatch[2], 'heading', blockIndex++);
      i++;
      continue;
    }

    // Markdown table: convert header + rows to clean readable sentences
    if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1])) {
      const parseCells = (ln: string) =>
        ln
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => cleanMarkdownInlineForSpeech(c));

      const headers = parseCells(lines[i]);
      i += 2;
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
        const row = parseCells(lines[i]);
        const spokenRow = headers
          .map((h, idx) => (row[idx] ? `${h}: ${row[idx]}` : ''))
          .filter(Boolean)
          .join(', ');
        if (spokenRow) {
          pushChunks(`${spokenRow}.`, 'list-item', blockIndex++);
        }
        i++;
      }
      continue;
    }

    // Unordered or ordered list item
    if (/^([-*•]|\d+\.)\s+/.test(trimmed)) {
      const cleanedItem = trimmed.replace(/^([-*•]|\d+\.)\s+/, '');
      pushChunks(cleanedItem, 'list-item', blockIndex++);
      i++;
      continue;
    }

    // Regular paragraph (combine contiguous lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,3})\s+/.test(lines[i].trim()) &&
      !/^([-*•]|\d+\.)\s+/.test(lines[i].trim()) &&
      !/^(-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim()) &&
      !(lines[i].includes('|') && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1]))
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    pushChunks(paraLines.join(' '), 'paragraph', blockIndex++);
  }

  if (extraNotes && extraNotes.trim()) {
    pushChunks(`Practical study note: ${extraNotes.trim()}`, 'paragraph', blockIndex++);
  }

  return segments;
}

export function extractReadableSegmentsFromPlainText(text: string): ReadableSegment[] {
  const chunks = splitIntoSpeechChunks(text);
  return chunks.map((chunk, idx) => ({
    id: `plain-${idx}`,
    text: chunk,
    kind: 'paragraph',
    blockIndex: 0,
  }));
}

// ============================================================================
// SINGLETON WEB SPEECH CONTROLLER (Browser-Only, Graceful Fallback)
// ============================================================================

type StateListener = (state: SpeechControllerState) => void;

class CoinEduSpeechController {
  private listeners = new Set<StateListener>();
  private segments: ReadableSegment[] = [];
  private activeSessionId: string | null = null;
  private activeSegmentIndex = -1;
  private status: 'idle' | 'playing' | 'paused' = 'idle';
  private rate: SpeechSpeed = getTtsPreferences().rate;
  private voiceURI: string = getTtsPreferences().voiceURI;
  private voices: SpeechSynthesisVoice[] = [];
  private error: string | null = null;
  private runToken = 0; // Guards against stale onend callbacks

  constructor() {
    if (this.isSupported()) {
      this.refreshVoices();
      try {
        window.speechSynthesis.addEventListener?.('voiceschanged', () => {
          this.refreshVoices();
          this.emit();
        });
      } catch {
        // Older browsers set onvoiceschanged
        window.speechSynthesis.onvoiceschanged = () => {
          this.refreshVoices();
          this.emit();
        };
      }
    }
  }

  public isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      typeof window.speechSynthesis !== 'undefined' &&
      typeof window.SpeechSynthesisUtterance !== 'undefined'
    );
  }

  private refreshVoices(): void {
    if (!this.isSupported()) return;
    try {
      const list = window.speechSynthesis.getVoices() || [];
      // Sort English voices first while keeping all device languages available
      this.voices = [...list].sort((a, b) => {
        const aEn = a.lang.toLowerCase().startsWith('en') ? 0 : 1;
        const bEn = b.lang.toLowerCase().startsWith('en') ? 0 : 1;
        if (aEn !== bEn) return aEn - bEn;
        return a.name.localeCompare(b.name);
      });
    } catch {
      this.voices = [];
    }
  }

  public getState(): SpeechControllerState {
    return {
      supported: this.isSupported(),
      status: this.status,
      sessionId: this.activeSessionId,
      activeSegmentIndex: this.activeSegmentIndex,
      totalSegments: this.segments.length,
      rate: this.rate,
      voiceURI: this.voiceURI,
      voices: this.voices,
      error: this.error,
    };
  }

  public subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const snapshot = this.getState();
    this.listeners.forEach((fn) => fn(snapshot));
  }

  private resolveVoice(): SpeechSynthesisVoice | null {
    if (this.voices.length === 0) {
      this.refreshVoices();
    }
    if (!this.voiceURI) {
      // Prefer an Indian English or natural English voice if available, else browser default
      const enIn = this.voices.find((v) => v.lang.toLowerCase() === 'en-in');
      if (enIn) return enIn;
      const enDefault = this.voices.find((v) => v.lang.toLowerCase().startsWith('en') && v.default);
      return enDefault || this.voices[0] || null;
    }
    return this.voices.find((v) => v.voiceURI === this.voiceURI) || null;
  }

  public play(sessionId: string, segments: ReadableSegment[], startIndex = 0): void {
    if (!this.isSupported()) {
      this.error = 'Read Aloud is not supported in this browser.';
      this.emit();
      return;
    }
    if (segments.length === 0) return;

    // Cancel any concurrent speech session immediately
    this.runToken++;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore cancel errors
    }

    this.activeSessionId = sessionId;
    this.segments = segments;
    this.activeSegmentIndex = Math.max(0, Math.min(startIndex, segments.length - 1));
    this.status = 'playing';
    this.error = null;
    setMusicDuckingForSpeech(true);
    this.emit();

    this.speakCurrentSegment(this.runToken);
  }

  private speakCurrentSegment(token: number): void {
    if (token !== this.runToken || !this.isSupported()) return;
    const segment = this.segments[this.activeSegmentIndex];
    if (!segment) {
      this.stop();
      return;
    }

    try {
      const utterance = new SpeechSynthesisUtterance(segment.text);
      utterance.rate = this.rate;
      const chosenVoice = this.resolveVoice();
      if (chosenVoice) {
        utterance.voice = chosenVoice;
        utterance.lang = chosenVoice.lang;
      } else {
        utterance.lang = 'en-IN';
      }

      utterance.onend = () => {
        if (token !== this.runToken) return;
        if (this.activeSegmentIndex + 1 < this.segments.length) {
          this.activeSegmentIndex += 1;
          this.emit();
          this.speakCurrentSegment(token);
        } else {
          this.status = 'idle';
          this.activeSegmentIndex = -1;
          setMusicDuckingForSpeech(false);
          this.emit();
        }
      };

      utterance.onerror = (ev) => {
        if (token !== this.runToken) return;
        const errCode = (ev as SpeechSynthesisErrorEvent)?.error;
        if (errCode === 'canceled' || errCode === 'interrupted') {
          return;
        }
        this.status = 'idle';
        this.activeSegmentIndex = -1;
        this.error = 'Unable to play voice audio on this device right now.';
        setMusicDuckingForSpeech(false);
        this.emit();
      };

      window.speechSynthesis.speak(utterance);
    } catch {
      this.status = 'idle';
      this.activeSegmentIndex = -1;
      this.error = 'Read Aloud could not start on this browser.';
      setMusicDuckingForSpeech(false);
      this.emit();
    }
  }

  public pause(): void {
    if (!this.isSupported() || this.status !== 'playing') return;
    try {
      window.speechSynthesis.pause();
      this.status = 'paused';
      setMusicDuckingForSpeech(false);
      this.emit();
    } catch {
      this.stop();
    }
  }

  public resume(): void {
    if (!this.isSupported() || this.status !== 'paused') return;
    try {
      this.status = 'playing';
      setMusicDuckingForSpeech(true);
      window.speechSynthesis.resume();
      this.emit();
    } catch {
      // Fallback: re-speak current segment if resume is unsupported (common on some Android WebViews)
      if (this.activeSessionId && this.segments.length > 0 && this.activeSegmentIndex >= 0) {
        this.play(this.activeSessionId, this.segments, this.activeSegmentIndex);
      }
    }
  }

  public stop(): void {
    this.runToken++;
    if (this.isSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    this.status = 'idle';
    this.activeSegmentIndex = -1;
    this.activeSessionId = null;
    this.error = null;
    setMusicDuckingForSpeech(false);
    this.emit();
  }

  public setRate(nextRate: SpeechSpeed): void {
    const normalized = normalizeSpeechSpeed(nextRate);
    this.rate = normalized;
    saveTtsPreferences({ rate: normalized });
    // If actively speaking, seamlessly restart current chunk at the new rate
    if (this.status === 'playing' && this.activeSessionId && this.activeSegmentIndex >= 0) {
      this.play(this.activeSessionId, this.segments, this.activeSegmentIndex);
    } else {
      this.emit();
    }
  }

  public setVoice(voiceURI: string): void {
    this.voiceURI = voiceURI;
    saveTtsPreferences({ voiceURI });
    if (this.status === 'playing' && this.activeSessionId && this.activeSegmentIndex >= 0) {
      this.play(this.activeSessionId, this.segments, this.activeSegmentIndex);
    } else {
      this.emit();
    }
  }
}

export const speechController = new CoinEduSpeechController();
