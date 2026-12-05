import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { sanitizeInternalRedirect } from '../utils/redirectUtils';

interface GoogleAuthButtonProps {
  mode: 'login' | 'register';
  redirectTarget?: string;
  onError: (message: string) => void;
  onLoadingChange?: (loading: boolean) => void;
}

export const GoogleAuthButton: React.FC<GoogleAuthButtonProps> = ({
  mode,
  redirectTarget = '',
  onError,
  onLoadingChange,
}) => {
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const popupRef = useRef<Window | null>(null);
  const pollRef = useRef<number | null>(null);

  useEffect(() => {
    onLoadingChange?.(loading);
  }, [loading, onLoadingChange]);

  const cleanup = () => {
    if (pollRef.current !== null) {
      window.clearInterval(pollRef.current);
      pollRef.current = null;
    }
    popupRef.current = null;
  };

  useEffect(() => {
    return () => {
      cleanup();
    };
  }, []);

  const handleGoogleAuth = async () => {
    onError('');
    setLoading(true);
    try {
      const statusRes = await fetch('/api/auth/google/status', {
        credentials: 'include',
      });
      if (statusRes.ok) {
        const statusData = await statusRes.json();
        if (!statusData.configured) {
          setLoading(false);
          onError(
            'Google sign-in is not configured on this server yet. Please sign in with email and password or configure GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.'
          );
          return;
        }
      }

      const res = await fetch(`/api/auth/google/url?mode=${mode}`, {
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        setLoading(false);
        onError(
          data.error ||
            'Google sign-in is currently unavailable. Please use email and password instead.'
        );
        return;
      }

      const width = 520;
      const height = 640;
      const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - width) / 2));
      const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - height) / 2));
      const popup = window.open(
        data.url,
        'coinedu_google_auth',
        `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`
      );

      if (!popup) {
        setLoading(false);
        onError('Popup was blocked by your browser. Please allow popups for CoinEdu to continue with Google.');
        return;
      }

      popupRef.current = popup;
      let handled = false;

      const handleMessage = async (event: MessageEvent) => {
        if (event.origin !== window.location.origin) return;
        const msg = event.data;
        if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') return;
        if (!msg.type.startsWith('COINEDU_GOOGLE_AUTH_')) return;

        handled = true;
        window.removeEventListener('message', handleMessage);
        cleanup();

        if (msg.type === 'COINEDU_GOOGLE_AUTH_CANCELLED') {
          setLoading(false);
          onError('Google sign-in was cancelled.');
          return;
        }

        if (msg.type === 'COINEDU_GOOGLE_AUTH_ERROR') {
          setLoading(false);
          onError(typeof msg.error === 'string' ? msg.error : 'Google sign-in failed.');
          return;
        }

        if (msg.type === 'COINEDU_GOOGLE_AUTH_TICKET' && typeof msg.ticket === 'string') {
          try {
            const exRes = await fetch('/api/auth/google/exchange', {
              method: 'POST',
              credentials: 'include',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ticket: msg.ticket }),
            });
            const exData = await exRes.json();
            if (!exRes.ok || !exData.token || !exData.user) {
              setLoading(false);
              onError(exData.error || 'Could not finish Google sign-in.');
              return;
            }

            setSession(exData.token, exData.user, {
              triggerWelcome: true,
              isFirstLogin: Boolean(exData.isFirstLogin),
            });
            setLoading(false);

            const safeRedirect = redirectTarget
              ? sanitizeInternalRedirect(redirectTarget, '')
              : '';
            if (safeRedirect) {
              navigate(safeRedirect);
            } else if (
              exData.user.roleName === 'ADMIN' ||
              exData.user.roleName === 'SUPER_ADMIN'
            ) {
              navigate('/admin');
            } else {
              navigate('/student');
            }
          } catch {
            setLoading(false);
            onError('Network error while completing Google sign-in.');
          }
        }
      };

      window.addEventListener('message', handleMessage);

      pollRef.current = window.setInterval(() => {
        if (popupRef.current && popupRef.current.closed) {
          window.removeEventListener('message', handleMessage);
          cleanup();
          if (!handled) {
            setLoading(false);
          }
        }
      }, 450);
    } catch {
      setLoading(false);
      onError('Could not connect to Google sign-in right now. Please try again.');
    }
  };

  return (
    <button
      type="button"
      onClick={handleGoogleAuth}
      disabled={loading}
      className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 hover:border-slate-400 disabled:opacity-60 transition-all active:scale-[0.99]"
    >
      <svg aria-hidden="true" className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
        <path
          fill="#4285F4"
          d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.86c2.26-2.08 3.58-5.15 3.58-8.64z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.86-3c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.28v3.1A12 12 0 0 0 12 24z"
        />
        <path
          fill="#FBBC05"
          d="M5.27 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.37-2.28v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l3.99-3.1z"
        />
        <path
          fill="#EA4335"
          d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l3.99 3.1c.95-2.85 3.6-4.95 6.73-4.95z"
        />
      </svg>
      <span>{loading ? 'Connecting to Google...' : 'Continue with Google'}</span>
    </button>
  );
};
