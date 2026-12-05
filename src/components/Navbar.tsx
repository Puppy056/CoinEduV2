import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Menu,
  X,
  ShieldCheck,
  GraduationCap,
  LogOut,
  BookOpen,
  Award,
  Bookmark,
  Settings,
  Calculator,
  FileText,
  Compass,
  Activity,
  MessageSquare,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PWAInstallButton } from '../utils/pwa';
import { BrandLogo } from './BrandLogo';

export const Navbar: React.FC = () => {
  const { user, overview, logout, soundEnabled, toggleSound } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [studentDrawerOpen, setStudentDrawerOpen] = useState(false);

  const brandName = overview?.branding.brandName || 'CoinEdu';

  const navItems = [
    { label: 'Home', path: '/' },
    { label: 'Courses', path: '/courses' },
    { label: 'Financial Tools', path: '/tools' },
    { label: 'Resources', path: '/resources' },
    { label: 'About', path: '/about' },
  ];

  const studentMenuItems = [
    {
      id: 'overview',
      label: 'My Learning & Progress',
      description: 'Enrolled courses and completion tracking',
      to: '/student?tab=overview',
      icon: BookOpen,
    },
    {
      id: 'catalogue',
      label: 'Browse & Enrol in Courses',
      description: 'Explore and join free financial courses',
      to: '/courses',
      icon: Compass,
    },
    {
      id: 'activity',
      label: 'Activity',
      description: 'Recently added courses on CoinEdu',
      to: '/student?tab=activity',
      icon: Activity,
    },
    {
      id: 'community',
      label: 'Community',
      description: 'Ask questions and discuss with students & admins',
      to: '/student?tab=community',
      icon: MessageSquare,
    },
    {
      id: 'performance',
      label: 'Quiz Scores & History',
      description: 'Review past quiz attempts and grades',
      to: '/student?tab=performance',
      icon: Award,
    },
    {
      id: 'saved',
      label: 'Saved Favourites',
      description: 'Bookmarked courses and reading guides',
      to: '/student?tab=saved',
      icon: Bookmark,
    },
    {
      id: 'settings',
      label: 'Profile & Account Settings',
      description: 'Manage personal details and password',
      to: '/student?tab=settings',
      icon: Settings,
    },
  ];

  const studyToolItems = [
    {
      label: 'Financial Calculators',
      to: '/tools',
      icon: Calculator,
    },
    {
      label: 'Articles & Financial Glossary',
      to: '/resources',
      icon: FileText,
    },
  ];

  const currentStudentTab =
    location.pathname === '/student'
      ? new URLSearchParams(location.search).get('tab') || 'overview'
      : null;

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  useEffect(() => {
    if (!studentDrawerOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setStudentDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [studentDrawerOpen]);

  const handleLogout = async () => {
    await logout();
    setMobileMenuOpen(false);
    setStudentDrawerOpen(false);
    navigate('/');
  };

  const handleDrawerNavigate = (to: string) => {
    setStudentDrawerOpen(false);
    navigate(to);
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-800 bg-[#0A1124] text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
          {/* Zone 1: Brand Title */}
          <Link
            to="/"
            className="flex items-center gap-3 tracking-tight text-white whitespace-nowrap shrink-0"
          >
            <BrandLogo size="lg" />
            <span className="font-display text-xl sm:text-2xl font-black tracking-tight text-white">
              {brandName}
            </span>
          </Link>

          {/* Zone 2: Navigation Links */}
          <nav aria-label="Main Navigation" className="hidden md:flex items-center gap-7 text-sm font-medium">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`transition-colors whitespace-nowrap shrink-0 py-1 ${
                  isActive(item.path)
                    ? 'text-cyan-400 border-b-2 border-cyan-400'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Zone 3: Portal Actions */}
          <div className="hidden md:flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              aria-pressed={soundEnabled}
              title={soundEnabled ? 'Sound effects: On' : 'Sound effects: Off'}
              className={`inline-flex items-center justify-center rounded-lg border p-2 transition-all active:scale-95 shrink-0 ${
                soundEnabled
                  ? 'border-slate-700 text-cyan-400 hover:bg-slate-800'
                  : 'border-slate-800 text-slate-500 hover:bg-slate-800 hover:text-slate-300'
              }`}
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <PWAInstallButton />
            {!user ? (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 text-xs font-medium text-slate-200 hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition-all active:scale-[0.98] whitespace-nowrap shrink-0"
                >
                  Register
                </Link>
              </>
            ) : (
              <div className="flex items-center gap-2.5">
                {(user.roleName === 'ADMIN' || user.roleName === 'SUPER_ADMIN') && (
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 transition-all active:scale-[0.98] whitespace-nowrap shrink-0"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Admin Portal
                  </Link>
                )}
                <Link
                  to="/student"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition-all active:scale-[0.98] whitespace-nowrap shrink-0"
                >
                  <GraduationCap className="h-3.5 w-3.5" />
                  Student Portal
                </Link>
                <button
                  type="button"
                  onClick={() => setStudentDrawerOpen(true)}
                  aria-label="Open student menu"
                  aria-expanded={studentDrawerOpen}
                  className="inline-flex items-center justify-center rounded-lg border border-slate-700 p-2 text-slate-200 hover:bg-slate-800 hover:text-white transition-all active:scale-95 shrink-0"
                >
                  <Menu className="h-5 w-5" />
                </button>
              </div>
            )}
          </div>

          {/* Mobile controls */}
          <div className="flex items-center gap-1.5 md:hidden">
            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              aria-pressed={soundEnabled}
              className="inline-flex items-center justify-center rounded-lg p-2 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              {soundEnabled ? <Volume2 className="h-5 w-5 text-cyan-400" /> : <VolumeX className="h-5 w-5 text-slate-500" />}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex items-center justify-center rounded-lg p-2 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Responsive Mobile Navigation Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              key="mobile-nav-drawer"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden border-t border-slate-800 bg-[#0A1124] px-4 pt-3 pb-5 md:hidden"
            >
              <nav aria-label="Mobile Navigation" className="flex flex-col space-y-2">
                {navItems.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`rounded-lg px-3 py-2.5 text-sm font-medium ${
                      isActive(item.path)
                        ? 'bg-slate-800/90 text-cyan-400'
                        : 'text-slate-300 hover:bg-slate-800/50 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>

              <div className="mt-4 border-t border-slate-800 pt-4 flex flex-col gap-2">
                {!user ? (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className="w-full rounded-lg border border-slate-700 py-2.5 text-center text-sm font-medium text-white hover:bg-slate-800"
                    >
                      Login
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMobileMenuOpen(false)}
                      className="w-full rounded-lg bg-cyan-500 py-2.5 text-center text-sm font-semibold text-slate-950 hover:bg-cyan-400"
                    >
                      Register Free Student Account
                    </Link>
                  </>
                ) : (
                  <>
                    <div className="px-3 py-2">
                      <p className="text-xs font-semibold text-white">{user.fullName || 'CoinEdu Student'}</p>
                      <p className="text-[11px] text-cyan-400">
                        {user.username ? `@${user.username}` : user.email}
                      </p>
                    </div>
                    {studentMenuItems.map((item) => {
                      const Icon = item.icon;
                      const active =
                        item.to === '/courses'
                          ? location.pathname === '/courses'
                          : currentStudentTab === item.id;
                      return (
                        <Link
                          key={item.id}
                          to={item.to}
                          onClick={() => setMobileMenuOpen(false)}
                          className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium ${
                            active
                              ? 'bg-cyan-500/15 text-cyan-400'
                              : 'text-slate-200 hover:bg-slate-800/70'
                          }`}
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                    {(user.roleName === 'ADMIN' || user.roleName === 'SUPER_ADMIN') && (
                      <Link
                        to="/admin"
                        onClick={() => setMobileMenuOpen(false)}
                        className="mt-1 w-full rounded-lg border border-amber-500/40 bg-amber-500/10 py-2.5 text-center text-sm font-semibold text-amber-300"
                      >
                        Admin Portal
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Logout</span>
                    </button>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Slide-Over Student Menu Drawer (3-line slider) */}
      <AnimatePresence>
        {user && studentDrawerOpen && (
          <motion.div
            key="student-drawer-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50"
          >
            {/* Backdrop */}
            <div
              onClick={() => setStudentDrawerOpen(false)}
              className="absolute inset-0 bg-slate-950/60 backdrop-blur-[2px]"
            />

            {/* Slide-over panel */}
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Student Menu"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-y-0 right-0 flex w-80 max-w-[88vw] flex-col border-l border-slate-800 bg-[#0A1124] text-white shadow-2xl"
            >
              {/* Drawer Header */}
              <div className="flex items-start justify-between gap-3 border-b border-slate-800 px-5 py-5">
                <div className="min-w-0">
                  <p className="font-display text-base font-black tracking-tight text-white truncate">
                    {user.fullName || 'CoinEdu Member'}
                  </p>
                  {user.username && (
                    <p className="mt-0.5 text-xs font-semibold text-cyan-400 truncate">
                      @{user.username}
                    </p>
                  )}
                  <p className="mt-0.5 text-[11px] text-slate-400 truncate">{user.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setStudentDrawerOpen(false)}
                  aria-label="Close student menu"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors shrink-0"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto px-4 py-5 space-y-6">
              <div>
                <p className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Student Workspace
                </p>
                <div className="mt-2 space-y-1">
                  {studentMenuItems.map((item) => {
                    const Icon = item.icon;
                    const active =
                      item.to === '/courses'
                        ? location.pathname === '/courses'
                        : currentStudentTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleDrawerNavigate(item.to)}
                        className={`flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                          active
                            ? 'bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-500/30'
                            : 'text-slate-200 hover:bg-slate-900 hover:text-white'
                        }`}
                      >
                        <Icon
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            active ? 'text-cyan-400' : 'text-slate-400'
                          }`}
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold leading-snug">{item.label}</p>
                          <p className="text-[11px] text-slate-400 leading-snug">
                            {item.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-slate-800/80 pt-5">
                <p className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Study Resources
                </p>
                <div className="mt-2 space-y-1">
                  {studyToolItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.to}
                        type="button"
                        onClick={() => handleDrawerNavigate(item.to)}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-200 hover:bg-slate-900 hover:text-white transition-colors"
                      >
                        <Icon className="h-4 w-4 text-cyan-400 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                  {(user.roleName === 'ADMIN' || user.roleName === 'SUPER_ADMIN') && (
                    <button
                      type="button"
                      onClick={() => handleDrawerNavigate('/admin')}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-amber-300 hover:bg-amber-500/10 transition-colors"
                    >
                      <ShieldCheck className="h-4 w-4 text-amber-400 shrink-0" />
                      <span>Admin Portal</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Drawer Footer: Sound Preference + Logout */}
            <div className="border-t border-slate-800 p-4 space-y-2.5">
              <button
                type="button"
                onClick={toggleSound}
                aria-pressed={soundEnabled}
                className="flex w-full items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-900 transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  {soundEnabled ? (
                    <Volume2 className="h-4 w-4 text-cyan-400" />
                  ) : (
                    <VolumeX className="h-4 w-4 text-slate-500" />
                  )}
                  <span>Sound Effects</span>
                </span>
                <span className={soundEnabled ? 'font-semibold text-cyan-400' : 'text-slate-500'}>
                  {soundEnabled ? 'On' : 'Off'}
                </span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                <span>Log Out</span>
              </button>
            </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
