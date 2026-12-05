import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, Calculator, Home } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="min-h-[75vh] bg-slate-50 flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 sm:p-10 text-center shadow-xs">
        <div className="mx-auto flex justify-center">
          <BrandLogo size="md" />
        </div>
        <p className="mt-5 font-mono text-xs font-bold tracking-widest text-cyan-700">
          ERROR 404
        </p>
        <h1 className="mt-2 font-display text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
          Page Not Found
        </h1>
        <p className="mt-3 text-sm text-slate-600 leading-relaxed">
          The CoinEdu page you are looking for does not exist or may have moved. Choose a destination below to continue learning.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A1124] px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
          >
            <Home className="h-3.5 w-3.5" />
            <span>Back to Home</span>
          </Link>
          <Link
            to="/courses"
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-5 py-2.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition-colors"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Browse Courses</span>
          </Link>
          <Link
            to="/tools"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
          >
            <Calculator className="h-3.5 w-3.5" />
            <span>Financial Tools</span>
          </Link>
        </div>

        <div className="mt-6 border-t border-slate-100 pt-4">
          <Link
            to="/resources"
            className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Explore Articles & Financial Glossary</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
