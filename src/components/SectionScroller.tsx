import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

export interface SectionScrollerItem<T extends string = string> {
  id: T;
  label: string;
}

interface SectionScrollerProps<T extends string = string> {
  items: SectionScrollerItem<T>[];
  activeId: T;
  onChange: (nextId: T) => void;
  prevAriaLabel?: string;
  nextAriaLabel?: string;
  className?: string;
  labelClassName?: string;
}

const labelVariants = {
  enter: (direction: number) => ({
    x: direction >= 0 ? 28 : -28,
    opacity: 0,
    filter: 'blur(3px)',
  }),
  center: {
    x: 0,
    opacity: 1,
    filter: 'blur(0px)',
  },
  exit: (direction: number) => ({
    x: direction >= 0 ? -28 : 28,
    opacity: 0,
    filter: 'blur(3px)',
  }),
};

const reducedMotionVariants = {
  enter: { opacity: 0 },
  center: { opacity: 1 },
  exit: { opacity: 0 },
};

export function SectionScroller<T extends string = string>({
  items,
  activeId,
  onChange,
  prevAriaLabel = 'Previous section',
  nextAriaLabel = 'Next section',
  className = '',
  labelClassName = 'text-white',
}: SectionScrollerProps<T>) {
  const prefersReducedMotion = useReducedMotion();
  const touchStartXRef = useRef<number | null>(null);
  const lastWheelAtRef = useRef<number>(0);
  const prevIndexRef = useRef<number>(-1);
  const directionRef = useRef<number>(1);
  const [pulseSide, setPulseSide] = useState<'prev' | 'next' | null>(null);

  if (items.length === 0) return null;

  const activeIndex = Math.max(
    0,
    items.findIndex((item) => item.id === activeId)
  );
  const activeItem = items[activeIndex] || items[0];

  if (prevIndexRef.current !== -1 && prevIndexRef.current !== activeIndex) {
    directionRef.current = activeIndex > prevIndexRef.current ? 1 : -1;
  }
  prevIndexRef.current = activeIndex;

  const step = (delta: number) => {
    const dir = delta >= 0 ? 1 : -1;
    directionRef.current = dir;
    setPulseSide(dir > 0 ? 'next' : 'prev');
    window.setTimeout(() => setPulseSide(null), 180);
    const nextIdx = (activeIndex + delta + items.length) % items.length;
    prevIndexRef.current = nextIdx;
    onChange(items[nextIdx].id);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const dominantDelta =
      Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0;
    if (Math.abs(dominantDelta) < 12) return;
    const now = Date.now();
    if (now - lastWheelAtRef.current < 260) return;
    lastWheelAtRef.current = now;
    step(dominantDelta > 0 ? 1 : -1);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const diff = touchStartXRef.current - endX;
    touchStartXRef.current = null;
    if (Math.abs(diff) > 36) {
      step(diff > 0 ? 1 : -1);
    }
  };

  return (
    <div
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={`inline-flex w-full max-w-md items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/90 p-2 shadow-sm transition-colors ${className}`}
    >
      <motion.button
        type="button"
        onClick={() => step(-1)}
        aria-label={prevAriaLabel}
        whileHover={prefersReducedMotion ? undefined : { scale: 1.05 }}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.9, x: -2 }}
        transition={{ duration: 0.14 }}
        className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border bg-slate-950/70 transition-colors ${
          pulseSide === 'prev'
            ? 'border-cyan-400/70 text-cyan-300'
            : 'border-slate-700 text-slate-200 hover:border-cyan-500/60 hover:text-cyan-400'
        }`}
      >
        <ChevronLeft className="h-5 w-5" />
      </motion.button>

      <span className={`relative flex h-6 min-w-0 flex-1 items-center justify-center overflow-hidden text-center text-sm sm:text-base font-bold ${labelClassName}`}>
        <AnimatePresence mode="popLayout" initial={false} custom={directionRef.current}>
          <motion.span
            key={activeItem.id}
            custom={directionRef.current}
            variants={prefersReducedMotion ? reducedMotionVariants : labelVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{
              duration: prefersReducedMotion ? 0.14 : 0.24,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="block w-full truncate px-1"
          >
            {activeItem.label}
          </motion.span>
        </AnimatePresence>
      </span>

      <motion.button
        type="button"
        onClick={() => step(1)}
        aria-label={nextAriaLabel}
        whileHover={prefersReducedMotion ? undefined : { scale: 1.05 }}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.9, x: 2 }}
        transition={{ duration: 0.14 }}
        className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border bg-slate-950/70 transition-colors ${
          pulseSide === 'next'
            ? 'border-cyan-400/70 text-cyan-300'
            : 'border-slate-700 text-slate-200 hover:border-cyan-500/60 hover:text-cyan-400'
        }`}
      >
        <ChevronRight className="h-5 w-5" />
      </motion.button>
    </div>
  );
}
