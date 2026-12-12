import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from './BrandLogo';

export const Footer: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();

  // Hide public footer inside authenticated sidebar portal workspaces
  const isPortalShell =
    location.pathname.startsWith('/student') ||
    location.pathname === '/admin' ||
    location.pathname.startsWith('/admin/');

  if (isPortalShell && location.pathname !== '/admin/bootstrap') {
    return null;
  }

  return (
    <footer className="border-t border-[#123F7D] bg-[#0B2F61] text-white/85">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <Link to="/" className="flex items-center gap-2.5 text-white">
              <BrandLogo size="md" />
              <span className="font-brand text-xl font-extrabold tracking-tight text-white">
                CoinEdu
              </span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-white/75">
              A searchable financial dictionary and learning platform built for B.Com, ACCA, BBA, MBA, CA, CMA, Economics, and Banking students.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-bold text-white">Financial Dictionary</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-white/75">
              <li>
                <Link to="/dictionary" className="hover:text-[#00B8DB] transition-colors">
                  Browse All Terms
                </Link>
              </li>
              <li>
                <Link to="/dictionary?sort=popular" className="hover:text-[#00B8DB] transition-colors">
                  Popular Financial Terms
                </Link>
              </li>
              <li>
                <Link to="/dictionary?sort=recent" className="hover:text-[#00B8DB] transition-colors">
                  Recently Added Terms
                </Link>
              </li>
              <li>
                <Link to="/tools" className="hover:text-[#00B8DB] transition-colors">
                  Financial Calculators
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-white">Platform</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-white/75">
              <li>
                <Link to={user ? '/student' : '/register'} className="hover:text-[#00B8DB] transition-colors">
                  {user ? 'Student Portal' : 'Create Student Account'}
                </Link>
              </li>
              <li>
                <Link to="/become-specialist" className="hover:text-[#00B8DB] transition-colors">
                  Become a Specialist
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-[#00B8DB] transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-[#00B8DB] transition-colors">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-white">Legal & Policies</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-white/75">
              <li>
                <Link to="/privacy-policy" className="hover:text-[#00B8DB] transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms-of-service" className="hover:text-[#00B8DB] transition-colors">
                  Terms and Conditions
                </Link>
              </li>
              <li>
                <Link to="/cookie-policy" className="hover:text-[#00B8DB] transition-colors">
                  Cookie Policy
                </Link>
              </li>
              <li>
                <Link to="/disclaimer" className="hover:text-[#00B8DB] transition-colors">
                  Disclaimer
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-white/15 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/70">
          <p>© {new Date().getFullYear()} CoinEdu (coinedu.in). All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};
