import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Mail,
  Globe,
  Clock,
  GraduationCap,
  Award,
  BookOpen,
  ShieldCheck,
  Send,
  ArrowRight,
  Users,
  FileCheck2,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const TARGET_AUDIENCE = [
  {
    name: 'B.Com & B.Com ACCA Students',
    detail: 'Core financial accounting, IFRS/Ind AS standards, taxation, and corporate reporting concepts.',
  },
  {
    name: 'BBA & MBA Finance Students',
    detail: 'Corporate finance, capital budgeting, WACC, valuation ratios, and financial case studies.',
  },
  {
    name: 'CA & CMA Aspirants',
    detail: 'Exam-grade precision across auditing, costing, working capital, direct/indirect taxation, and financial management.',
  },
  {
    name: 'Economics Students',
    detail: 'Macroeconomic indicators including GDP, CPI inflation, fiscal deficit, and central bank monetary policy.',
  },
  {
    name: 'Banking & Finance Learners',
    detail: 'Repo rate, CRR, SLR, capital adequacy, treasury instruments, and commercial banking fundamentals.',
  },
  {
    name: 'Commerce & Finance Enthusiasts',
    detail: 'Anyone building clear, structured financial literacy through verified terminology and active practice.',
  },
];

// ============================================================================
// ABOUT US PAGE (/about)
// ============================================================================
export const AboutCoinEduPage: React.FC = () => {
  return (
    <div className="bg-white text-black pb-20">
      {/* Hero */}
      <section className="bg-[#0B2F61] text-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            Built to Help Finance Students Truly Master Terminology
          </h1>
          <p className="mt-4 max-w-3xl text-sm sm:text-base leading-relaxed text-slate-200">
            CoinEdu is a finance-focused educational and knowledge platform centered on a connected learning loop: <strong>Search → Understand → Save → Practise → Master</strong>. Instead of passively watching long lectures, students look up exact financial concepts, build their own personal definitions, and prove mastery through structured tests.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 pt-12 sm:px-6 lg:px-8 space-y-14">
        {/* Mission & Purpose */}
        <section className="grid grid-cols-1 gap-8 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-7">
            <BookOpen className="h-6 w-6 text-[#00B8DB]" />
            <h2 className="mt-3 font-display text-xl font-bold text-[#0B2F61]">
              Our Mission
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              To make authoritative financial terminology accessible, memorable, and practical for every commerce, accounting, economics, and finance student. We bridge the gap between textbook definitions and real-world conceptual clarity.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-7">
            <ShieldCheck className="h-6 w-6 text-[#00B8DB]" />
            <h2 className="mt-3 font-display text-xl font-bold text-[#0B2F61]">
              Purpose of the Platform
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              Finance students routinely encounter dense terminology across textbooks, balance sheets, and exams. CoinEdu connects a clean, searchable Financial Dictionary directly to private student notebooks, five practice test formats, earned achievements, and transparent progress statistics.
            </p>
          </div>
        </section>

        {/* Who Can Use CoinEdu */}
        <section>
          <div className="border-b border-slate-200 pb-4">
            <h2 className="font-display text-2xl font-bold text-[#0B2F61]">
              Who Can Use CoinEdu?
            </h2>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {TARGET_AUDIENCE.map((group) => (
              <div
                key={group.name}
                className="rounded-xl border border-slate-200 bg-white p-5"
              >
                <div className="flex items-center gap-2 text-[#0B2F61]">
                  <GraduationCap className="h-5 w-5 text-[#00B8DB]" />
                  <h3 className="font-display text-base font-bold">{group.name}</h3>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">{group.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA Banner */}
        <section className="rounded-2xl bg-[#0B2F61] p-8 text-white flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold">
              Start exploring the CoinEdu Financial Dictionary today
            </h2>
            <p className="mt-1 text-sm text-slate-200">
              Search any financial term for free, or create your student account to save personal notes and take practice tests.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/dictionary"
              className="inline-flex items-center gap-2 rounded-lg bg-[#00B8DB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#009AB8]"
            >
              <span>Open Dictionary</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-lg border border-white/30 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
            >
              <span>Sign Up Free</span>
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
};

// ============================================================================
// CONTACT US PAGE (/contact)
// ============================================================================
export const ContactUsPage: React.FC = () => {
  const { user } = useAuth();
  const [name, setName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch('/api/public/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not submit your message. Please check all fields.');
        return;
      }
      setSuccess(data.message || 'Thank you! Your message has been received by the CoinEdu team.');
      setSubject('');
      setMessage('');
    } catch {
      setError('Network error while sending message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <section className="bg-[#0B2F61] text-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <h1 className="font-display text-3xl font-extrabold sm:text-4xl">
            Contact Us
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-200">
            Have a question about a financial term, student account access, institutional collaboration, or the Specialist programme? Send us a message below.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Contact Form */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7">
            <h2 className="font-display text-xl font-bold text-[#0B2F61]">
              Send a Message
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              All inquiries are securely logged for our administrative support team.
            </p>

            {error && (
              <div
                role="alert"
                className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div
                role="status"
                className="mt-4 flex items-center gap-2 rounded-lg border border-[#00B8DB] bg-[#E6F8FC] px-4 py-3 text-xs font-semibold text-[#0B2F61]"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#00B8DB]" />
                <span>{success}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-semibold text-black">
                    Full Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-xs font-semibold text-black">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-subject" className="block text-xs font-semibold text-black">
                  Subject
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="How can we help you?"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-xs font-semibold text-black">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share details of your question, term suggestion, or feedback..."
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg bg-[#00B8DB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#009AB8] disabled:opacity-60 cursor-pointer"
              >
                <Send className="h-4 w-4" />
                <span>{submitting ? 'Sending...' : 'Submit Message'}</span>
              </button>
            </form>
          </div>

          {/* Support Contact Information */}
          <aside className="space-y-5 lg:col-span-5">
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
              <h2 className="font-display text-lg font-bold text-[#0B2F61]">
                Support Contact Information
              </h2>

              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-5 w-5 text-[#00B8DB]" />
                <div>
                  <p className="text-xs font-semibold text-black">Email Support</p>
                  <a
                    href="mailto:support@coinedu.in"
                    className="text-sm font-medium text-[#0B2F61] hover:text-[#00B8DB]"
                  >
                    support@coinedu.in
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Globe className="mt-0.5 h-5 w-5 text-[#00B8DB]" />
                <div>
                  <p className="text-xs font-semibold text-black">Official Website</p>
                  <p className="text-sm text-slate-700">https://coinedu.in</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-5 w-5 text-[#00B8DB]" />
                <div>
                  <p className="text-xs font-semibold text-black">Support Hours</p>
                  <p className="text-sm text-slate-700">
                    Monday to Saturday, 9:30 AM – 6:30 PM IST
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[#0B2F61] p-6 text-white">
              <h3 className="font-display text-base font-bold">
                Looking to Contribute Financial Terms?
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-200">
                Finance educators, CA/CMA/ACCA candidates, and top commerce students can apply to become verified CoinEdu Specialists.
              </p>
              <Link
                to="/become-specialist"
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#00B8DB] hover:underline"
              >
                <span>View Specialist Programme</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// BECOME A SPECIALIST PAGE (/become-specialist)
// ============================================================================
export const BecomeSpecialistPage: React.FC = () => {
  const { user, authFetch } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [college, setCollege] = useState(user?.college || '');
  const [courseOfStudy, setCourseOfStudy] = useState(user?.courseOfStudy || '');
  const [qualifications, setQualifications] = useState('');
  const [sampleTermTopic, setSampleTermTopic] = useState('');
  const [motivation, setMotivation] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await authFetch('/api/public/specialist-apply', {
        method: 'POST',
        body: JSON.stringify({
          fullName,
          email,
          college,
          courseOfStudy,
          qualifications,
          sampleTermTopic,
          motivation,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not submit application.');
        return;
      }
      setSuccess(
        data.message ||
          'Your CoinEdu Specialist application has been submitted for administrator review.'
      );
      setQualifications('');
      setSampleTermTopic('');
      setMotivation('');
    } catch {
      setError('Network error while submitting application.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Hero */}
      <section className="bg-[#0B2F61] text-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <h1 className="font-display text-3xl font-extrabold sm:text-4xl">
            Become a CoinEdu Specialist
          </h1>
          <p className="mt-3 max-w-3xl text-sm sm:text-base text-slate-200 leading-relaxed">
            Help thousands of commerce and finance students learn faster by contributing verified financial terms, detailed explanations, practical examples, and curated video references.
          </p>
          <div className="mt-6">
            <a
              href="#specialist-application-form"
              className="inline-flex items-center gap-2 rounded-lg bg-[#00B8DB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#009AB8]"
            >
              <span>Apply Now</span>
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 lg:px-8 space-y-10">
        {/* Programme Info Cards */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <Users className="h-5 w-5 text-[#00B8DB]" />
            <h2 className="mt-3 font-display text-lg font-bold text-[#0B2F61]">
              What is a CoinEdu Specialist?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              A CoinEdu Specialist is an approved finance contributor within our Student Portal. Specialists draft new financial terminology entries—including official definitions, worked examples, and category mappings—for editorial review by CoinEdu administrators before publication.
            </p>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <GraduationCap className="h-5 w-5 text-[#00B8DB]" />
            <h2 className="mt-3 font-display text-lg font-bold text-[#0B2F61]">
              Who Can Become One?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              High-performing B.Com, B.Com ACCA, BBA, MBA Finance, CA, CMA, Economics, and Banking & Finance students, as well as finance graduates, researchers, and educators with strong conceptual accuracy.
            </p>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <Award className="h-5 w-5 text-[#00B8DB]" />
            <h2 className="mt-3 font-display text-lg font-bold text-[#0B2F61]">
              Benefits of Joining
            </h2>
            <ul className="mt-2 space-y-2 text-sm text-slate-700 list-disc pl-5">
              <li>Verified Specialist Contributor badge and dedicated Specialist Workspace inside your Student Portal.</li>
              <li>Editorial attribution on published financial dictionary entries.</li>
              <li>Build a documented portfolio of financial writing for academic and career profiles.</li>
              <li>Unlock exclusive Specialist Contributor achievements as your submissions are approved.</li>
            </ul>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <FileCheck2 className="h-5 w-5 text-[#00B8DB]" />
            <h2 className="mt-3 font-display text-lg font-bold text-[#0B2F61]">
              Contribution Guidelines & Application Process
            </h2>
            <ol className="mt-2 space-y-2 text-sm text-slate-700 list-decimal pl-5">
              <li>Submit original, textbook-accurate definitions with clear real-world examples.</li>
              <li>Apply using the form below (administrators review every application manually).</li>
              <li>Once approved, access the Specialist section inside your Student Portal to submit new terms.</li>
              <li>Every submitted term enters an admin editorial queue before appearing in the public dictionary.</li>
            </ol>
          </section>
        </div>

        {/* Application Form */}
        <section
          id="specialist-application-form"
          className="scroll-mt-24 rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
        >
          <div className="border-b border-slate-200 pb-4">
            <h2 className="font-display text-2xl font-bold text-[#0B2F61]">
              Apply to Become a CoinEdu Specialist
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              {user?.isSpecialist
                ? 'Your account already has active CoinEdu Specialist privileges. Visit your Student Portal to submit new financial terms.'
                : 'Applications are reviewed by CoinEdu administrators. Use the same email as your CoinEdu student account so approval unlocks your Specialist Workspace automatically.'}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div
              role="status"
              className="mt-4 flex items-center gap-2 rounded-lg border border-[#00B8DB] bg-[#E6F8FC] px-4 py-3 text-xs font-semibold text-[#0B2F61]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#00B8DB]" />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleApply} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="sp-fullname" className="block text-xs font-semibold text-black">
                  Full Name *
                </label>
                <input
                  id="sp-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="sp-email" className="block text-xs font-semibold text-black">
                  Email Address *
                </label>
                <input
                  id="sp-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your.email@college.edu"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="sp-college" className="block text-xs font-semibold text-black">
                  College / University / Institution
                </label>
                <input
                  id="sp-college"
                  type="text"
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                  placeholder="e.g., SRCC, Christ University, ICAI..."
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="sp-course" className="block text-xs font-semibold text-black">
                  Course / Programme *
                </label>
                <input
                  id="sp-course"
                  type="text"
                  required
                  value={courseOfStudy}
                  onChange={(e) => setCourseOfStudy(e.target.value)}
                  placeholder="e.g., B.Com ACCA, CA Inter, MBA Finance"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="sp-qual" className="block text-xs font-semibold text-black">
                  Finance Qualifications & Focus Areas
                </label>
                <input
                  id="sp-qual"
                  type="text"
                  value={qualifications}
                  onChange={(e) => setQualifications(e.target.value)}
                  placeholder="e.g., Financial Reporting, Corporate Valuation, Taxation"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="sp-topic" className="block text-xs font-semibold text-black">
                  Sample Financial Term You Would Like to Write
                </label>
                <input
                  id="sp-topic"
                  type="text"
                  value={sampleTermTopic}
                  onChange={(e) => setSampleTermTopic(e.target.value)}
                  placeholder="e.g., Deferred Tax Liability, Credit Default Swap"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="sp-motivation" className="block text-xs font-semibold text-black">
                Why do you want to contribute as a CoinEdu Specialist? *
              </label>
              <textarea
                id="sp-motivation"
                rows={4}
                required
                value={motivation}
                onChange={(e) => setMotivation(e.target.value)}
                placeholder="Tell us about your finance background and how you aim to simplify complex financial terms for students..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-black focus:border-[#00B8DB] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-[#00B8DB] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#009AB8] disabled:opacity-60 cursor-pointer"
            >
              <span>{submitting ? 'Submitting Application...' : 'Apply Now'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
