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
  variant?: 'light' | 'dark';
  className?: string;
  labelClassName?: string;
}

const labelVariants = {
  enter: (direction: number) => ({
    x: direction >= 0 ? 22 : -22,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction >= 0 ? -22 : 22,
    opacity: 0,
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
  variant = 'light',
  className = '',
  labelClassName,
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
    window.setTimeout(() => setPulseSide(null), 160);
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

  const isDark = variant === 'dark';

  const containerClasses = isDark
    ? 'border-[#2D293A] bg-[#1C1925]'
    : 'border-[#E2DFD8] bg-white';

  const buttonBase = isDark
    ? 'border-[#312D40] bg-[#14121A] text-[#D8D4E2] hover:border-[#8B5CF6] hover:text-[#C4B5FD]'
    : 'border-[#E6E3DC] bg-[#FAF9F6] text-[#15131B] hover:border-[#6D28D9] hover:text-[#6D28D9]';

  const buttonActive = isDark
    ? 'border-[#8B5CF6] text-[#C4B5FD]'
    : 'border-[#6D28D9] text-[#6D28D9] bg-[#F5F3FF]';

  const resolvedLabelClass = labelClassName || (isDark ? 'text-white' : 'text-[#15131B]');

  return (
    <div
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={`inline-flex w-full max-w-md items-center justify-between gap-3 rounded-xl border p-1.5 transition-colors ${containerClasses} ${className}`}
    >
      <motion.button
        type="button"
        onClick={() => step(-1)}
        aria-label={prevAriaLabel}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
        transition={{ duration: 0.12 }}
        className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] ${
          pulseSide === 'prev' ? buttonActive : buttonBase
        }`}
      >
        <ChevronLeft className="h-4 w-4" />
      </motion.button>

      <span
        className={`relative flex h-6 min-w-0 flex-1 items-center justify-center overflow-hidden text-center text-sm font-semibold tracking-tight ${resolvedLabelClass}`}
      >
        <AnimatePresence mode="popLayout" initial={false} custom={directionRef.current}>
          <motion.span
            key={activeItem.id}
            custom={directionRef.current}
            variants={prefersReducedMotion ? reducedMotionVariants : labelVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{
              duration: prefersReducedMotion ? 0.12 : 0.2,
              ease: [0.16, 1, 0.3, 1],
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
        whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
        transition={{ duration: 0.12 }}
        className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] ${
          pulseSide === 'next' ? buttonActive : buttonBase
        }`}
      >
        <ChevronRight className="h-4 w-4" />
      </motion.button>
    </div>
  );
}
