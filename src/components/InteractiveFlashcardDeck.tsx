import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  RotateCw,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { playSoundEffect } from '../utils/soundEffects';
import type { Flashcard, FlashcardMasteryStatus } from '../types/models';

interface InteractiveFlashcardDeckProps {
  courseTitle: string;
  flashcards: Flashcard[];
  initialMastery: Record<string, FlashcardMasteryStatus>;
  authFetch: (url: string, options?: RequestInit) => Promise<Response>;
}

export const InteractiveFlashcardDeck: React.FC<InteractiveFlashcardDeckProps> = ({
  courseTitle,
  flashcards,
  initialMastery,
  authFetch,
}) => {
  const [cardIndex, setCardIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [flipped, setFlipped] = useState(false);
  const [mastery, setMastery] = useState<Record<string, FlashcardMasteryStatus>>(initialMastery);
  const [savingMastery, setSavingMastery] = useState(false);
  const [feedbackPulse, setFeedbackPulse] = useState<FlashcardMasteryStatus | null>(null);

  useEffect(() => {
    setMastery(initialMastery);
  }, [initialMastery]);

  const currentCard = flashcards[cardIndex];
  const knownCount = flashcards.filter((c) => mastery[c.id] === 'KNOWN').length;
  const practiceCount = flashcards.filter((c) => mastery[c.id] === 'NEED_PRACTICE').length;
  const progressPct =
    flashcards.length > 0 ? Math.round(((cardIndex + 1) / flashcards.length) * 100) : 0;

  const handleFlip = () => {
    setFlipped((prev) => !prev);
    playSoundEffect('flip');
  };

  const handleMove = (delta: number) => {
    const nextIdx = Math.max(0, Math.min(flashcards.length - 1, cardIndex + delta));
    if (nextIdx === cardIndex) return;
    setDirection(delta >= 0 ? 1 : -1);
    setFlipped(false);
    setFeedbackPulse(null);
    setCardIndex(nextIdx);
  };

  const handleSetMastery = async (status: FlashcardMasteryStatus) => {
    if (!currentCard || savingMastery) return;
    setSavingMastery(true);
    setMastery((prev) => ({ ...prev, [currentCard.id]: status }));
    setFeedbackPulse(status);
    playSoundEffect(status === 'KNOWN' ? 'correct' : 'flip');

    try {
      const res = await authFetch(`/api/student/flashcards/${currentCard.id}/mastery`, {
        method: 'POST',
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.flashcardMastery) {
          setMastery(data.flashcardMastery as Record<string, FlashcardMasteryStatus>);
        }
      }
    } catch {
      // Optimistic state stays visible; will reconcile on reload
    } finally {
      setSavingMastery(false);
    }
  };

  const currentStatus = currentCard ? mastery[currentCard.id] : undefined;

  return (
    <div className="space-y-6">
      {/* Header + Mastery Summary */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#E6E3DC] pb-4">
        <div>
          <p className="text-xs font-medium text-[#6D28D9]">
            Active recall deck
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#15131B]">
            {courseTitle} flashcards
          </h2>
        </div>

        {flashcards.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums">
            <span className="text-[#6E6A7C]">
              Card {cardIndex + 1} / {flashcards.length}
            </span>
            <span className="text-[#DDD9D0]">·</span>
            <span className="font-medium text-emerald-700">{knownCount} known</span>
            <span className="text-[#DDD9D0]">·</span>
            <span className="font-medium text-amber-700">{practiceCount} need practice</span>
          </div>
        )}
      </div>

      {!currentCard ? (
        <p className="text-sm text-[#6E6A7C]">
          No flashcards have been added to this course yet.
        </p>
      ) : (
        <div className="space-y-5">
          {/* Animated Deck Progress Bar */}
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F3F1EC]">
            <motion.div
              className="h-full bg-[#6D28D9]"
              initial={false}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>

          {/* 3D Flip Card Stage */}
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={currentCard.id}
              custom={direction}
              initial={{ opacity: 0, x: direction * 28 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -28 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="perspective-1200"
            >
              <button
                type="button"
                onClick={handleFlip}
                aria-label={
                  flipped
                    ? 'Flashcard answer shown. Click to flip back to question.'
                    : 'Flashcard question shown. Click to flip and reveal answer.'
                }
                aria-pressed={flipped}
                className="relative block w-full min-h-[18.5rem] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] rounded-2xl"
              >
                <motion.div
                  animate={{ rotateY: flipped ? 180 : 0 }}
                  transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
                  className="preserve-3d relative min-h-[18.5rem] w-full"
                >
                  {/* FRONT FACE — QUESTION */}
                  <div className="backface-hidden absolute inset-0 flex flex-col justify-between rounded-2xl border border-[#262330] bg-[#14121A] p-7 sm:p-9 text-white shadow-sm hover:border-[#6D28D9]/70 transition-colors">
                    <div className="flex items-center justify-between text-xs text-[#C4B5FD]">
                      <span className="font-medium">{currentCard.topicTag}</span>
                      <span className="font-mono text-[#A39FB0]">Question</span>
                    </div>

                    <div className="my-5">
                      <p className="font-display text-lg sm:text-2xl font-medium leading-relaxed text-white">
                        {currentCard.frontQuestion}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-[#262330] pt-3.5 text-xs text-[#A39FB0]">
                      <span>Tap card to reveal answer</span>
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#C4B5FD]">
                        <RotateCw className="h-3.5 w-3.5" />
                        <span>Flip card</span>
                      </span>
                    </div>
                  </div>

                  {/* BACK FACE — ANSWER */}
                  <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between rounded-2xl border border-[#6D28D9]/40 bg-[#FAF9F6] p-7 sm:p-9 text-[#15131B] shadow-sm">
                    <div className="flex items-center justify-between text-xs text-[#6D28D9]">
                      <span className="font-medium">{currentCard.topicTag}</span>
                      <span className="font-mono font-medium">Answer</span>
                    </div>

                    <div className="my-5">
                      <p className="text-base sm:text-lg font-medium leading-relaxed text-[#15131B]">
                        {currentCard.backAnswer}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-[#E6E3DC] pt-3.5 text-xs text-[#6E6A7C]">
                      <span>Rate your recall below</span>
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#6D28D9]">
                        <RotateCw className="h-3.5 w-3.5" />
                        <span>Show question</span>
                      </span>
                    </div>
                  </div>
                </motion.div>
              </button>
            </motion.div>
          </AnimatePresence>

          {/* Mastery Controls: Mark as Known / Need Practice */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] px-4 py-3">
            <div className="text-xs text-[#474454]">
              {currentStatus === 'KNOWN' ? (
                <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  Marked as known
                </span>
              ) : currentStatus === 'NEED_PRACTICE' ? (
                <span className="inline-flex items-center gap-1.5 font-medium text-amber-700">
                  <RefreshCw className="h-4 w-4" />
                  Marked for practice
                </span>
              ) : (
                <span>Track your recall confidence for this card:</span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                disabled={savingMastery}
                onClick={() => void handleSetMastery('NEED_PRACTICE')}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                  currentStatus === 'NEED_PRACTICE'
                    ? 'border-amber-500 bg-amber-100 text-amber-900'
                    : 'border-[#DDD9D0] bg-white text-[#474454] hover:border-amber-400 hover:bg-amber-50'
                }`}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Need practice</span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                disabled={savingMastery}
                onClick={() => void handleSetMastery('KNOWN')}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                  currentStatus === 'KNOWN'
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-emerald-300 bg-white text-emerald-800 hover:bg-emerald-50'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Mark as known</span>
              </motion.button>
            </div>
          </div>

          {feedbackPulse && (
            <motion.p
              key={`${currentCard.id}-${feedbackPulse}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center text-xs text-[#6E6A7C]"
            >
              {feedbackPulse === 'KNOWN'
                ? 'Saved to your study progress.'
                : 'Saved for extra practice so you can revisit it later.'}
            </motion.p>
          )}

          {/* Previous / Flip / Next Controls */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              disabled={cardIndex === 0}
              onClick={() => handleMove(-1)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#DDD9D0] bg-white px-4 py-2 text-xs font-medium text-[#474454] hover:bg-[#FAF9F6] hover:text-[#15131B] disabled:opacity-40 transition-all active:scale-95"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Previous</span>
            </button>

            <button
              type="button"
              onClick={handleFlip}
              className="rounded-lg border border-[#DDD9D0] bg-white px-4 py-2 text-xs font-medium text-[#15131B] hover:bg-[#FAF9F6] transition-all active:scale-95"
            >
              {flipped ? 'Flip to question' : 'Flip to answer'}
            </button>

            <button
              type="button"
              disabled={cardIndex >= flashcards.length - 1}
              onClick={() => handleMove(1)}
              className="inline-flex items-center gap-1 rounded-lg bg-[#15131B] px-4 py-2 text-xs font-medium text-white hover:bg-[#2A2635] disabled:opacity-40 transition-all active:scale-95"
            >
              <span>Next card</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
