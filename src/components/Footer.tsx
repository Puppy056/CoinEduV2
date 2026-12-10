import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from './BrandLogo';

export const Footer: React.FC = () => {
  const { overview, user } = useAuth();
  const brandName = overview?.branding.brandName || 'CoinEdu';
  const domain = overview?.branding.domain || 'coinedu.in';

  return (
    <footer className="border-t border-slate-800 bg-[#0A1124] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-3">
            <Link to="/" className="inline-flex items-center gap-3 text-white">
              <BrandLogo size="md" />
              <span className="font-display text-xl font-black tracking-tight text-white">
                {brandName}
              </span>
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-slate-400">
              Understand the money behind everything. Interactive financial education for students, teens, and everyday beginners.
            </p>
            <p className="text-xs font-semibold text-cyan-400">
              “Learn Smart. Invest Wise. Grow Together.”
            </p>
          </div>

          {/* Explore Column */}
          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold tracking-wider text-slate-200">
              Explore
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link to="/explore" className="hover:text-cyan-400 transition-colors">
                  Explore Topics
                </Link>
              </li>
              <li>
                <Link to="/courses" className="hover:text-cyan-400 transition-colors">
                  Courses
                </Link>
              </li>
              <li>
                <Link to="/tools" className="hover:text-cyan-400 transition-colors">
                  Calculators
                </Link>
              </li>
              <li>
                <Link to="/resources" className="hover:text-cyan-400 transition-colors">
                  Guides & Glossary
                </Link>
              </li>
            </ul>
          </div>

          {/* Platform Column */}
          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold tracking-wider text-slate-200">
              Platform
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link to="/about" className="hover:text-cyan-400 transition-colors">
                  About
                </Link>
              </li>
              <li>
                <a
                  href="mailto:support@coinedu.in"
                  className="hover:text-cyan-400 transition-colors"
                >
                  Contact
                </a>
              </li>
              {!user ? (
                <li>
                  <Link to="/register" className="hover:text-cyan-400 transition-colors">
                    Get Started
                  </Link>
                </li>
              ) : (
                <li>
                  <Link to="/student" className="hover:text-cyan-400 transition-colors">
                    Student Portal
                  </Link>
                </li>
              )}
            </ul>
          </div>

          {/* Trust & Legal Column */}
          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold tracking-wider text-slate-200">
              Trust & Legal
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link
                  to="/privacy-policy#youth-safety"
                  className="hover:text-cyan-400 transition-colors"
                >
                  Privacy & Safety
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="hover:text-cyan-400 transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms-of-service" className="hover:text-cyan-400 transition-colors">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link
                  to="/terms-of-service#financial-disclaimer"
                  className="hover:text-cyan-400 transition-colors"
                >
                  Educational Disclaimer
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Compact Bottom Bar + Educational Disclaimer */}
        <div className="mt-10 border-t border-slate-800/80 pt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()} {brandName} ({domain}). All rights reserved.
          </p>
          <p className="text-slate-400">
            Educational content only — not financial, tax, or investment advice.{' '}
            <Link
              to="/terms-of-service#financial-disclaimer"
              className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2"
            >
              Read disclaimer
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
};
