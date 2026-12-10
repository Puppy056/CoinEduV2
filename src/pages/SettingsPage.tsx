import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Lock,
  Sliders,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  GraduationCap,
  Volume2,
  VolumeX,
  LogOut,
  FileText,
  ArrowRight,
  Save,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { validateUsername } from '../utils/usernameValidation';
import {
  playSoundEffect,
  getSoundSettings,
  saveSoundSettings,
  SOUND_PREF_CHANGED_EVENT,
} from '../utils/soundEffects';
import { SoundSettingsPanel } from '../components/SoundSettingsPanel';
import { LoadingSkeleton } from '../components/MotionPrimitives';

type SettingsSection = 'profile' | 'security' | 'preferences';

export const SettingsPage: React.FC = () => {
  const { user, sessionLoading, authFetch, updateUser, logout, soundEnabled, toggleSound } = useAuth();
  const navigate = useNavigate();

  const [activeSection, setActiveSection] = useState<SettingsSection>('profile');
  const [audioSnap, setAudioSnap] = useState(() => getSoundSettings());

  useEffect(() => {
    const sync = () => setAudioSnap(getSoundSettings());
    window.addEventListener(SOUND_PREF_CHANGED_EVENT, sync);
    return () => window.removeEventListener(SOUND_PREF_CHANGED_EVENT, sync);
  }, []);

  // Profile form state
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [usernameStatus, setUsernameStatus] = useState<{
    checking: boolean;
    available: boolean | null;
    error: string | null;
  }>({ checking: false, available: null, error: null });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);

  // Password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<string | null>(null);
  const [passwordErr, setPasswordErr] = useState<string | null>(null);

  // Enforce authenticated access (students and admins only)
  useEffect(() => {
    if (!sessionLoading && !user) {
      navigate('/login?redirect=/settings', { replace: true });
    }
  }, [user, sessionLoading, navigate]);

  // Populate fields from current authenticated user
  useEffect(() => {
    if (!user) return;
    setFullName(user.fullName || '');
    setUsername(user.username || '');
    setBio(user.bio || '');
  }, [user]);

  // Real-time username availability validation
  useEffect(() => {
    if (!user || activeSection !== 'profile') return;
    const trimmed = username.trim();
    if (!trimmed) {
      setUsernameStatus({ checking: false, available: null, error: null });
      return;
    }
    const local = validateUsername(trimmed);
    if (!local.valid) {
      setUsernameStatus({
        checking: false,
        available: false,
        error: local.error || 'Invalid username format.',
      });
      return;
    }
    if (user.username && local.normalized === user.username.toLowerCase()) {
      setUsernameStatus({ checking: false, available: true, error: null });
      return;
    }

    let cancelled = false;
    setUsernameStatus({ checking: true, available: null, error: null });
    const timer = window.setTimeout(async () => {
      try {
        const res = await authFetch(
          `/api/auth/username-available?username=${encodeURIComponent(local.normalized)}`
        );
        const data = await res.json();
        if (!cancelled) {
          setUsernameStatus({
            checking: false,
            available: Boolean(data.available),
            error: data.available ? null : data.error || 'This username is already taken.',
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
  }, [username, activeSection, user, authFetch]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setProfileErr(null);

    if (fullName.trim().length < 2) {
      setProfileErr('Full name must be at least 2 characters.');
      return;
    }

    if (username.trim()) {
      const check = validateUsername(username);
      if (!check.valid) {
        setProfileErr(check.error || 'Please choose a valid username.');
        return;
      }
    }

    try {
      setSavingProfile(true);
      const res = await authFetch('/api/student/profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName: fullName.trim(),
          username: username.trim() ? username.trim().replace(/^@+/, '') : undefined,
          bio: bio.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProfileErr(data.error || 'Failed to save profile settings.');
        return;
      }
      if (data.user) {
        updateUser(data.user);
        setUsername(data.user.username || '');
      }
      setProfileMsg('Your profile settings have been saved.');
      playSoundEffect('success');
    } catch {
      setProfileErr('Network error while saving profile settings. Please try again.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);
    setPasswordErr(null);

    if (!currentPassword) {
      setPasswordErr('Please enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      setPasswordErr('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordErr('New password and confirmation do not match.');
      return;
    }

    try {
      setSavingPassword(true);
      const res = await authFetch('/api/student/profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName: user?.fullName || fullName.trim() || 'CoinEdu User',
          bio: user?.bio || bio.trim(),
          currentPassword,
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPasswordErr(data.error || 'Failed to update password.');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordMsg('Your account password has been updated securely.');
      playSoundEffect('success');
    } catch {
      setPasswordErr('Network error while updating password. Please try again.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  if (sessionLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <LoadingSkeleton variant="dashboard" label="Loading your account settings..." />
      </div>
    );
  }

  if (!user) return null;

  const isAdmin = user.roleName === 'ADMIN' || user.roleName === 'SUPER_ADMIN';
  const roleLabel =
    user.roleName === 'SUPER_ADMIN'
      ? 'Super Administrator'
      : user.roleName === 'ADMIN'
        ? 'Administrator'
        : 'Student Account';

  const sections: { id: SettingsSection; label: string; description: string; icon: React.ComponentType<{ className?: string }> }[] = [
    {
      id: 'profile',
      label: 'Profile Details',
      description: 'Name, @username & bio',
      icon: User,
    },
    {
      id: 'security',
      label: 'Password & Security',
      description: 'Password & active session',
      icon: Lock,
    },
    {
      id: 'preferences',
      label: 'Sound, Music & Voice',
      description: 'SFX, ambient music & read-aloud',
      icon: Sliders,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Header Banner */}
      <section className="border-b border-slate-800 bg-[#0A1124] py-10 text-white">
        <div className="mx-auto flex max-w-5xl flex-col gap-5 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-cyan-400">
              {isAdmin ? <ShieldCheck className="h-4 w-4 text-amber-400" /> : <GraduationCap className="h-4 w-4" />}
              <span className={isAdmin ? 'text-amber-300' : 'text-cyan-400'}>{roleLabel}</span>
            </div>
            <h1 className="mt-1.5 font-display text-2xl font-black tracking-tight sm:text-3xl">
              Account Settings
            </h1>
            <p className="mt-1 text-xs text-slate-300">
              Manage your CoinEdu profile identity, security credentials, and platform preferences.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isAdmin && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 transition-colors"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin Portal
              </Link>
            )}
            <Link
              to="/student"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-500/50 hover:text-white transition-colors"
            >
              <GraduationCap className="h-3.5 w-3.5 text-cyan-400" />
              Student Portal
            </Link>
          </div>
        </div>
      </section>

      {/* Main Settings Layout */}
      <div className="mx-auto max-w-5xl px-4 pt-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Section Navigation */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0A1124] font-display text-base font-black text-cyan-400">
                  {(user.fullName || user.email || 'C').charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900">
                    {user.fullName || 'CoinEdu Member'}
                  </p>
                  {user.username && (
                    <p className="truncate text-xs font-semibold text-cyan-700">@{user.username}</p>
                  )}
                  <p className="truncate text-[11px] text-slate-500">{user.email}</p>
                </div>
              </div>

              <nav aria-label="Settings Sections" className="mt-3 space-y-1">
                {sections.map((section) => {
                  const Icon = section.icon;
                  const active = activeSection === section.id;
                  return (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => setActiveSection(section.id)}
                      className={`flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                        active
                          ? 'bg-[#0A1124] text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Icon
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          active ? 'text-cyan-400' : 'text-slate-400'
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold leading-snug">{section.label}</p>
                        <p
                          className={`text-[11px] leading-snug ${
                            active ? 'text-slate-300' : 'text-slate-500'
                          }`}
                        >
                          {section.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Quick Audio Summary & Mute All Control */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0A1124] text-cyan-400">
                    {!audioSnap.mutedAll && (audioSnap.sfxEnabled || audioSnap.musicEnabled) ? (
                      <Volume2 className="h-4 w-4" />
                    ) : (
                      <VolumeX className="h-4 w-4 text-slate-400" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900">Audio & Music</p>
                    <p className="text-[11px] text-slate-500">
                      {audioSnap.mutedAll
                        ? 'All sounds muted'
                        : `SFX ${audioSnap.sfxEnabled ? 'On' : 'Off'} · Music ${audioSnap.musicEnabled ? 'On' : 'Off'}`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={!audioSnap.mutedAll}
                  aria-label="Toggle all audio"
                  onClick={() => {
                    const nextMuted = !audioSnap.mutedAll;
                    saveSoundSettings({ mutedAll: nextMuted });
                    if (!nextMuted && !soundEnabled) {
                      toggleSound();
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors shrink-0 ${
                    !audioSnap.mutedAll
                      ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                      : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                  }`}
                >
                  {!audioSnap.mutedAll ? 'On' : 'Muted'}
                </button>
              </div>
            </div>
          </aside>

          {/* Active Section Content */}
          <div className="lg:col-span-8 space-y-6">
            {activeSection === 'profile' && (
              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
                <h2 className="text-lg font-bold text-slate-900">Profile Details</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Update your display name, public CoinEdu community handle, and personal bio.
                </p>

                {profileMsg && (
                  <div
                    role="status"
                    className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{profileMsg}</span>
                  </div>
                )}
                {profileErr && (
                  <div
                    role="alert"
                    className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{profileErr}</span>
                  </div>
                )}

                <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="settings-email" className="block text-xs font-semibold text-slate-700">
                        Registered Email
                      </label>
                      <input
                        id="settings-email"
                        type="email"
                        disabled
                        value={user.email}
                        className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500 cursor-not-allowed"
                      />
                    </div>
                    <div>
                      <label htmlFor="settings-role" className="block text-xs font-semibold text-slate-700">
                        Account Role
                      </label>
                      <input
                        id="settings-role"
                        type="text"
                        disabled
                        value={roleLabel}
                        className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500 cursor-not-allowed"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="settings-fullname" className="block text-xs font-semibold text-slate-700">
                      Full Name
                    </label>
                    <input
                      id="settings-fullname"
                      type="text"
                      required
                      minLength={2}
                      maxLength={120}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="settings-username" className="block text-xs font-semibold text-slate-700">
                      Public Community Username
                    </label>
                    <div className="relative mt-1.5">
                      <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-semibold text-slate-400">
                        @
                      </span>
                      <input
                        id="settings-username"
                        type="text"
                        minLength={3}
                        maxLength={24}
                        value={username}
                        onChange={(e) => setUsername(e.target.value.replace(/^@+/, ''))}
                        placeholder="your_username"
                        className="w-full rounded-lg border border-slate-300 py-2.5 pl-8 pr-3.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                      />
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      3–24 characters (lowercase letters, numbers, and underscores). Displayed publicly in CoinEdu Community instead of your email.
                    </p>
                    {usernameStatus.checking && (
                      <p className="mt-1 text-xs text-slate-500">Checking availability...</p>
                    )}
                    {!usernameStatus.checking && usernameStatus.available === true && username.trim() && (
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

                  <div>
                    <label htmlFor="settings-bio" className="block text-xs font-semibold text-slate-700">
                      Learning Goals / Bio
                    </label>
                    <textarea
                      id="settings-bio"
                      rows={3}
                      maxLength={500}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Share your financial learning goals or background..."
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                    />
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={savingProfile || usernameStatus.available === false}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#0A1124] px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 transition-all active:scale-[0.99]"
                    >
                      <Save className="h-3.5 w-3.5 text-cyan-400" />
                      {savingProfile ? 'Saving Changes...' : 'Save Profile Changes'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {activeSection === 'security' && (
              <>
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
                  <h2 className="text-lg font-bold text-slate-900">Change Password</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Use a strong password of at least 8 characters to keep your CoinEdu account protected.
                  </p>

                  {passwordMsg && (
                    <div
                      role="status"
                      className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>{passwordMsg}</span>
                    </div>
                  )}
                  {passwordErr && (
                    <div
                      role="alert"
                      className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{passwordErr}</span>
                    </div>
                  )}

                  <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
                    <div>
                      <label htmlFor="settings-cur-pass" className="block text-xs font-semibold text-slate-700">
                        Current Password
                      </label>
                      <input
                        id="settings-cur-pass"
                        type="password"
                        required
                        autoComplete="current-password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="settings-new-pass" className="block text-xs font-semibold text-slate-700">
                          New Password (min. 8 characters)
                        </label>
                        <input
                          id="settings-new-pass"
                          type="password"
                          required
                          minLength={8}
                          autoComplete="new-password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label htmlFor="settings-confirm-pass" className="block text-xs font-semibold text-slate-700">
                          Confirm New Password
                        </label>
                        <input
                          id="settings-confirm-pass"
                          type="password"
                          required
                          minLength={8}
                          autoComplete="new-password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={savingPassword}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#0A1124] px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 transition-all active:scale-[0.99]"
                      >
                        <Lock className="h-3.5 w-3.5 text-cyan-400" />
                        {savingPassword ? 'Updating Password...' : 'Update Password'}
                      </button>
                    </div>
                  </form>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Active Session</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Signed in as <span className="font-semibold text-slate-700">{user.email}</span>. Logging out immediately revokes your current session token.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors shrink-0"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Log Out
                  </button>
                </div>
              </>
            )}

            {activeSection === 'preferences' && (
              <>
                <SoundSettingsPanel showReadingPreferences />

                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
                  <h3 className="text-sm font-bold text-slate-900">Privacy & Legal Policies</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Review how CoinEdu protects your personal data and the terms governing platform use.
                  </p>
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Link
                      to="/privacy-policy"
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-xs font-semibold text-slate-800 hover:border-cyan-500 hover:bg-slate-50 transition-colors"
                    >
                      <span className="inline-flex items-center gap-2">
                        <FileText className="h-4 w-4 text-cyan-700" />
                        Privacy Policy
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                    </Link>
                    <Link
                      to="/terms-of-service"
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-xs font-semibold text-slate-800 hover:border-cyan-500 hover:bg-slate-50 transition-colors"
                    >
                      <span className="inline-flex items-center gap-2">
                        <FileText className="h-4 w-4 text-cyan-700" />
                        Terms of Service
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                    </Link>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
