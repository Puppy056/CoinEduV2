import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import type {
  SafeUser,
  CourseCategory,
  Course,
  EducationalResource,
  GlossaryTerm,
  LearningEvent,
  PlatformBrandingConfig,
  RoleName,
} from '../types/models';
import {
  isSoundEnabled,
  setSoundEnabled,
  playSoundEffect,
  stopBackgroundMusic,
} from '../utils/soundEffects';
import { speechController } from '../utils/textToSpeech';

export interface PublicCourseSummary extends Course {
  categoryName: string;
  chapterCount: number;
  contentCount: number;
  quizCount: number;
  flashcardCount: number;
  totalMinutes: number;
}

export interface PublicOverviewData {
  branding: PlatformBrandingConfig;
  categories: CourseCategory[];
  courses: PublicCourseSummary[];
  resources: EducationalResource[];
  glossary: GlossaryTerm[];
  events: LearningEvent[];
  adminBootstrapped: boolean;
}

export interface WelcomeBannerState {
  name: string;
  roleName: RoleName;
  isFirstLogin: boolean;
}

export interface SetSessionOptions {
  triggerWelcome?: boolean;
  isFirstLogin?: boolean;
}

interface AuthContextValue {
  user: SafeUser | null;
  token: string | null;
  sessionLoading: boolean;
  restoredSessionOnOpen: boolean;
  loadingOverview: boolean;
  overview: PublicOverviewData | null;
  googleAuthConfigured: boolean;
  soundEnabled: boolean;
  welcomeBanner: WelcomeBannerState | null;
  toggleSound: () => void;
  dismissWelcome: () => void;
  triggerWelcomeIfPending: (updatedUser: SafeUser) => void;
  refreshOverview: () => Promise<void>;
  setSession: (token: string, user: SafeUser, options?: SetSessionOptions) => void;
  updateUser: (updatedUser: SafeUser) => void;
  logout: () => Promise<void>;
  authFetch: (url: string, options?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const INITIAL_OVERVIEW_FALLBACK: PublicOverviewData = {
  branding: {
    brandName: 'CoinEdu',
    domain: 'coinedu.in',
    positioning: 'Financial Education and Learning Platform',
    primarySupportEmail: 'support@coinedu.in',
    liveClassesConfigured: false,
    cryptoPhaseEnabled: false,
  },
  categories: [
    {
      id: 'cat_personal_finance',
      slug: 'personal-finance',
      name: 'Personal Finance',
      description: 'Foundational principles of managing household income, budgeting, banking, credit scores, and debt management.',
      displayOrder: 1,
      topics: ['Introduction to money management', 'Budgeting', 'Saving money', 'Emergency funds', 'Banking basics', 'Interest rates', 'Loans and borrowing', 'Credit scores', 'Debt management'],
      createdAt: '',
    },
    {
      id: 'cat_investing_fundamentals',
      slug: 'investing-fundamentals',
      name: 'Investing Fundamentals',
      description: 'Core asset classes, equities, bonds, mutual funds, SIPs, ETFs, compounding math, risk-return trade-offs, and portfolio diversification.',
      displayOrder: 2,
      topics: ['Introduction to investing', 'Stocks and shares', 'Bonds', 'Mutual funds', 'SIPs', 'ETFs', 'Risk and returns', 'Compounding', 'Diversification', 'Investment planning'],
      createdAt: '',
    },
    {
      id: 'cat_business_economics',
      slug: 'business-and-economics',
      name: 'Business and Economics',
      description: 'Accounting fundamentals, reading financial statements, profit & loss, balance sheets, cash flow analysis, microeconomics, and macroeconomics.',
      displayOrder: 3,
      topics: ['Business fundamentals', 'Accounting basics', 'Financial statements', 'Profit and loss', 'Balance sheets', 'Cash flow', 'Microeconomics', 'Macroeconomics', 'Business finance'],
      createdAt: '',
    },
    {
      id: 'cat_financial_markets',
      slug: 'financial-markets',
      name: 'Financial Markets',
      description: 'Structure of primary and secondary capital markets, institutional participants, benchmark indices, market risks, and execution mechanics.',
      displayOrder: 4,
      topics: ['Introduction to financial markets', 'Primary and secondary markets', 'Market participants', 'Market indices', 'Market risks', 'Trading fundamentals'],
      createdAt: '',
    },
    {
      id: 'cat_financial_literacy',
      slug: 'financial-literacy',
      name: 'Financial Literacy',
      description: 'Long-term financial planning, direct and indirect taxation fundamentals, inflation purchasing power, and financial fraud prevention.',
      displayOrder: 5,
      topics: ['Financial planning', 'Taxes and taxation fundamentals', 'Inflation', 'Financial scams and fraud awareness', 'Responsible financial decisions'],
      createdAt: '',
    },
  ],
  courses: [
    {
      id: 'course_personal_finance',
      categoryId: 'cat_personal_finance',
      slug: 'personal-finance',
      title: 'Personal Finance',
      summary: 'Structured learning path covering money management, budgeting frameworks, emergency reserves, banking mechanics, credit health, and debt repayment.',
      description: 'Complete Personal Finance curriculum.',
      level: 'Foundational',
      thumbnailUrl: '',
      isPublished: true,
      isArchived: false,
      isFree: true,
      priceInr: 0,
      createdAt: '',
      updatedAt: '',
      categoryName: 'Personal Finance',
      chapterCount: 2,
      contentCount: 4,
      quizCount: 1,
      flashcardCount: 2,
      totalMinutes: 45,
    },
    {
      id: 'course_investing_fundamentals',
      categoryId: 'cat_investing_fundamentals',
      slug: 'investing-fundamentals',
      title: 'Investing Fundamentals',
      summary: 'Understand asset classes, stocks, bonds, mutual funds, SIPs, ETFs, compounding mathematics, risk-adjusted returns, and diversification.',
      description: 'Complete Investing Fundamentals curriculum.',
      level: 'Foundational',
      thumbnailUrl: '',
      isPublished: true,
      isArchived: false,
      isFree: true,
      priceInr: 0,
      createdAt: '',
      updatedAt: '',
      categoryName: 'Investing Fundamentals',
      chapterCount: 2,
      contentCount: 2,
      quizCount: 1,
      flashcardCount: 2,
      totalMinutes: 29,
    },
    {
      id: 'course_business_economics',
      categoryId: 'cat_business_economics',
      slug: 'business-and-economics',
      title: 'Business and Economics',
      summary: 'Master accounting basics, the three core financial statements (P&L, Balance Sheet, Cash Flow), and micro/macroeconomic principles.',
      description: 'Complete Business and Economics curriculum.',
      level: 'Intermediate',
      thumbnailUrl: '',
      isPublished: true,
      isArchived: false,
      isFree: true,
      priceInr: 0,
      createdAt: '',
      updatedAt: '',
      categoryName: 'Business and Economics',
      chapterCount: 2,
      contentCount: 2,
      quizCount: 1,
      flashcardCount: 1,
      totalMinutes: 30,
    },
    {
      id: 'course_financial_markets',
      categoryId: 'cat_financial_markets',
      slug: 'financial-markets',
      title: 'Financial Markets',
      summary: 'Explore primary and secondary markets, market participants, benchmark indices, liquidity and volatility risks, and market mechanics.',
      description: 'Complete Financial Markets curriculum.',
      level: 'Intermediate',
      thumbnailUrl: '',
      isPublished: true,
      isArchived: false,
      isFree: true,
      priceInr: 0,
      createdAt: '',
      updatedAt: '',
      categoryName: 'Financial Markets',
      chapterCount: 2,
      contentCount: 2,
      quizCount: 1,
      flashcardCount: 1,
      totalMinutes: 25,
    },
    {
      id: 'course_financial_literacy',
      categoryId: 'cat_financial_literacy',
      slug: 'financial-literacy',
      title: 'Financial Literacy',
      summary: 'Essential knowledge on taxation fundamentals, purchasing power erosion from inflation, financial scam detection, and responsible decisions.',
      description: 'Complete Financial Literacy curriculum.',
      level: 'Foundational',
      thumbnailUrl: '',
      isPublished: true,
      isArchived: false,
      isFree: true,
      priceInr: 0,
      createdAt: '',
      updatedAt: '',
      categoryName: 'Financial Literacy',
      chapterCount: 2,
      contentCount: 2,
      quizCount: 1,
      flashcardCount: 1,
      totalMinutes: 25,
    },
  ],
  resources: [],
  glossary: [],
  events: [],
  adminBootstrapped: false,
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Token held strictly in React memory (never localStorage); silent restore uses HttpOnly cookie
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<SafeUser | null>(null);
  const [sessionLoading, setSessionLoading] = useState<boolean>(true);
  const [restoredSessionOnOpen, setRestoredSessionOnOpen] = useState<boolean>(false);
  const [overview, setOverview] = useState<PublicOverviewData | null>(INITIAL_OVERVIEW_FALLBACK);
  const [loadingOverview, setLoadingOverview] = useState<boolean>(true);
  const [googleAuthConfigured, setGoogleAuthConfigured] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabledState] = useState<boolean>(() => isSoundEnabled());
  const [welcomeBanner, setWelcomeBanner] = useState<WelcomeBannerState | null>(null);
  const pendingWelcomeRef = useRef<{ isFirstLogin: boolean } | null>(null);

  const refreshOverview = useCallback(async () => {
    try {
      setLoadingOverview(true);
      const res = await fetch('/api/public/overview');
      if (res.ok) {
        const data = (await res.json()) as PublicOverviewData;
        setOverview(data);
      }
    } catch (err) {
      console.error('Failed to load CoinEdu public overview:', err);
    } finally {
      setLoadingOverview(false);
    }
  }, []);

  useEffect(() => {
    refreshOverview();
  }, [refreshOverview]);

  // Silently restore existing session from HttpOnly cookie (NEVER triggers welcome animation or sound)
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [sessionRes, statusRes] = await Promise.all([
          fetch('/api/auth/session', { credentials: 'include' }),
          fetch('/api/auth/status'),
        ]);
        if (active && statusRes.ok) {
          const statusData = await statusRes.json();
          setGoogleAuthConfigured(Boolean(statusData.googleAuthConfigured));
        }
        if (active && sessionRes.ok) {
          const sessionData = await sessionRes.json();
          if (sessionData.authenticated && sessionData.token && sessionData.user) {
            setToken(sessionData.token);
            setUser(sessionData.user);
            setRestoredSessionOnOpen(true);
          }
        }
      } catch {
        // Silent fallback to guest state
      } finally {
        if (active) {
          setSessionLoading(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const syncPref = () => setSoundEnabledState(isSoundEnabled());
    window.addEventListener('coinedu:sound-pref-changed', syncPref);
    return () => window.removeEventListener('coinedu:sound-pref-changed', syncPref);
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabledState((prev) => {
      const next = !prev;
      setSoundEnabled(next);
      return next;
    });
  }, []);

  const dismissWelcome = useCallback(() => {
    setWelcomeBanner(null);
  }, []);

  const triggerWelcomeIfPending = useCallback((updatedUser: SafeUser) => {
    const pending = pendingWelcomeRef.current;
    if (!pending) return;
    pendingWelcomeRef.current = null;
    const displayName = updatedUser.fullName?.trim() || updatedUser.username || 'Learner';
    setWelcomeBanner({
      name: displayName,
      roleName: updatedUser.roleName,
      isFirstLogin: pending.isFirstLogin,
    });
    playSoundEffect('welcome');
  }, []);

  const setSession = useCallback(
    (newToken: string, newUser: SafeUser, options?: SetSessionOptions) => {
      setToken(newToken);
      setUser(newUser);
      setSessionLoading(false);

      if (options?.triggerWelcome) {
        const isFirstLogin = Boolean(options.isFirstLogin);
        const needsProfile =
          newUser.roleName === 'STUDENT' &&
          (!newUser.profileCompleted || !newUser.fullName?.trim() || !newUser.username);

        if (needsProfile) {
          // Defer welcome banner until the new student sets their CoinEdu Full Name & Username
          pendingWelcomeRef.current = { isFirstLogin };
        } else {
          pendingWelcomeRef.current = null;
          setWelcomeBanner({
            name: newUser.fullName?.trim() || newUser.username || 'Learner',
            roleName: newUser.roleName,
            isFirstLogin,
          });
          playSoundEffect('welcome');
        }
      }
    },
    []
  );

  const updateUser = useCallback((updatedUser: SafeUser) => {
    setUser(updatedUser);
  }, []);

  const authFetch = useCallback(
    async (url: string, options: RequestInit = {}) => {
      const headers = new Headers(options.headers || {});
      if (!headers.has('Content-Type') && options.body) {
        headers.set('Content-Type', 'application/json');
      }
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      return fetch(url, {
        ...options,
        credentials: 'include',
        headers,
      });
    },
    [token]
  );

  const logout = useCallback(async () => {
    try {
      await authFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors on logout cleanup
    } finally {
      stopBackgroundMusic();
      speechController.stop();
      pendingWelcomeRef.current = null;
      setWelcomeBanner(null);
      setToken(null);
      setUser(null);
    }
  }, [authFetch]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        sessionLoading,
        restoredSessionOnOpen,
        loadingOverview,
        overview,
        googleAuthConfigured,
        soundEnabled,
        welcomeBanner,
        toggleSound,
        dismissWelcome,
        triggerWelcomeIfPending,
        refreshOverview,
        setSession,
        updateUser,
        logout,
        authFetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
