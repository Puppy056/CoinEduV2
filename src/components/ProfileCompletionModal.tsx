import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, AlertCircle, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { validateUsername } from '../utils/usernameValidation';
import { playSoundEffect } from '../utils/soundEffects';

export const ProfileCompletionModal: React.FC = () => {
  const { user, authFetch, updateUser, triggerWelcomeIfPending } = useAuth();

  const needsCompletion = Boolean(
    user &&
      user.roleName === 'STUDENT' &&
      (!user.profileCompleted || !user.fullName?.trim() || !user.username)
  );

  // Never prefill from Google; keep empty if missing, or preserve existing student name if only username is missing
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [username, setUsername] = useState(user?.username || '');
  const [acceptedLegal, setAcceptedLegal] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState<{
    checking: boolean;
    available: boolean | null;
    error: string | null;
  }>({ checking: false, available: null, error: null });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (needsCompletion && user) {
      setFullName(user.fullName || '');
      setUsername(user.username || '');
      setAcceptedLegal(false);
      setFormError('');
    }
  }, [needsCompletion, user?.id]);

  useEffect(() => {
    if (!needsCompletion) return;
    const trimmed = username.trim();
    if (!trimmed) {
      setUsernameStatus({ checking: false, available: null, error: null });
      return;
    }
    const localCheck = validateUsername(trimmed);
    if (!localCheck.valid) {
      setUsernameStatus({ checking: false, available: false, error: localCheck.error || 'Invalid username.' });
      return;
    }

    let cancelled = false;
    setUsernameStatus({ checking: true, available: null, error: null });
    const timer = window.setTimeout(async () => {
      try {
        const res = await authFetch(
          `/api/auth/username-available?username=${encodeURIComponent(localCheck.normalized)}`
        );
        const data = await res.json();
        if (!cancelled) {
          setUsernameStatus({
            checking: false,
            available: Boolean(data.available),
            error: data.available ? null : data.error || 'Username is already taken.',
          });
        }
      } catch {
        if (!cancelled) {
          setUsernameStatus({ checking: false, available: null, error: null });
        }
      }
    }, 280);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [username, needsCompletion, authFetch]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (fullName.trim().length < 2) {
      setFormError('Please enter your full name (at least 2 characters).');
      return;
    }

    const check = validateUsername(username);
    if (!check.valid) {
      setFormError(check.error || 'Please choose a valid username.');
      return;
    }

    if (!acceptedLegal) {
      setFormError('Please agree to CoinEdu’s Terms of Service and Privacy Policy to continue.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authFetch('/api/auth/complete-profile', {
        method: 'POST',
        body: JSON.stringify({
          fullName: fullName.trim(),
          username: check.normalized,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || 'Could not save your CoinEdu profile.');
      } else {
        updateUser(data.user);
        playSoundEffect('success');
        triggerWelcomeIfPending(data.user);
      }
    } catch {
      setFormError('Network error while saving your profile. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {needsCompletion && user && (
        <motion.div
          key="coinedu-profile-completion"
          role="dialog"
          aria-modal="true"
          aria-label="Complete your CoinEdu student profile"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 px-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-2xl"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700 border border-cyan-200">
                <UserCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Complete Your CoinEdu Profile
                </h2>
                <p className="text-xs text-slate-600">
                  Choose the name and public community @username for your student account.
                </p>
              </div>
            </div>

            {formError && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="complete-fullname" className="block text-xs font-semibold text-slate-700">
                  Full Name
                </label>
                <input
                  id="complete-fullname"
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="complete-username" className="block text-xs font-semibold text-slate-700">
                  CoinEdu Username
                </label>
                <div className="relative mt-1.5">
                  <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-semibold text-slate-400">
                    @
                  </span>
                  <input
                    id="complete-username"
                    type="text"
                    required
                    minLength={3}
                    maxLength={24}
                    value={username}
                    onChange={(e) => setUsername(e.target.value.replace(/^@+/, ''))}
                    placeholder="your_username"
                    className="w-full rounded-xl border border-slate-300 py-2.5 pl-8 pr-3.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  3–24 characters: lowercase letters, numbers, and underscores. Shown publicly in Community discussions instead of your email.
                </p>
                {usernameStatus.checking && (
                  <p className="mt-1 text-xs text-slate-500">Checking availability...</p>
                )}
                {!usernameStatus.checking && usernameStatus.available === true && (
                  <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    @{validateUsername(username).normalized} is available
                  </p>
                )}
                {!usernameStatus.checking && usernameStatus.error && (
                  <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-red-600">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {usernameStatus.error}
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
                <label htmlFor="complete-legal-consent" className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    id="complete-legal-consent"
                    type="checkbox"
                    required
                    checked={acceptedLegal}
                    onChange={(e) => setAcceptedLegal(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
                  />
                  <span className="text-xs leading-relaxed text-slate-600">
                    I agree to CoinEdu’s{' '}
                    <Link
                      to="/terms-of-service"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-cyan-700 hover:underline"
                    >
                      Terms of Service
                    </Link>{' '}
                    and{' '}
                    <Link
                      to="/privacy-policy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-cyan-700 hover:underline"
                    >
                      Privacy Policy
                    </Link>
                    , and acknowledge that CoinEdu is an educational platform only.
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting || usernameStatus.available === false}
                className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 transition-all active:scale-[0.99]"
              >
                {submitting ? 'Saving Profile...' : 'Save & Continue to CoinEdu'}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
