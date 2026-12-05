import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from './BrandLogo';

export const Footer: React.FC = () => {
  const { overview, user } = useAuth();
  const brandName = overview?.branding.brandName || 'CoinEdu';
  const domain = overview?.branding.domain || 'coinedu.in';
  const positioning = overview?.branding.positioning || 'Financial Education and Learning Platform';

  return (
    <footer className="border-t border-slate-800 bg-[#0A1124] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <Link to="/" className="flex items-center gap-3 text-white">
              <BrandLogo size="md" />
              <span className="font-display text-xl font-black tracking-tight text-white">
                {brandName}
              </span>
            </Link>
            <p className="mt-3 text-sm text-slate-400 leading-relaxed">
              {positioning}. Structured courses, interactive assessments, and financial calculators at{' '}
              <span className="text-cyan-400 font-medium">{domain}</span>.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wider text-slate-200">
              Financial Education
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link to="/courses" className="hover:text-cyan-400 transition-colors">
                  All Structured Courses
                </Link>
              </li>
              <li>
                <Link to="/resources" className="hover:text-cyan-400 transition-colors">
                  Articles & Worksheets
                </Link>
              </li>
              <li>
                <Link to="/resources?tab=glossary" className="hover:text-cyan-400 transition-colors">
                  Financial Glossary
                </Link>
              </li>
              <li>
                <Link to="/resources?tab=events" className="hover:text-cyan-400 transition-colors">
                  Live Learning Events
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wider text-slate-200">
              Financial Tools
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link to="/tools?calc=sip" className="hover:text-cyan-400 transition-colors">
                  SIP & Compound Interest
                </Link>
              </li>
              <li>
                <Link to="/tools?calc=emi" className="hover:text-cyan-400 transition-colors">
                  Loan EMI Calculator
                </Link>
              </li>
              <li>
                <Link to="/tools?calc=inflation" className="hover:text-cyan-400 transition-colors">
                  Inflation & Savings Goal
                </Link>
              </li>
              <li>
                <Link to="/tools?calc=currency" className="hover:text-cyan-400 transition-colors">
                  Currency & Profit/Loss
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wider text-slate-200">
              Portals & Access
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-400">
              {!user ? (
                <>
                  <li>
                    <Link to="/register" className="hover:text-cyan-400 transition-colors">
                      Free Student Registration
                    </Link>
                  </li>
                  <li>
                    <Link to="/login" className="hover:text-cyan-400 transition-colors">
                      Student & Admin Login
                    </Link>
                  </li>
                </>
              ) : (
                <li>
                  <Link to="/student" className="hover:text-cyan-400 transition-colors">
                    Student Dashboard
                  </Link>
                </li>
              )}
              <li>
                <Link to="/admin/bootstrap" className="hover:text-amber-400 transition-colors">
                  Administrator Setup & Portal
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-cyan-400 transition-colors">
                  About {brandName}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-800/80 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()} {brandName} ({domain}). All educational materials and calculators are for financial literacy and educational use only.
          </p>
        </div>
      </div>
    </footer>
  );
};
