/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { SessionEntryBlur } from './components/SessionEntryBlur';
import { ProfileCompletionModal } from './components/ProfileCompletionModal';
import { PageTransition } from './components/MotionPrimitives';
import { OfflineIndicator } from './utils/pwa';
import { syncMusicForRoute, SOUND_PREF_CHANGED_EVENT } from './utils/soundEffects';
import { speechController } from './utils/textToSpeech';
import {
  CoursesPage,
  CourseDetailPage,
  ResourcesPage,
  LoginPage,
  RegisterPage,
  ForgotPasswordPage,
  ResetPasswordPage,
  AdminBootstrapPage,
} from './pages/PublicPortal';
import {
  CoinEduHomePage,
  DictionaryPage,
  TermDetailPage,
} from './pages/DictionaryPages';
import {
  AboutCoinEduPage,
  ContactUsPage,
  BecomeSpecialistPage,
} from './pages/PublicInfoPages';
import { NotFoundPage } from './pages/NotFoundPage';
import { FinancialToolsPage } from './pages/FinancialToolsPage';
import { CoursePlayerPage } from './pages/StudentPortal';
import { CoinEduStudentPortal } from './pages/CoinEduStudentPortal';
import { CoinEduAdminPortal } from './pages/CoinEduAdminPortal';
import {
  PrivacyPolicyPage,
  TermsOfServicePage,
  CookiePolicyPage,
  DisclaimerPage,
} from './pages/LegalPages';
import { SettingsPage } from './pages/SettingsPage';
import { ExplorePage } from './pages/ExplorePage';

const AnimatedRoutes: React.FC = () => {
  const location = useLocation();
  const { user } = useAuth();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    // Stop any active read-aloud speech when navigating between pages
    speechController.stop();
  }, [location.pathname]);

  useEffect(() => {
    const isAuthenticated = Boolean(user);
    syncMusicForRoute(location.pathname, isAuthenticated);

    const handlePrefChange = () => {
      syncMusicForRoute(location.pathname, Boolean(user));
    };
    window.addEventListener(SOUND_PREF_CHANGED_EVENT, handlePrefChange);
    return () => window.removeEventListener(SOUND_PREF_CHANGED_EVENT, handlePrefChange);
  }, [location.pathname, user]);

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        {/* Public Website */}
        <Route
          path="/"
          element={
            <PageTransition>
              <CoinEduHomePage />
            </PageTransition>
          }
        />
        <Route
          path="/dictionary"
          element={
            <PageTransition>
              <DictionaryPage />
            </PageTransition>
          }
        />
        <Route
          path="/dictionary/:slug"
          element={
            <PageTransition>
              <TermDetailPage />
            </PageTransition>
          }
        />
        <Route
          path="/about"
          element={
            <PageTransition>
              <AboutCoinEduPage />
            </PageTransition>
          }
        />
        <Route
          path="/contact"
          element={
            <PageTransition>
              <ContactUsPage />
            </PageTransition>
          }
        />
        <Route
          path="/become-specialist"
          element={
            <PageTransition>
              <BecomeSpecialistPage />
            </PageTransition>
          }
        />
        <Route
          path="/privacy-policy"
          element={
            <PageTransition>
              <PrivacyPolicyPage />
            </PageTransition>
          }
        />
        <Route
          path="/terms-of-service"
          element={
            <PageTransition>
              <TermsOfServicePage />
            </PageTransition>
          }
        />
        <Route
          path="/terms"
          element={
            <PageTransition>
              <TermsOfServicePage />
            </PageTransition>
          }
        />
        <Route
          path="/cookie-policy"
          element={
            <PageTransition>
              <CookiePolicyPage />
            </PageTransition>
          }
        />
        <Route
          path="/disclaimer"
          element={
            <PageTransition>
              <DisclaimerPage />
            </PageTransition>
          }
        />

        {/* Preserved Legacy Educational Routes */}
        <Route
          path="/explore"
          element={
            <PageTransition>
              <ExplorePage />
            </PageTransition>
          }
        />
        <Route
          path="/courses"
          element={
            <PageTransition>
              <CoursesPage />
            </PageTransition>
          }
        />
        <Route
          path="/courses/:slugOrId"
          element={
            <PageTransition>
              <CourseDetailPage />
            </PageTransition>
          }
        />
        <Route
          path="/tools"
          element={
            <PageTransition>
              <FinancialToolsPage />
            </PageTransition>
          }
        />
        <Route
          path="/resources"
          element={
            <PageTransition>
              <ResourcesPage />
            </PageTransition>
          }
        />

        {/* Authentication Routes */}
        <Route
          path="/login"
          element={
            <PageTransition>
              <LoginPage />
            </PageTransition>
          }
        />
        <Route
          path="/register"
          element={
            <PageTransition>
              <RegisterPage />
            </PageTransition>
          }
        />
        <Route
          path="/forgot-password"
          element={
            <PageTransition>
              <ForgotPasswordPage />
            </PageTransition>
          }
        />
        <Route
          path="/reset-password"
          element={
            <PageTransition>
              <ResetPasswordPage />
            </PageTransition>
          }
        />

        {/* Student Portal */}
        <Route
          path="/student"
          element={
            <PageTransition>
              <CoinEduStudentPortal />
            </PageTransition>
          }
        />
        <Route
          path="/student/courses/:courseId"
          element={
            <PageTransition>
              <CoursePlayerPage />
            </PageTransition>
          }
        />

        {/* Admin Portal */}
        <Route
          path="/admin"
          element={
            <PageTransition>
              <CoinEduAdminPortal />
            </PageTransition>
          }
        />
        <Route
          path="/admin/bootstrap"
          element={
            <PageTransition>
              <AdminBootstrapPage />
            </PageTransition>
          }
        />

        {/* Authenticated Account Settings */}
        <Route
          path="/settings"
          element={
            <PageTransition>
              <SettingsPage />
            </PageTransition>
          }
        />

        {/* Fallback 404 Route */}
        <Route
          path="*"
          element={
            <PageTransition>
              <NotFoundPage />
            </PageTransition>
          }
        />
      </Routes>
    </AnimatePresence>
  );
};

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AuthProvider>
          <div className="flex min-h-screen flex-col bg-slate-50 text-black">
            <Navbar />
            <main className="flex-1">
              <AnimatedRoutes />
            </main>
            <Footer />
            <SessionEntryBlur />
            <ProfileCompletionModal />
            <OfflineIndicator />
          </div>
        </AuthProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}
