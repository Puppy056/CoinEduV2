import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ShieldCheck,
  FileText,
  AlertTriangle,
  Lock,
  Scale,
  Mail,
  Globe,
  CheckCircle2,
  BookOpen,
  ArrowUpRight,
  Users,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';

const LAST_UPDATED_DATE = 'December 9, 2026';

interface TocSection {
  id: string;
  number: string;
  title: string;
}

const PRIVACY_SECTIONS: TocSection[] = [
  { id: 'youth-safety', number: '00', title: 'Privacy & Safety for Young Learners & Parents' },
  { id: 'overview', number: '01', title: 'About CoinEdu & Scope of This Policy' },
  { id: 'information-collected', number: '02', title: 'Information We Collect' },
  { id: 'automatic-collection', number: '03', title: 'Information Collected Automatically' },
  { id: 'google-oauth', number: '04', title: 'Google Sign-In & Authentication Data' },
  { id: 'learning-records', number: '05', title: 'Student Accounts, Learning Progress & Community' },
  { id: 'how-we-use-data', number: '06', title: 'How CoinEdu Uses Personal Information' },
  { id: 'no-sale-commitment', number: '07', title: 'No Sale of Personal Information & Data Sharing' },
  { id: 'cookies-storage', number: '08', title: 'Cookies, Local Storage & PWA Technologies' },
  { id: 'third-party-services', number: '09', title: 'Third-Party Services & Infrastructure' },
  { id: 'storage-security', number: '10', title: 'Data Storage, Security Measures & Limitations' },
  { id: 'retention-deletion', number: '11', title: 'Data Retention & Account Deletion' },
  { id: 'user-rights-dpdp', number: '12', title: 'Your Rights Under Indian Law (DPDP Act, 2023)' },
  { id: 'childrens-privacy', number: '13', title: "Children's Privacy & Age Protections" },
  { id: 'policy-updates', number: '14', title: 'Changes to This Privacy Policy' },
  { id: 'privacy-contact', number: '15', title: 'Grievance Redressal & Privacy Contact' },
];

const TERMS_SECTIONS: TocSection[] = [
  { id: 'acceptance', number: '01', title: 'Acceptance of Terms' },
  { id: 'platform-description', number: '02', title: 'Description of CoinEdu & Educational Services' },
  { id: 'financial-disclaimer', number: '03', title: 'Cryptocurrency, Digital Assets & Financial Disclaimer' },
  { id: 'eligibility-registration', number: '04', title: 'Eligibility & Account Registration' },
  { id: 'account-security', number: '05', title: 'User Responsibilities & Account Security' },
  { id: 'educational-materials', number: '06', title: 'Courses, Calculators, Quizzes & Learning Materials' },
  { id: 'free-paid-content', number: '07', title: 'Free and Paid Educational Content' },
  { id: 'intellectual-property', number: '08', title: 'Intellectual Property & Copyright Ownership' },
  { id: 'usage-restrictions', number: '09', title: 'Restrictions on Copying & Commercial Exploitation' },
  { id: 'prohibited-conduct', number: '10', title: 'Community Rules & Prohibited Activities' },
  { id: 'suspension-termination', number: '11', title: 'Account Suspension & Termination' },
  { id: 'third-party-links', number: '12', title: 'Third-Party Links & External Services' },
  { id: 'service-availability', number: '13', title: 'Website Availability & Service Interruptions' },
  { id: 'warranty-disclaimer', number: '14', title: 'Disclaimer of Warranties' },
  { id: 'limitation-liability', number: '15', title: 'Limitation of Liability' },
  { id: 'changes-to-terms', number: '16', title: 'Changes to Services and Terms' },
  { id: 'governing-law', number: '17', title: 'Governing Law & Jurisdiction in India' },
  { id: 'legal-contact', number: '18', title: 'Contact Information for Legal Questions' },
];

function scrollToSection(id: string) {
  const element = document.getElementById(id);
  if (element) {
    element.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

export const EducationalDisclaimerBanner: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  return (
    <div
      role="region"
      aria-label="Important Educational and Financial Disclaimer"
      className={`rounded-2xl border border-amber-500/30 bg-[#0A1124] text-slate-100 shadow-sm ${
        compact ? 'p-5' : 'p-6 sm:p-7'
      }`}
    >
      <div className="flex items-start gap-3.5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-500/10 text-amber-400">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div className="space-y-2.5 text-xs sm:text-sm leading-relaxed text-slate-300">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-md bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-amber-300 border border-amber-400/25">
              Important Educational & Cryptocurrency Risk Disclaimer
            </span>
            <span className="text-xs font-medium text-cyan-400">
              “Learn Smart. Invest Wise. Grow Together.”
            </span>
          </div>
          <p className="text-slate-200 font-medium">
            <strong>CoinEdu (https://coinedu.in)</strong> is strictly an online educational and financial literacy platform. CoinEdu is <strong>not</strong> a financial advisor, investment advisor, portfolio manager, stockbroker, or cryptocurrency exchange, and is <strong>not</strong> registered as an investment adviser or intermediary with the Securities and Exchange Board of India (SEBI), the Reserve Bank of India (RBI), or any other financial regulator.
          </p>
          <ul className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2 text-xs text-slate-300">
            <li className="flex items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
              <span>
                All courses, lessons, calculators, quizzes, flashcards, articles, and community discussions—covering Personal Finance, Investing, Bitcoin, Blockchain Technology, Cryptocurrency, and Digital Assets—are provided solely for general educational and informational purposes.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
              <span>
                Nothing on CoinEdu constitutes personalized investment, tax, legal, or financial advice, nor does any content guarantee profits, returns, or protection against capital loss.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
              <span>
                Cryptocurrencies, Bitcoin, and digital assets are unregulated or subject to evolving tax and regulatory frameworks in India and internationally, carry extreme price volatility, and involve substantial risk, including the possible loss of your entire capital.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
              <span>
                Always conduct your own independent research (DYOR) and consult a SEBI-registered investment adviser, qualified chartered accountant, or legal professional before making any financial or investment decision.
              </span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export const PrivacyPolicyPage: React.FC = () => {
  const { hash } = useLocation();

  useEffect(() => {
    if (!hash) return;
    const targetId = hash.replace('#', '');
    const timer = window.setTimeout(() => scrollToSection(targetId), 120);
    return () => window.clearTimeout(timer);
  }, [hash]);

  return (
    <div className="bg-slate-50 pb-20">
      {/* Hero Header */}
      <section className="border-b border-slate-800 bg-[#0A1124] text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-300">
              <ShieldCheck className="h-4 w-4 text-cyan-400" />
              <span>Legal & Data Protection Documentation</span>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-300">
              <span>Last Updated: <strong className="text-white">{LAST_UPDATED_DATE}</strong></span>
              <span aria-hidden="true">•</span>
              <Link
                to="/terms-of-service"
                className="inline-flex items-center gap-1 font-semibold text-cyan-400 hover:text-cyan-300"
              >
                <span>View Terms of Service</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="mt-5 max-w-3xl">
            <h1 className="font-display text-3xl font-black tracking-tight text-white sm:text-4xl">
              Privacy Policy
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
              This Privacy Policy explains how <strong className="text-white">CoinEdu</strong> (<span className="text-cyan-400">https://coinedu.in</span>) collects, uses, stores, protects, and handles personal data when you browse our website, use our financial calculators, or register a student learning account.
            </p>
            <p className="mt-2 text-xs font-semibold tracking-wide text-amber-300">
              Motto: “Learn Smart. Invest Wise. Grow Together.”
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        {/* Plain-Language Summary (At a Glance) */}
        <section
          aria-label="Plain-language privacy summary"
          className="mb-6 rounded-2xl border border-cyan-200 bg-white p-6 shadow-2xs"
        >
          <h2 className="font-display text-lg font-bold text-slate-900">
            Your privacy on CoinEdu, in simple terms
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs text-slate-700 leading-relaxed">
            <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
              <p className="font-bold text-slate-900">Browse without an account</p>
              <p className="mt-1">All calculators, guides, glossary terms, and course outlines work without signing up.</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
              <p className="font-bold text-slate-900">Minimal account info</p>
              <p className="mt-1">If you join, we only keep your name, email, chosen @username, and learning progress.</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
              <p className="font-bold text-slate-900">Zero data selling or ads</p>
              <p className="mt-1">We never sell personal data or run third-party advertising trackers on students.</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
              <p className="font-bold text-slate-900">You stay in control</p>
              <p className="mt-1">Update your profile anytime or email support@coinedu.in to delete your account.</p>
            </div>
          </div>
        </section>

        <EducationalDisclaimerBanner />

        {/* Key Privacy Commitments */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center gap-2.5 text-xs font-bold text-slate-900">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>We Never Sell Your Personal Data</span>
            </div>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              CoinEdu does not sell, rent, trade, or broker your personal information, email address, or student learning records to third-party data brokers or advertisers.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center gap-2.5 text-xs font-bold text-slate-900">
              <Lock className="h-4 w-4 text-cyan-600" />
              <span>Cryptographic Password & Session Security</span>
            </div>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Account passwords are never stored in plain text; they are salted and hashed using <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px]">scrypt</code>, and password reset tokens are stored as single-use SHA-256 digests.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center gap-2.5 text-xs font-bold text-slate-900">
              <Scale className="h-4 w-4 text-amber-600" />
              <span>Aligned with Indian Data Protection Law</span>
            </div>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Drafted with reference to the Digital Personal Data Protection Act, 2023 (DPDP Act) and the Information Technology Act, 2000, while respecting international visitors.
            </p>
          </div>
        </div>

        {/* Main Layout: Table of Contents + Document Body */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Table of Contents */}
          <aside className="lg:col-span-4">
            <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Table of Contents
                </h2>
                <span className="text-[11px] font-medium text-slate-500">
                  {PRIVACY_SECTIONS.length} Sections
                </span>
              </div>
              <nav aria-label="Privacy Policy Sections" className="mt-3 max-h-[65vh] overflow-y-auto pr-1">
                <ul className="space-y-1">
                  {PRIVACY_SECTIONS.map((sec) => (
                    <li key={sec.id}>
                      <a
                        href={`#${sec.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          scrollToSection(sec.id);
                        }}
                        className="group flex items-start gap-2.5 rounded-lg px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-50 hover:text-cyan-700 transition-colors"
                      >
                        <span className="font-mono text-[11px] font-semibold text-slate-400 group-hover:text-cyan-600">
                          {sec.number}
                        </span>
                        <span className="font-medium leading-snug">{sec.title}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>
          </aside>

          {/* Policy Content */}
          <div className="space-y-6 lg:col-span-8">
            <section
              id="youth-safety"
              className="scroll-mt-24 rounded-2xl border border-cyan-200 bg-cyan-50/40 p-6 sm:p-8 shadow-2xs"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-800">
                <Users className="h-4 w-4" />
                <span>PRIVACY & SAFETY FOR YOUNG LEARNERS & PARENTS</span>
              </div>
              <h2 className="mt-1.5 text-lg sm:text-xl font-bold text-slate-900">
                Safe, transparent learning for teenagers (15–21) and families
              </h2>
              <div className="mt-3 space-y-3 text-sm text-slate-700 leading-relaxed">
                <p>
                  Because many CoinEdu learners are high school and college students, we build privacy and safety into the platform from the start:
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong>Under-18 Protections:</strong> Learners under 18 can freely explore our public lessons, calculators, and glossary without registering. Creating a student account under age 18 should be done with a parent or legal guardian’s knowledge and consent (see Section 13 below).
                  </li>
                  <li>
                    <strong>No Profiling or Targeted Ads:</strong> CoinEdu never builds advertising profiles, runs behavioral tracking cookies, or shares student accounts with brokers or promotional marketers.
                  </li>
                  <li>
                    <strong>Controlled Community Identity:</strong> Your email address is never shown publicly in Community Q&A, and every post includes reporting and admin moderation safeguards.
                  </li>
                  <li>
                    <strong>Parent & Guardian Requests:</strong> Parents or guardians with questions—or who wish to review or delete a minor’s account—can email{' '}
                    <a href="mailto:support@coinedu.in" className="font-semibold text-cyan-800 underline">
                      support@coinedu.in
                    </a>{' '}
                    for prompt assistance.
                  </li>
                </ul>
              </div>
            </section>

            <section id="overview" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-700">
                <span>SECTION 01</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
                About CoinEdu & Scope of This Policy
              </h2>
              <div className="mt-3 space-y-3 text-sm text-slate-700 leading-relaxed">
                <p>
                  <strong>CoinEdu</strong> (<a href="https://coinedu.in" className="text-cyan-700 underline">https://coinedu.in</a>) is an online educational platform dedicated to accessible literacy across Personal Finance, Investing Fundamentals, Business & Economics, Financial Markets, Bitcoin, Blockchain Technology, Cryptocurrency, and Digital Assets. Guided by our motto—<em>“Learn Smart. Invest Wise. Grow Together.”</em>—we serve students, beginners, and general learners primarily in India as well as international visitors.
                </p>
                <p>
                  This Privacy Policy applies to all visitors, registered students, community participants, and administrators who access or use the CoinEdu website, progressive web application (PWA), interactive financial calculators, structured courses, quizzes, flashcards, and learning resources.
                </p>
                <p>
                  This Policy is drafted in accordance with applicable Indian laws, including the <strong>Digital Personal Data Protection Act, 2023 (“DPDP Act”)</strong>, the <strong>Information Technology Act, 2000</strong>, and the <strong>Information Technology (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) Rules, 2011</strong>, to the extent applicable. In the terminology of the DPDP Act, 2023, CoinEdu acts as the <em>Data Fiduciary</em> and you act as the <em>Data Principal</em> in respect of the personal data you voluntarily provide when using our platform.
                </p>
              </div>
            </section>

            <section id="information-collected" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-700">
                <span>SECTION 02</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
                Information We Collect from Visitors & Registered Users
              </h2>
              <div className="mt-3 space-y-3 text-sm text-slate-700 leading-relaxed">
                <p>
                  You can browse CoinEdu’s public course catalogue, read financial articles, explore the financial glossary, and use all nine mathematical financial calculators without creating an account or submitting personal identifiers. When you choose to register a student account or interact with authenticated features, we collect only the information necessary to provide those educational services:
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong>Account Identification Details:</strong> Your Full Name, Email Address, and chosen public CoinEdu username (<code className="rounded bg-slate-100 px-1 py-0.5 text-xs">@username</code>, 3–24 alphanumeric/underscore characters).
                  </li>
                  <li>
                    <strong>Authentication Credentials:</strong> When you register with email and password, we process your password solely to generate a salted cryptographic hash (<code className="rounded bg-slate-100 px-1 py-0.5 text-xs">scrypt</code>). We never store or view your plain-text password.
                  </li>
                  <li>
                    <strong>Optional Profile Information:</strong> Any short learner biography (<code className="rounded bg-slate-100 px-1 py-0.5 text-xs">bio</code>) or profile preferences you voluntarily save in your Student Portal profile settings.
                  </li>
                  <li>
                    <strong>Account Recovery Requests:</strong> If you submit a password recovery request at <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">/forgot-password</code>, we log your account identifier and timestamp so an authorized administrator can issue a single-use, 30-minute reset link.
                  </li>
                </ul>
              </div>
            </section>

            <section id="automatic-collection" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-700">
                <span>SECTION 03</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
                Information Collected Automatically
              </h2>
              <div className="mt-3 space-y-3 text-sm text-slate-700 leading-relaxed">
                <p>
                  When you access CoinEdu, our server and hosting infrastructure automatically process limited technical metadata required for network delivery, rate-limiting protection, and platform security:
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong>IP Address & Request Metadata:</strong> Your Internet Protocol (IP) address is processed in volatile server memory by our rate-limiting middleware to prevent automated brute-force login attempts and denial-of-service abuse.
                  </li>
                  <li>
                    <strong>HTTP Headers & Device Context:</strong> Standard browser headers such as <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">User-Agent</code> (browser type, operating system), <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">Referer</code>, and protocol headers (<code className="rounded bg-slate-100 px-1 py-0.5 text-xs">X-Forwarded-Proto</code>) used to enforce HTTPS cookie security and render responsive mobile/desktop layouts.
                  </li>
                  <li>
                    <strong>Security & Administrative Audit Logs:</strong> Significant account events (such as account registration, Google OAuth sign-in, password reset completion, or administrative curriculum updates) are recorded in our internal <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">activity_logs</code> table with an event timestamp, actor user ID, email, and role for security auditing.
                  </li>
                </ul>
              </div>
            </section>

            <section id="google-oauth" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-700">
                <span>SECTION 04</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
                How Google Sign-In & Authentication Information Are Handled
              </h2>
              <div className="mt-3 space-y-3 text-sm text-slate-700 leading-relaxed">
                <p>
                  CoinEdu supports optional sign-in and registration using <strong>Google OAuth 2.0</strong> (“Continue with Google”). When you use Google Sign-In:
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong>Minimal OAuth Scopes:</strong> We request only the standard <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">openid email profile</code> scopes from Google to verify your identity.
                  </li>
                  <li>
                    <strong>Information Stored from Google:</strong> Our backend verifies that your Google email address is marked <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">email_verified: true</code> and stores only your verified email address and your unique Google subject identifier (<code className="rounded bg-slate-100 px-1 py-0.5 text-xs">google_sub</code>) to link your CoinEdu account.
                  </li>
                  <li>
                    <strong>Learner Control Over Display Identity:</strong> CoinEdu intentionally does <em>not</em> automatically publish your Google profile name or photo. New students who register via Google are prompted to choose their own CoinEdu Full Name and public <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">@username</code> before participating in the student community.
                  </li>
                  <li>
                    <strong>No Google Password Access:</strong> Your Google account password is never shared with or accessible to CoinEdu.
                  </li>
                </ul>
              </div>
            </section>

            <section id="learning-records" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-700">
                <span>SECTION 05</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
                Student Accounts, Learning Progress, Quiz Results & Community Data
              </h2>
              <div className="mt-3 space-y-3 text-sm text-slate-700 leading-relaxed">
                <p>
                  To provide a personalized, multi-session learning experience across devices, CoinEdu stores the following educational records linked to your student account in our relational PostgreSQL database:
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong>Course Enrolments & Completion History:</strong> Courses you enrol in (<code className="rounded bg-slate-100 px-1 py-0.5 text-xs">course_enrolments</code>), enrolment status (active or completed), and individual chapter/lesson completion checkpoints (<code className="rounded bg-slate-100 px-1 py-0.5 text-xs">student_progress</code>).
                  </li>
                  <li>
                    <strong>Quiz Attempts & Scores:</strong> Your submitted quiz answers, percentage scores, pass/fail status, and attempt timestamps (<code className="rounded bg-slate-100 px-1 py-0.5 text-xs">quiz_attempts</code>) so you can track mastery and review explanations.
                  </li>
                  <li>
                    <strong>Flashcard Mastery & Bookmarks:</strong> Your spaced-repetition flashcard ratings (<em>Needs Review</em>, <em>Practicing</em>, or <em>Mastered</em> in <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">flashcard_mastery</code>) as well as bookmarked courses and educational articles (<code className="rounded bg-slate-100 px-1 py-0.5 text-xs">saved_courses</code>, <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">saved_resources</code>).
                  </li>
                  <li>
                    <strong>Community Questions & Replies:</strong> Any questions, replies, or moderation reports you post in the Student Community Q&A forum (<code className="rounded bg-slate-100 px-1 py-0.5 text-xs">community_posts</code>). Please note that your Full Name, <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">@username</code>, role badge, and posted text are visible to other logged-in CoinEdu members, whereas your email address is kept private.
                  </li>
                  <li>
                    <strong>Financial Calculator Inputs:</strong> Numbers you enter into CoinEdu’s financial calculators (SIP, EMI, Compound Interest, Inflation, Profit & Loss, etc.) are calculated directly in your browser and are <em>not</em> transmitted to or stored in our database.
                  </li>
                </ul>
              </div>
            </section>

            <section id="how-we-use-data" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-700">
                <span>SECTION 06</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
                How CoinEdu Uses Personal Information
              </h2>
              <div className="mt-3 space-y-3 text-sm text-slate-700 leading-relaxed">
                <p>We process your personal information strictly for legitimate educational and operational purposes:</p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>Creating, authenticating, and maintaining your CoinEdu student or administrator account.</li>
                  <li>Synchronizing your course progress, lesson completions, quiz results, and flashcard mastery across sessions.</li>
                  <li>Enabling peer-to-peer educational discussions and @username mentions in the Student Community Q&A.</li>
                  <li>Allowing platform administrators to review aggregate course performance, assist students, moderate reported community posts, and generate one-time password recovery links upon request.</li>
                  <li>Protecting the platform against unauthorized access, spam, fraud, and security threats, and complying with applicable legal obligations under Indian law.</li>
                </ul>
              </div>
            </section>

            <section id="no-sale-commitment" className="scroll-mt-24 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
                <span>SECTION 07</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
                No Sale of Personal Information & Data Sharing Disclosure
              </h2>
              <div className="mt-3 space-y-3 text-sm text-slate-700 leading-relaxed">
                <p className="font-semibold text-slate-900">
                  CoinEdu does not sell, rent, lease, or trade your personal information to any third party under any circumstances.
                </p>
                <p>
                  We do not display third-party behavioral advertising networks on CoinEdu, and we never share student email lists with cryptocurrency promoters, brokers, or marketing agencies. We disclose personal data only in the following limited situations:
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong>Authorized Platform Administrators:</strong> CoinEdu administrators with the <code className="rounded bg-white px-1 py-0.5 text-xs">canManageStudents</code> permission can view registered student names, usernames, email addresses, enrolment progress, and quiz metrics inside the Admin Portal to support learners and manage platform access.
                  </li>
                  <li>
                    <strong>Infrastructure & Hosting Providers:</strong> Our application and managed PostgreSQL database are hosted on <strong>Domain India App Platform</strong> infrastructure, which processes data strictly as an infrastructure provider on our behalf.
                  </li>
                  <li>
                    <strong>Legal & Statutory Compliance:</strong> When required by a valid order, summons, or directive issued by a court or competent government authority under Indian law (such as the Information Technology Act, 2000 or the DPDP Act, 2023), or to protect the rights, safety, and security of CoinEdu and its users.
                  </li>
                </ul>
              </div>
            </section>

            <section id="cookies-storage" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-700">
                <span>SECTION 08</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
                Cookies, Local Storage & Progressive Web App (PWA) Technologies
              </h2>
              <div className="mt-3 space-y-3 text-sm text-slate-700 leading-relaxed">
                <p>
                  CoinEdu uses strictly necessary first-party cookies and browser storage to keep you signed in and remember your interface preferences. We do <strong>not</strong> use third-party advertising or cross-site tracking cookies.
                </p>
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 text-slate-800">
                      <tr>
                        <th className="px-4 py-2.5 font-bold">Name / Key</th>
                        <th className="px-4 py-2.5 font-bold">Type</th>
                        <th className="px-4 py-2.5 font-bold">Purpose & Duration</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white text-slate-700">
                      <tr>
                        <td className="px-4 py-2.5 font-mono font-semibold">coinedu_session</td>
                        <td className="px-4 py-2.5">HttpOnly Cookie</td>
                        <td className="px-4 py-2.5">Maintains your authenticated session securely across page reloads; expires after 12 hours or immediately upon logout.</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2.5 font-mono font-semibold">coinedu_auth_token</td>
                        <td className="px-4 py-2.5">localStorage</td>
                        <td className="px-4 py-2.5">Stores your signed HMAC session token for authenticated API requests; cleared automatically on logout.</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2.5 font-mono font-semibold">coinedu_sound_muted</td>
                        <td className="px-4 py-2.5">localStorage</td>
                        <td className="px-4 py-2.5">Remembers whether you have muted UI audio feedback effects.</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2.5 font-mono font-semibold">Workbox Service Worker</td>
                        <td className="px-4 py-2.5">Cache Storage</td>
                        <td className="px-4 py-2.5">Caches static frontend assets (icons, stylesheets, scripts) for faster loading and PWA shortcut support. Never caches <code className="rounded bg-slate-100 px-1">/api/*</code> responses.</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            <section id="third-party-services" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-700">
                <span>SECTION 09</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
                Third-Party Services & Integrations
              </h2>
              <div className="mt-3 space-y-3 text-sm text-slate-700 leading-relaxed">
                <p>CoinEdu integrates only essential third-party services required to deliver our educational platform:</p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong>Domain India App Platform & Managed PostgreSQL:</strong> Provides application compute hosting, SSL/TLS termination, and managed relational database storage.
                  </li>
                  <li>
                    <strong>Google OAuth 2.0 (Google Identity Services):</strong> Used only when you click “Continue with Google” to authenticate your account via <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">accounts.google.com</code>.
                  </li>
                  <li>
                    <strong>Google Fonts:</strong> Your browser may load web font files (such as Inter, Space Grotesk, Poppins, and JetBrains Mono) from <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">fonts.googleapis.com</code> and <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">fonts.gstatic.com</code> to render typography consistently.
                  </li>
                  <li>
                    <strong>External Live Class or Resource Links:</strong> When you click an external webinar link (such as a scheduled Live Learning Event or external reference document), your interaction with that external platform is governed by that third party’s privacy policy.
                  </li>
                </ul>
              </div>
            </section>

            <section id="storage-security" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-700">
                <span>SECTION 10</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
                Data Storage, Security Measures & Limitations
              </h2>
              <div className="mt-3 space-y-3 text-sm text-slate-700 leading-relaxed">
                <p>
                  We implement technical and organizational safeguards designed to protect personal data against unauthorized access, alteration, or loss:
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li><strong>Password Hashing:</strong> Passwords are hashed with a unique 16-byte cryptographic random salt using <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">crypto.scryptSync</code> and verified using constant-time comparison (<code className="rounded bg-slate-100 px-1 py-0.5 text-xs">crypto.timingSafeEqual</code>).</li>
                  <li><strong>Signed & Revocable Session Tokens:</strong> Session tokens are signed with a 256-bit HMAC secret (<code className="rounded bg-slate-100 px-1 py-0.5 text-xs">HMAC-SHA256</code>), carry a 12-hour expiration window, and are persistently added to a database revocation list upon logout.</li>
                  <li><strong>Single-Use Hashed Reset Links:</strong> Password recovery tokens expire after 30 minutes, are stored only as SHA-256 hashes, and are immediately invalidated after a single use.</li>
                  <li><strong>Input Sanitization & Safe Rendering:</strong> User inputs are sanitized and lesson/article Markdown is rendered without raw HTML injection to prevent Cross-Site Scripting (XSS).</li>
                </ul>
                <p className="text-xs text-slate-500">
                  <strong>Security Limitation Notice:</strong> While we follow industry-standard security engineering practices, no method of transmission over the Internet or electronic database storage is 100% immune from sophisticated cyber threats. If we become aware of a personal data breach affecting your account, we will notify affected users and relevant authorities as required by applicable Indian law.
                </p>
              </div>
            </section>

            <section id="retention-deletion" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-700">
                <span>SECTION 11</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
                Data Retention & Account Deletion
              </h2>
              <div className="mt-3 space-y-3 text-sm text-slate-700 leading-relaxed">
                <p>
                  We retain your student account profile, course enrolment history, quiz scores, and flashcard mastery records for as long as your CoinEdu account remains active so that you do not lose your educational progress.
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li><strong>Self-Service Deletion of Community Posts:</strong> You can delete your own questions and replies in the Student Community Q&A at any time directly from the Student Portal.</li>
                  <li><strong>Account Deactivation & Erasure Requests:</strong> You may request complete deletion or erasure of your CoinEdu student account and associated personal records by contacting our Grievance & Privacy desk at <a href="mailto:support@coinedu.in" className="text-cyan-700 underline">support@coinedu.in</a> from your registered email address. Upon verifying your identity, we will process your deletion request within a reasonable timeframe in accordance with the DPDP Act, 2023, except where retention is required by law.</li>
                </ul>
              </div>
            </section>

            <section id="user-rights-dpdp" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-700">
                <span>SECTION 12</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
                Your Rights Regarding Your Personal Information
              </h2>
              <div className="mt-3 space-y-3 text-sm text-slate-700 leading-relaxed">
                <p>
                  Subject to the <strong>Digital Personal Data Protection Act, 2023 (India)</strong> and other applicable data protection laws in your jurisdiction, you have the following rights regarding your personal data:
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li><strong>Right to Access Information:</strong> Request a summary of the personal data and learning records CoinEdu holds about your account.</li>
                  <li><strong>Right to Correction and Updating:</strong> Update your Full Name, <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">@username</code>, and learner bio directly inside your Student Portal profile settings, or request correction of inaccurate account data.</li>
                  <li><strong>Right to Erasure & Withdrawal of Consent:</strong> Withdraw your consent and request deletion of your personal account data by contacting us.</li>
                  <li><strong>Right to Grievance Redressal:</strong> Lodge a privacy complaint with our designated contact below and receive a timely response.</li>
                </ul>
              </div>
            </section>

            <section id="childrens-privacy" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-700">
                <span>SECTION 13</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
                Children’s Privacy & Age-Related Protections
              </h2>
              <div className="mt-3 space-y-3 text-sm text-slate-700 leading-relaxed">
                <p>
                  CoinEdu’s financial literacy content is designed for general educational use by students and adult learners. Under the Digital Personal Data Protection Act, 2023 (India), an individual under <strong>18 years of age</strong> is defined as a child, and processing a child’s personal data requires verifiable parental or lawful guardian consent.
                </p>
                <p>
                  If you are under 18 years of age, you may browse our public educational resources and use our calculators without an account, or register a student account only with the involvement, supervision, and consent of your parent or legal guardian. We do not knowingly conduct behavioral tracking, profiling, or targeted advertising directed at children. If a parent or guardian believes their child has submitted personal information without consent, please contact <a href="mailto:support@coinedu.in" className="text-cyan-700 underline">support@coinedu.in</a> so we can promptly remove the account.
                </p>
              </div>
            </section>

            <section id="policy-updates" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-700">
                <span>SECTION 14</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
                Changes to This Privacy Policy
              </h2>
              <div className="mt-3 space-y-3 text-sm text-slate-700 leading-relaxed">
                <p>
                  We may update this Privacy Policy from time to time to reflect new educational features, security enhancements, or changes in Indian or international data protection regulations. Whenever we make changes, we will update the <strong>“Last Updated”</strong> date at the top of this page. Continued use of CoinEdu after an update constitutes acknowledgment of the revised Privacy Policy.
                </p>
              </div>
            </section>

            <section id="privacy-contact" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-[#0A1124] p-6 sm:p-8 text-white shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-400">
                <span>SECTION 15</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-white">
                Grievance Redressal & Contact Information
              </h2>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                If you have questions about this Privacy Policy, wish to exercise your rights as a Data Principal, or have a privacy grievance under the Digital Personal Data Protection Act, 2023 or the Information Technology Act, 2000, please contact us:
              </p>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-1.5">
                  <div className="flex items-center gap-2 font-semibold text-cyan-300">
                    <Mail className="h-4 w-4" />
                    <span>Privacy & Grievance Contact</span>
                  </div>
                  <p className="text-slate-200 font-medium">CoinEdu Privacy & Grievance Desk</p>
                  <p className="text-slate-300">
                    Email:{' '}
                    <a href="mailto:support@coinedu.in" className="text-cyan-400 underline">
                      support@coinedu.in
                    </a>
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-1.5">
                  <div className="flex items-center gap-2 font-semibold text-amber-300">
                    <Globe className="h-4 w-4" />
                    <span>Platform Jurisdiction</span>
                  </div>
                  <p className="text-slate-200 font-medium">CoinEdu (https://coinedu.in)</p>
                  <p className="text-slate-300">Primary Operating Jurisdiction: India</p>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export const TermsOfServicePage: React.FC = () => {
  const { hash } = useLocation();

  useEffect(() => {
    if (!hash) return;
    const targetId = hash.replace('#', '');
    const timer = window.setTimeout(() => scrollToSection(targetId), 120);
    return () => window.clearTimeout(timer);
  }, [hash]);

  return (
    <div className="bg-slate-50 pb-20">
      {/* Hero Header */}
      <section className="border-b border-slate-800 bg-[#0A1124] text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-300">
              <FileText className="h-4 w-4 text-cyan-400" />
              <span>Platform Usage Agreement & Educational Disclaimers</span>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-300">
              <span>Last Updated: <strong className="text-white">{LAST_UPDATED_DATE}</strong></span>
              <span aria-hidden="true">•</span>
              <Link
                to="/privacy-policy"
                className="inline-flex items-center gap-1 font-semibold text-cyan-400 hover:text-cyan-300"
              >
                <span>View Privacy Policy</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="mt-5 max-w-3xl">
            <h1 className="font-display text-3xl font-black tracking-tight text-white sm:text-4xl">
              Terms of Service
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
              These Terms of Service (“Terms”) govern your access to and use of <strong className="text-white">CoinEdu</strong> (<span className="text-cyan-400">https://coinedu.in</span>), including all courses, lessons, financial calculators, quizzes, flashcards, articles, live event listings, and community features.
            </p>
            <p className="mt-2 text-xs font-semibold tracking-wide text-amber-300">
              Motto: “Learn Smart. Invest Wise. Grow Together.”
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        {/* Plain-Language Summary (At a Glance) */}
        <section
          aria-label="Plain-language terms summary"
          className="mb-6 rounded-2xl border border-cyan-200 bg-white p-6 shadow-2xs"
        >
          <h2 className="font-display text-lg font-bold text-slate-900">
            The key rules for using CoinEdu
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs text-slate-700 leading-relaxed">
            <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
              <p className="font-bold text-slate-900">Education only</p>
              <p className="mt-1">Courses and calculators teach concepts—they are never personalized financial or investment advice.</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
              <p className="font-bold text-slate-900">Respectful community</p>
              <p className="mt-1">Ask honest questions and help peers—no spam, financial scams, or abusive behavior.</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
              <p className="font-bold text-slate-900">Keep your login safe</p>
              <p className="mt-1">Use accurate account info and never share your password or reset links with others.</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
              <p className="font-bold text-slate-900">Fair content use</p>
              <p className="mt-1">Use CoinEdu lessons for personal learning—do not copy or resell platform materials.</p>
            </div>
          </div>
        </section>

        <EducationalDisclaimerBanner />

        {/* Main Layout: Table of Contents + Document Body */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Table of Contents */}
          <aside className="lg:col-span-4">
            <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Table of Contents
                </h2>
                <span className="text-[11px] font-medium text-slate-500">
                  {TERMS_SECTIONS.length} Sections
                </span>
              </div>
              <nav aria-label="Terms of Service Sections" className="mt-3 max-h-[65vh] overflow-y-auto pr-1">
                <ul className="space-y-1">
                  {TERMS_SECTIONS.map((sec) => (
                    <li key={sec.id}>
                      <a
                        href={`#${sec.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          scrollToSection(sec.id);
                        }}
                        className="group flex items-start gap-2.5 rounded-lg px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-50 hover:text-cyan-700 transition-colors"
                      >
                        <span className="font-mono text-[11px] font-semibold text-slate-400 group-hover:text-cyan-600">
                          {sec.number}
                        </span>
                        <span className="font-medium leading-snug">{sec.title}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>
          </aside>

          {/* Terms Content */}
          <div className="space-y-6 lg:col-span-8">
            <section id="acceptance" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-700">
                <span>SECTION 01</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
                Acceptance of the Terms
              </h2>
              <div className="mt-3 space-y-3 text-sm text-slate-700 leading-relaxed">
                <p>
                  By accessing, browsing, registering an account on, or using <strong>CoinEdu</strong> (<a href="https://coinedu.in" className="text-cyan-700 underline">https://coinedu.in</a>), you acknowledge that you have read, understood, and agreed to be bound by these Terms of Service and our <Link to="/privacy-policy" className="text-cyan-700 underline">Privacy Policy</Link>.
                </p>
                <p>
                  These Terms constitute an electronic record under the Indian <strong>Information Technology Act, 2000</strong> and rules made thereunder, and do not require any physical or digital signatures. If you do not agree with any part of these Terms, you must discontinue use of the website immediately.
                </p>
              </div>
            </section>

            <section id="platform-description" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-700">
                <span>SECTION 02</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
                Description of CoinEdu & Its Educational Services
              </h2>
              <div className="mt-3 space-y-3 text-sm text-slate-700 leading-relaxed">
                <p>
                  CoinEdu is an online educational website designed for students, beginners, and general learners seeking structured literacy in:
                </p>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li><strong>Cryptocurrency, Bitcoin, Blockchain Technology & Digital Assets</strong> (conceptual foundations, decentralized ledgers, risk awareness, and security literacy)</li>
                  <li><strong>Personal Finance</strong> (budgeting frameworks, emergency funds, banking basics, credit scores, and debt management)</li>
                  <li><strong>Investing Fundamentals</strong> (equities, bonds, mutual funds, SIPs, ETFs, compounding mathematics, and diversification)</li>
                  <li><strong>Business, Accounting & Economics</strong> (profit & loss statements, balance sheets, cash flow, microeconomics, and macroeconomics)</li>
                  <li><strong>Financial Markets & Consumer Protection</strong> (primary vs. secondary markets, taxation fundamentals, inflation, and financial fraud/scam detection)</li>
                </ul>
              </div>
            </section>

            <section id="financial-disclaimer" className="scroll-mt-24 rounded-2xl border border-amber-300 bg-amber-50/60 p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-800">
                <span>SECTION 03</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
                Important Cryptocurrency, Digital Assets & Financial Disclaimer
              </h2>
              <div className="mt-3 space-y-3 text-sm text-slate-800 leading-relaxed">
                <p className="font-semibold">
                  PLEASE READ THIS SECTION CAREFULLY BEFORE USING ANY COURSE, ARTICLE, OR CALCULATOR ON COINEDU:
                </p>
                <ol className="list-decimal pl-5 space-y-2">
                  <li>
                    <strong>Educational Platform Only — Not an Advisory or Exchange Service:</strong> CoinEdu is strictly an educational platform. CoinEdu is <strong>not</strong> a financial advisory service, investment advisor, research analyst, stockbroker, mutual fund distributor, or cryptocurrency exchange. CoinEdu is <strong>not</strong> registered with the Securities and Exchange Board of India (SEBI), the Reserve Bank of India (RBI), or any international financial regulatory authority.
                  </li>
                  <li>
                    <strong>No Personalized Recommendations:</strong> Nothing published on CoinEdu—including course chapters, videos, presentations, quizzes, flashcards, glossary definitions, mathematical calculator outputs, or community posts—constitutes a recommendation, solicitation, or offer to buy, sell, or hold any security, mutual fund, stock, bond, Bitcoin, cryptocurrency, or digital asset.
                  </li>
                  <li>
                    <strong>No Guarantee of Profit or Returns:</strong> All mathematical calculators (such as SIP, Compound Interest, EMI, CAGR, and Inflation calculators) produce illustrative mathematical projections based on user-entered assumptions. Historical or hypothetical rates of return never guarantee future performance.
                  </li>
                  <li>
                    <strong>Substantial Risks of Cryptocurrency & Digital Assets:</strong> Cryptocurrencies, Bitcoin, blockchain tokens, and digital assets are highly volatile, speculative, and subject to technological, cybersecurity, liquidity, tax (including Indian VDA taxation under the Income-tax Act, 1961), and regulatory risks. You can lose some or all of the money you invest.
                  </li>
                  <li>
                    <strong>Duty to Conduct Independent Research (DYOR):</strong> You are solely responsible for evaluating the merits and risks of any financial decision. Before acting on any financial concept learned on CoinEdu, you should consult a qualified, SEBI-registered investment adviser, chartered accountant, or legal professional.
                  </li>
                  <li>
                    <strong>No Responsibility for Financial Losses:</strong> To the maximum extent permitted by law, CoinEdu, its founders, educators, administrators, and contributors shall not be liable for any trading loss, investment loss, tax liability, or financial damage arising directly or indirectly from your reliance on educational material on the platform.
                  </li>
                </ol>
              </div>
            </section>

            <section id="eligibility-registration" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-700">
                <span>SECTION 04</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
                Eligibility and Account Registration
              </h2>
              <div className="mt-3 space-y-3 text-sm text-slate-700 leading-relaxed">
                <p>
                  CoinEdu is open to learners of all backgrounds. To enter into a binding contract under the <strong>Indian Contract Act, 1872</strong>, you must be at least <strong>18 years of age</strong> and competent to contract. If you are under 18 years of age, you may register and use a CoinEdu student account only with the express consent and supervision of your parent or legal guardian, who agrees to be bound by these Terms on your behalf.
                </p>
                <p>
                  When registering an account via email/password or Google Sign-In, you agree to provide accurate, truthful information, choose a respectful public <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">@username</code>, and maintain only one personal student account.
                </p>
              </div>
            </section>

            <section id="account-security" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-700">
                <span>SECTION 05</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
                User Responsibilities & Account Security
              </h2>
              <div className="mt-3 space-y-3 text-sm text-slate-700 leading-relaxed">
                <ul className="list-disc pl-5 space-y-2">
                  <li>You are responsible for maintaining the confidentiality of your password and any single-use password reset link issued to you.</li>
                  <li>You must not share your account credentials with others or allow multiple individuals to use a single account.</li>
                  <li>You agree to notify us immediately at <a href="mailto:support@coinedu.in" className="text-cyan-700 underline">support@coinedu.in</a> if you suspect any unauthorized access to your account.</li>
                </ul>
              </div>
            </section>

            <section id="educational-materials" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-700">
                <span>SECTION 06</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
                Educational Courses, Videos, Presentations, Quizzes & Learning Materials
              </h2>
              <div className="mt-3 space-y-3 text-sm text-slate-700 leading-relaxed">
                <p>
                  CoinEdu structures its curriculum into Categories, Courses, Chapters, and Learning Content items (Written lessons, Video modules, PDF reference worksheets, Presentations, and supplemental Resources), accompanied by multiple-choice Quizzes and interactive Flashcards.
                </p>
                <p>
                  Course completion percentages, quiz scores, and flashcard mastery badges inside the Student Portal are internal self-assessment tools designed to measure your personal learning progress. They do not represent a formal academic degree, university credit, or statutory professional certification.
                </p>
              </div>
            </section>

            <section id="free-paid-content" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-700">
                <span>SECTION 07</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
                Free and Paid Educational Content
              </h2>
              <div className="mt-3 space-y-3 text-sm text-slate-700 leading-relaxed">
                <p>
                  CoinEdu currently offers foundational courses, financial calculators, glossary references, and student community access free of charge. Our platform data model also supports optional paid courses priced in Indian Rupees (INR / ₹).
                </p>
                <p>
                  If CoinEdu introduces paid courses, premium workshops, or certification tracks in the future, clear pricing, applicable taxes (such as GST), billing terms, and refund/cancellation policies compliant with the <strong>Consumer Protection Act, 2019</strong> and the <strong>Consumer Protection (E-Commerce) Rules, 2020</strong> will be displayed prior to purchase. You will never be charged without your explicit prior authorization.
                </p>
              </div>
            </section>

            <section id="intellectual-property" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-700">
                <span>SECTION 08</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
                Intellectual Property & Copyright Ownership
              </h2>
              <div className="mt-3 space-y-3 text-sm text-slate-700 leading-relaxed">
                <p>
                  All original content on CoinEdu—including the <strong>CoinEdu</strong> name, the <strong>“CE”</strong> emblem, the motto <em>“Learn Smart. Invest Wise. Grow Together.”</em>, course curricula, written lessons, presentations, worksheets, quiz questions, explanations, flashcard decks, glossary definitions, calculator code, and visual interface design—is owned by CoinEdu or its licensors and is protected under the <strong>Indian Copyright Act, 1957</strong>, the <strong>Trade Marks Act, 1999</strong>, and applicable international intellectual property treaties.
                </p>
              </div>
            </section>

            <section id="usage-restrictions" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-700">
                <span>SECTION 09</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
                Restrictions on Copying, Redistributing or Commercially Exploiting Content
              </h2>
              <div className="mt-3 space-y-3 text-sm text-slate-700 leading-relaxed">
                <p>
                  CoinEdu grants you a limited, personal, non-exclusive, non-transferable, revocable license to access and use our educational materials solely for your own non-commercial learning. Without prior written permission from CoinEdu, you must <strong>not</strong>:
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>Copy, scrape, bulk-download, republish, mirror, or redistribute CoinEdu courses, lessons, quizzes, flashcards, or articles on any other website, app, Telegram/WhatsApp group, or video channel.</li>
                  <li>Sell, sublicense, or commercially exploit any CoinEdu learning material or calculator tool.</li>
                  <li>Remove or alter any copyright, trademark, or educational disclaimer notices from reference worksheets or presentations.</li>
                </ul>
              </div>
            </section>

            <section id="prohibited-conduct" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-700">
                <span>SECTION 10</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
                Rules for Using the Website & Prohibited Activities
              </h2>
              <div className="mt-3 space-y-3 text-sm text-slate-700 leading-relaxed">
                <p>
                  When using CoinEdu and participating in the Student Community Q&A forum, you agree <strong>not</strong> to:
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li><strong>Promote Scams or Unlawful Schemes:</strong> Post cryptocurrency “pump-and-dump” signals, Ponzi/MLM referral links, fake airdrop links, phishing URLs, or promises of “guaranteed returns”.</li>
                  <li><strong>Offer Unlicensed Financial Advice:</strong> Impersonate a financial advisor, solicit funds or wallet seed phrases/OTPs from other students, or promote unregistered investment schemes.</li>
                  <li><strong>Harass or Abuse Learners:</strong> Post defamatory, abusive, hateful, obscene, or harassing content, or register offensive <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">@usernames</code>.</li>
                  <li><strong>Attack Platform Security:</strong> Attempt to bypass authentication controls, probe or brute-force `/api/admin` or `/api/auth` endpoints, inject malicious scripts, or disrupt server availability.</li>
                </ul>
              </div>
            </section>

            <section id="suspension-termination" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-700">
                <span>SECTION 11</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
                Account Suspension and Termination
              </h2>
              <div className="mt-3 space-y-3 text-sm text-slate-700 leading-relaxed">
                <p>
                  CoinEdu administrators reserve the right to remove reported community posts, restrict community privileges, or suspend/terminate your account access (<code className="rounded bg-slate-100 px-1 py-0.5 text-xs">isActive = false</code>) immediately and without prior notice if we reasonably determine that you have violated these Terms, promoted financial scams, or endangered other learners or the platform.
                </p>
              </div>
            </section>

            <section id="third-party-links" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-700">
                <span>SECTION 12</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
                Third-Party Links and External Services
              </h2>
              <div className="mt-3 space-y-3 text-sm text-slate-700 leading-relaxed">
                <p>
                  CoinEdu may contain links to third-party websites, statutory regulator portals (such as RBI, SEBI, or NSE/BSE investor education pages), or external video/webinar platforms for Live Learning Events. CoinEdu does not control or endorse third-party websites and is not responsible for their availability, content, or privacy practices.
                </p>
              </div>
            </section>

            <section id="service-availability" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-700">
                <span>SECTION 13</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
                Website Availability & Service Interruptions
              </h2>
              <div className="mt-3 space-y-3 text-sm text-slate-700 leading-relaxed">
                <p>
                  While we strive to keep CoinEdu accessible 24/7, access to the website or specific features may occasionally be suspended or restricted for scheduled maintenance, server deployments, database upgrades, or unforeseen network outages. We are not liable for any inconvenience caused by temporary unavailability.
                </p>
              </div>
            </section>

            <section id="warranty-disclaimer" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-700">
                <span>SECTION 14</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
                Disclaimer of Warranties
              </h2>
              <div className="mt-3 space-y-3 text-sm text-slate-700 leading-relaxed">
                <p>
                  CoinEdu and all educational courses, articles, calculators, quizzes, and community content are provided on an <strong>“AS IS”</strong> and <strong>“AS AVAILABLE”</strong> basis without warranties of any kind, whether express or implied. While we take care to keep our financial, tax, and blockchain educational material accurate and clear, laws, tax slabs, interest rates, and digital asset protocols change frequently, and CoinEdu does not warrant that every lesson or calculator output is free from error or complete for your specific situation.
                </p>
              </div>
            </section>

            <section id="limitation-liability" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-700">
                <span>SECTION 15</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
                Limitation of Liability
              </h2>
              <div className="mt-3 space-y-3 text-sm text-slate-700 leading-relaxed">
                <p>
                  To the fullest extent permitted by applicable Indian law, CoinEdu, its owners, administrators, instructors, and affiliates shall not be liable for any indirect, incidental, consequential, special, or exemplary damages—including any loss of capital, investment losses, cryptocurrency trading losses, lost profits, or data loss—arising out of or in connection with your use of or inability to use CoinEdu.
                </p>
              </div>
            </section>

            <section id="changes-to-terms" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-700">
                <span>SECTION 16</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
                Changes to Services and Terms
              </h2>
              <div className="mt-3 space-y-3 text-sm text-slate-700 leading-relaxed">
                <p>
                  We may revise these Terms or update, add, or archive educational courses and features at any time. Updated Terms take effect when posted at <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">https://coinedu.in/terms-of-service</code> with a revised “Last Updated” date. Your continued use of CoinEdu after changes are posted constitutes your acceptance of the revised Terms.
                </p>
              </div>
            </section>

            <section id="governing-law" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-700">
                <span>SECTION 17</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
                Governing Law and Jurisdiction in India
              </h2>
              <div className="mt-3 space-y-3 text-sm text-slate-700 leading-relaxed">
                <p>
                  These Terms of Service, their interpretation, and any dispute arising out of or relating to CoinEdu shall be governed by and construed in accordance with the laws of the <strong>Republic of India</strong> (including the Indian Contract Act, 1872, the Information Technology Act, 2000, the Digital Personal Data Protection Act, 2023, and the Consumer Protection Act, 2019, where applicable), without regard to conflict-of-law principles.
                </p>
                <p>
                  Subject to applicable statutory consumer protection rights, any legal proceedings arising out of or relating to these Terms or your use of CoinEdu shall be subject to the exclusive jurisdiction of the competent courts in India.
                </p>
              </div>
            </section>

            <section id="legal-contact" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-[#0A1124] p-6 sm:p-8 text-white shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-400">
                <span>SECTION 18</span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-white">
                Contact Information for Legal Questions
              </h2>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                For questions regarding these Terms of Service, copyright permissions, or legal notices, please contact:
              </p>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-1.5">
                  <div className="flex items-center gap-2 font-semibold text-cyan-300">
                    <Mail className="h-4 w-4" />
                    <span>Legal & Support Desk</span>
                  </div>
                  <p className="text-slate-200 font-medium">CoinEdu Legal & Support</p>
                  <p className="text-slate-300">
                    Email:{' '}
                    <a href="mailto:support@coinedu.in" className="text-cyan-400 underline">
                      support@coinedu.in
                    </a>
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-1.5">
                  <div className="flex items-center gap-2 font-semibold text-amber-300">
                    <BookOpen className="h-4 w-4" />
                    <span>Related Documentation</span>
                  </div>
                  <p className="text-slate-200 font-medium">CoinEdu Privacy Policy</p>
                  <p className="text-slate-300">
                    <Link to="/privacy-policy" className="text-cyan-400 underline">
                      https://coinedu.in/privacy-policy
                    </Link>
                  </p>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
