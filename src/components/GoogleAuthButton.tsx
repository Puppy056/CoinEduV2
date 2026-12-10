import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { sanitizeInternalRedirect } from '../utils/redirectUtils';

interface GoogleAuthButtonProps {
  mode: 'login' | 'register';
  redirectTarget?: string;
  onError: (message: string) => void;
  onLoadingChange?: (loading: boolean) => void;
}

const STORAGE_RESULT_KEY = 'coinedu_google_auth_result';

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
  const bcRef = useRef<BroadcastChannel | null>(null);
  const prefetchedAuthRef = useRef<{
    url: string | null;
    configured: boolean | null;
    error: string | null;
    redirectUri: string | null;
    fetchedAt: number;
  }>({
    url: null,
    configured: null,
    error: null,
    redirectUri: null,
    fetchedAt: 0,
  });

  useEffect(() => {
    onLoadingChange?.(loading);
  }, [loading, onLoadingChange]);

  const navigateAfterLogin = useCallback(
    (roleName?: string) => {
      const safeRedirect = redirectTarget ? sanitizeInternalRedirect(redirectTarget, '') : '';
      if (safeRedirect) {
        navigate(safeRedirect, { replace: true });
      } else if (roleName === 'ADMIN' || roleName === 'SUPER_ADMIN') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/student', { replace: true });
      }
    },
    [navigate, redirectTarget]
  );

  const exchangeGoogleTicket = useCallback(
    async (ticket: string): Promise<boolean> => {
      try {
        const exRes = await fetch('/api/auth/google/exchange', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ticket }),
        });
        const exData = await exRes.json();
        if (!exRes.ok || !exData.token || !exData.user) {
          setLoading(false);
          onError(exData.error || 'Could not finish Google sign-in.');
          return false;
        }

        setSession(exData.token, exData.user, {
          triggerWelcome: true,
          isFirstLogin: Boolean(exData.isFirstLogin),
        });
        setLoading(false);
        navigateAfterLogin(exData.user.roleName);
        return true;
      } catch {
        setLoading(false);
        onError('Network error while completing Google sign-in.');
        return false;
      }
    },
    [navigateAfterLogin, onError, setSession]
  );

  const fetchGoogleAuthUrl = useCallback(async () => {
    try {
      const originParam = encodeURIComponent(window.location.origin);
      const res = await fetch(`/api/auth/google/url?mode=${mode}&origin=${originParam}`, {
        credentials: 'include',
      });
      const data = await res.json();
      if (res.ok && data.url) {
        prefetchedAuthRef.current = {
          url: data.url,
          configured: true,
          error: null,
          redirectUri: data.redirectUri || null,
          fetchedAt: Date.now(),
        };
      } else {
        prefetchedAuthRef.current = {
          url: null,
          configured: Boolean(data.configured),
          error: data.error || null,
          redirectUri: data.redirectUri || null,
          fetchedAt: Date.now(),
        };
      }
    } catch {
      // Silent prefetch error; will retry on click
    }
  }, [mode]);

  // Pre-fetch OAuth URL on mount so clicking "Continue with Google" opens window.open synchronously
  useEffect(() => {
    fetchGoogleAuthUrl();
  }, [fetchGoogleAuthUrl]);

  // Layer 4 recovery: Check if current page load returned from a same-tab redirect (?google_ticket=... or ?google_error=...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlTicket = params.get('google_ticket');
    const urlError = params.get('google_error');

    if (!urlTicket && !urlError) return;

    params.delete('google_ticket');
    params.delete('google_error');
    const cleanQuery = params.toString();
    const cleanUrl = `${window.location.pathname}${cleanQuery ? `?${cleanQuery}` : ''}${window.location.hash}`;
    window.history.replaceState({}, '', cleanUrl);

    if (urlError) {
      onError(urlError);
      return;
    }
    if (urlTicket) {
      setLoading(true);
      exchangeGoogleTicket(urlTicket);
    }
  }, [exchangeGoogleTicket, onError]);

  const cleanup = useCallback(() => {
    if (pollRef.current !== null) {
      window.clearInterval(pollRef.current);
      pollRef.current = null;
    }
    if (bcRef.current) {
      try {
        bcRef.current.close();
      } catch {
        // Ignore close error
      }
      bcRef.current = null;
    }
    popupRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);

  const handleGoogleAuth = async () => {
    onError('');

    try {
      localStorage.removeItem(STORAGE_RESULT_KEY);
    } catch {
      // Ignore storage access errors
    }

    // Use pre-fetched URL if fresh (< 4 minutes old) so window.open runs synchronously on user click
    const cached = prefetchedAuthRef.current;
    const isFresh = cached.url && Date.now() - cached.fetchedAt < 4 * 60 * 1000;

    let authUrl = isFresh ? cached.url : null;
    if (isFresh) {
      // Refresh prefetched state token in background for any subsequent click
      fetchGoogleAuthUrl();
    }

    if (!authUrl) {
      setLoading(true);
      await fetchGoogleAuthUrl();
      const updated = prefetchedAuthRef.current;
      if (!updated.url) {
        setLoading(false);
        onError(
          updated.error ||
            'Google sign-in is not configured on this server yet. Please sign in with email and password or configure GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.'
        );
        return;
      }
      authUrl = updated.url;
    }

    setLoading(true);

    const width = 520;
    const height = 640;
    const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - width) / 2));
    const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - height) / 2));
    const popup = window.open(
      authUrl,
      'coinedu_google_auth',
      `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`
    );

    if (!popup) {
      // If running as a top-level page (e.g., https://coinedu.in on mobile) and popups are blocked,
      // fall back cleanly to same-tab OAuth redirect.
      if (window.self === window.top) {
        window.location.assign(authUrl);
        return;
      }
      setLoading(false);
      onError(
        'Popup was blocked by your browser. Please allow popups for CoinEdu to continue with Google.'
      );
      return;
    }

    popupRef.current = popup;
    const startedAt = Date.now();
    let handled = false;

    const processAuthPayload = async (msg: any) => {
      if (handled) return;
      if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') return;
      if (!msg.type.startsWith('COINEDU_GOOGLE_AUTH_')) return;

      handled = true;
      window.removeEventListener('message', handleWindowMessage);
      window.removeEventListener('storage', handleStorageEvent);
      cleanup();

      try {
        localStorage.removeItem(STORAGE_RESULT_KEY);
      } catch {
        // Ignore
      }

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
        await exchangeGoogleTicket(msg.ticket);
      }
    };

    const handleWindowMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      processAuthPayload(event.data);
    };

    const handleStorageEvent = (event: StorageEvent) => {
      if (event.key !== STORAGE_RESULT_KEY || !event.newValue) return;
      try {
        const parsed = JSON.parse(event.newValue);
        if (parsed && parsed.payload && (!parsed.ts || parsed.ts >= startedAt - 2000)) {
          processAuthPayload(parsed.payload);
        }
      } catch {
        // Ignore malformed storage entry
      }
    };

    window.addEventListener('message', handleWindowMessage);
    window.addEventListener('storage', handleStorageEvent);

    if (typeof BroadcastChannel !== 'undefined') {
      try {
        const bc = new BroadcastChannel('coinedu_google_auth');
        bc.onmessage = (ev) => {
          processAuthPayload(ev.data);
        };
        bcRef.current = bc;
      } catch {
        // BroadcastChannel unsupported
      }
    }

    const checkLocalStorageFallback = (): boolean => {
      try {
        const raw = localStorage.getItem(STORAGE_RESULT_KEY);
        if (!raw) return false;
        const parsed = JSON.parse(raw);
        if (parsed && parsed.payload && (!parsed.ts || parsed.ts >= startedAt - 2000)) {
          processAuthPayload(parsed.payload);
          return true;
        }
      } catch {
        // Ignore
      }
      return false;
    };

    pollRef.current = window.setInterval(async () => {
      if (handled) return;
      if (checkLocalStorageFallback()) return;

      if (popupRef.current && popupRef.current.closed) {
        window.removeEventListener('message', handleWindowMessage);
        window.removeEventListener('storage', handleStorageEvent);
        cleanup();

        if (handled || checkLocalStorageFallback()) return;

        // Layer 3: If Google COOP severed window.opener and storage is partitioned,
        // check if /api/auth/google/callback already set the HttpOnly session cookie!
        try {
          const sessionRes = await fetch('/api/auth/session', {
            credentials: 'include',
          });
          if (sessionRes.ok) {
            const sessionData = await sessionRes.json();
            if (sessionData.authenticated && sessionData.token && sessionData.user) {
              handled = true;
              setSession(sessionData.token, sessionData.user, {
                triggerWelcome: true,
                isFirstLogin: false,
              });
              setLoading(false);
              navigateAfterLogin(sessionData.user.roleName);
              return;
            }
          }
        } catch {
          // Ignore cookie check failure
        }

        if (!handled) {
          setLoading(false);
        }
      }
    }, 400);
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
