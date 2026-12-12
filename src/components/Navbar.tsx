import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, ShieldCheck, LayoutDashboard, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from './BrandLogo';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Authenticated portals render their own dedicated sidebar navigation shell
  const isPortalShell =
    location.pathname.startsWith('/student') ||
    location.pathname === '/admin' ||
    location.pathname.startsWith('/admin/');

  if (isPortalShell && location.pathname !== '/admin/bootstrap') {
    return null;
  }

  const navItems = [
    { label: 'Home', path: '/' },
    { label: 'Dictionary', path: '/dictionary' },
    { label: 'About Us', path: '/about' },
    { label: 'Become a Specialist', path: '/become-specialist' },
    { label: 'Contact Us', path: '/contact' },
  ];

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  const handleLogout = async () => {
    await logout();
    setMobileMenuOpen(false);
    navigate('/');
  };

  const isAdmin = user?.roleName === 'ADMIN' || user?.roleName === 'SUPER_ADMIN';

  return (
    <header className="sticky top-0 z-40 border-b border-[#123F7D] bg-[#0B2F61] text-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Title */}
        <Link
          to="/"
          className="flex items-center gap-2.5 text-white whitespace-nowrap shrink-0"
        >
          <BrandLogo size="md" />
          <span className="font-brand text-xl font-extrabold tracking-tight text-white">
            CoinEdu
          </span>
        </Link>

        {/* Zone 2: Primary Navigation Links */}
        <nav
          aria-label="Public Website Navigation"
          className="hidden lg:flex items-center gap-7 text-sm font-medium"
        >
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                isActive(item.path)
                  ? 'text-[#00B8DB] border-b-2 border-[#00B8DB] font-semibold'
                  : 'text-white/85 hover:text-white'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Zone 3: Auth & Portal Action */}
        <div className="hidden lg:flex items-center gap-4 shrink-0">
          {!user ? (
            <>
              <Link
                to="/login"
                className="text-sm font-medium text-white/90 hover:text-[#00B8DB] transition-colors whitespace-nowrap shrink-0"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-[#00B8DB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#009AB8] transition-colors whitespace-nowrap shrink-0"
              >
                Sign Up
              </Link>
            </>
          ) : (
            <>
              <Link
                to={isAdmin ? '/admin' : '/student'}
                className="inline-flex items-center gap-2 rounded-lg bg-[#00B8DB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#009AB8] transition-colors whitespace-nowrap shrink-0"
              >
                {isAdmin ? (
                  <ShieldCheck className="h-4 w-4" />
                ) : (
                  <LayoutDashboard className="h-4 w-4" />
                )}
                <span>{isAdmin ? 'Admin Portal' : 'Student Portal'}</span>
              </Link>
              {isAdmin && (
                <Link
                  to="/student"
                  className="text-sm font-medium text-white/85 hover:text-[#00B8DB] transition-colors whitespace-nowrap shrink-0"
                >
                  Student View
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Log out"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-white/80 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
            </>
          )}
        </div>

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileMenuOpen}
          className="inline-flex items-center justify-center rounded-lg p-2 text-white hover:bg-[#123F7D] lg:hidden cursor-pointer"
        >
          {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile Navigation Panel */}
      {mobileMenuOpen && (
        <div className="border-t border-[#123F7D] bg-[#0B2F61] px-4 pt-3 pb-5 lg:hidden">
          <nav aria-label="Mobile Navigation" className="flex flex-col space-y-1">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive(item.path)
                    ? 'bg-[#072043] text-[#00B8DB] font-semibold'
                    : 'text-white/90 hover:bg-[#123F7D]'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="mt-4 border-t border-[#123F7D] pt-4 flex flex-col gap-2.5">
            {!user ? (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full rounded-lg border border-white/25 py-2.5 text-center text-sm font-semibold text-white hover:bg-[#123F7D]"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full rounded-lg bg-[#00B8DB] py-2.5 text-center text-sm font-semibold text-white hover:bg-[#009AB8]"
                >
                  Sign Up
                </Link>
              </>
            ) : (
              <>
                <Link
                  to={isAdmin ? '/admin' : '/student'}
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full rounded-lg bg-[#00B8DB] py-2.5 text-center text-sm font-semibold text-white hover:bg-[#009AB8]"
                >
                  {isAdmin ? 'Open Admin Portal' : 'Open Student Portal'}
                </Link>
                {isAdmin && (
                  <Link
                    to="/student"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full rounded-lg border border-white/25 py-2.5 text-center text-sm font-semibold text-white hover:bg-[#123F7D]"
                  >
                    Open Student Portal
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full rounded-lg border border-white/20 py-2.5 text-center text-sm font-medium text-white/85 hover:bg-[#123F7D]"
                >
                  Logout
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
