import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useAuth } from '../context/AuthContext';

/**
 * Displays a brief, subtle frosted-blur veil that smoothly clears when an
 * already-logged-in user opens or reloads the CoinEdu website.
 * Non-blocking (pointer-events-none) and respects prefers-reduced-motion.
 */
export const SessionEntryBlur: React.FC = () => {
  const { restoredSessionOnOpen } = useAuth();
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!restoredSessionOnOpen || prefersReducedMotion) return;
    setVisible(true);
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, 620);
    return () => window.clearTimeout(timer);
  }, [restoredSessionOnOpen, prefersReducedMotion]);

  if (prefersReducedMotion) return null;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="coinedu-session-entry-blur"
          data-testid="session-entry-blur"
          aria-hidden="true"
          initial={{ opacity: 1, backdropFilter: 'blur(9px)' }}
          animate={{ opacity: 0, backdropFilter: 'blur(0px)' }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none fixed inset-0 z-40 bg-slate-950/15"
        />
      )}
    </AnimatePresence>
  );
};
