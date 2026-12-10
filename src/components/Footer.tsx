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
            <p className="mt-2.5 text-xs font-semibold tracking-wide text-cyan-400">
              “Learn Smart. Invest Wise. Grow Together.”
            </p>
            <p className="mt-2 text-sm text-slate-400 leading-relaxed">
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
              Portals & Legal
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
            </ul>
          </div>
        </div>

        <div className="mt-10 rounded-xl border border-slate-800/90 bg-slate-900/60 px-4 py-3.5 text-xs leading-relaxed text-slate-400">
          <span className="font-semibold text-amber-300">Educational & Cryptocurrency Risk Notice:</span>{' '}
          {brandName} ({domain}) is an independent online educational platform and is not registered with SEBI or regulated by the RBI. All courses, articles, quizzes, and calculator outputs covering Cryptocurrency, Bitcoin, Blockchain, Digital Assets, Personal Finance, and Investing are strictly for educational and informational purposes only and do not constitute financial, investment, legal, or tax advice. Digital assets and financial markets carry high volatility and the risk of total capital loss. Always conduct your own research (DYOR) and consult a qualified professional advisor before making financial decisions.
        </div>

        <div className="mt-6 border-t border-slate-800/80 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()} {brandName} ({domain}). All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-5 font-medium">
            <Link to="/privacy-policy" className="hover:text-cyan-400 transition-colors">
              Privacy Policy
            </Link>
            <span className="text-slate-700" aria-hidden="true">•</span>
            <Link to="/terms-of-service" className="hover:text-cyan-400 transition-colors">
              Terms of Service
            </Link>
            <span className="text-slate-700" aria-hidden="true">•</span>
            <Link to="/about" className="hover:text-cyan-400 transition-colors">
              About Us
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
