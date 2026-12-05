import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { GraduationCap, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const AUTO_DISMISS_MS = 2800;

export const WelcomeOverlay: React.FC = () => {
  const { welcomeBanner, dismissWelcome } = useAuth();

  useEffect(() => {
    if (!welcomeBanner) return;
    const timer = window.setTimeout(() => {
      dismissWelcome();
    }, AUTO_DISMISS_MS);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        dismissWelcome();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [welcomeBanner, dismissWelcome]);

  const isAdmin =
    welcomeBanner?.roleName === 'ADMIN' || welcomeBanner?.roleName === 'SUPER_ADMIN';

  return (
    <AnimatePresence>
      {welcomeBanner && (
        <motion.div
          key="coinedu-welcome-overlay"
          role="dialog"
          aria-modal="false"
          aria-live="polite"
          aria-label={welcomeBanner.isFirstLogin ? 'Welcome to CoinEdu' : 'Welcome back to CoinEdu'}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={dismissWelcome}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md overflow-hidden rounded-2xl border border-slate-700/80 bg-[#0A1124] p-7 text-white shadow-2xl"
          >
            <button
              type="button"
              onClick={dismissWelcome}
              aria-label="Dismiss welcome message"
              className="absolute top-4 right-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3.5">
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${
                  isAdmin
                    ? 'border-amber-400/40 bg-amber-400/15 text-amber-300'
                    : 'border-cyan-400/40 bg-cyan-400/15 text-cyan-300'
                }`}
              >
                {isAdmin ? (
                  <ShieldCheck className="h-6 w-6" />
                ) : (
                  <GraduationCap className="h-6 w-6" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
                  {isAdmin ? 'Administrator Portal' : 'CoinEdu Learning Portal'}
                </p>
                <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
                  {welcomeBanner.isFirstLogin
                    ? `Welcome to CoinEdu, ${welcomeBanner.name}!`
                    : `Welcome Back, ${welcomeBanner.name}!`}
                </h2>
              </div>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-300">
              {welcomeBanner.isFirstLogin
                ? isAdmin
                  ? 'Your administrator workspace is ready for course, assessment, and student management.'
                  : 'Your learning workspace is ready. Explore structured courses, calculators, quizzes, and community discussions.'
                : isAdmin
                  ? 'Signed in securely. Picking up where you left off in the administrator console.'
                  : 'Great to see you again. Continue building your financial literacy at your own pace.'}
            </p>

            <div className="mt-6 flex items-center justify-between gap-4">
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-slate-800">
                <motion.div
                  initial={{ scaleX: 1 }}
                  animate={{ scaleX: 0 }}
                  transition={{ duration: AUTO_DISMISS_MS / 1000, ease: 'linear' }}
                  style={{ transformOrigin: 'left' }}
                  className={`h-full w-full ${isAdmin ? 'bg-amber-400' : 'bg-cyan-400'}`}
                />
              </div>
              <button
                type="button"
                onClick={dismissWelcome}
                className="rounded-lg bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-700 transition-colors"
              >
                Continue
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
