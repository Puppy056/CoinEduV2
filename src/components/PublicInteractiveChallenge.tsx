import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, XCircle, ArrowRight, RotateCcw, Coins, Sparkles } from 'lucide-react';
import {
  PUBLIC_CHALLENGES,
  evaluatePublicChallenge,
  type PublicChallengeEvaluation,
} from '../utils/publicChallenges';
import { playSoundEffect } from '../utils/soundEffects';
import { SectionScroller } from './SectionScroller';

interface PublicInteractiveChallengeProps {
  isLoggedIn?: boolean;
}

export const PublicInteractiveChallenge: React.FC<PublicInteractiveChallengeProps> = ({
  isLoggedIn = false,
}) => {
  const [challengeIndex, setChallengeIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [result, setResult] = useState<PublicChallengeEvaluation | null>(null);

  const challenge = PUBLIC_CHALLENGES[challengeIndex];

  const handleSelectOption = (optionIdx: number) => {
    if (result) return;
    setSelectedIndex(optionIdx);
    const evaluation = evaluatePublicChallenge(challenge.id, optionIdx);
    setResult(evaluation);
    // Sound ONLY plays on deliberate visitor interaction (zero autoplay on public pages)
    if (evaluation.valid) {
      playSoundEffect(evaluation.isCorrect ? 'correct' : 'incorrect');
    }
  };

  const handleSwitchChallenge = (nextIdx: number) => {
    setChallengeIndex(nextIdx);
    setSelectedIndex(null);
    setResult(null);
  };

  const handleSwitchById = (nextId: string) => {
    const idx = PUBLIC_CHALLENGES.findIndex((item) => item.id === nextId);
    if (idx >= 0) {
      handleSwitchChallenge(idx);
    }
  };

  const handleNextChallenge = () => {
    handleSwitchChallenge((challengeIndex + 1) % PUBLIC_CHALLENGES.length);
  };

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 lg:p-10 shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-5">
        <h3 className="font-display text-2xl sm:text-3xl font-black tracking-tight text-slate-900 text-balance">
          {challenge.title}
        </h3>

        <SectionScroller
          items={PUBLIC_CHALLENGES.map((item, idx) => ({
            id: item.id,
            label: `Challenge ${idx + 1} of ${PUBLIC_CHALLENGES.length}`,
          }))}
          activeId={challenge.id}
          onChange={handleSwitchById}
          prevAriaLabel="Previous challenge"
          nextAriaLabel="Next challenge"
          className="sm:max-w-[230px]"
        />
      </div>

      {/* Scenario Prompt */}
      <p className="mt-6 text-base sm:text-lg leading-relaxed text-slate-700 font-medium">
        {challenge.scenario}
      </p>

      {/* Interactive Options */}
      <div className="mt-6 space-y-3" role="group" aria-label="Answer choices">
        {challenge.options.map((opt, idx) => {
          const isSelected = selectedIndex === idx;
          const isCorrectOption = result && idx === result.correctIndex;
          const isWrongSelection = result && isSelected && !result.isCorrect;

          let optionStyle =
            'border-slate-200 bg-slate-50/70 hover:border-cyan-400 hover:bg-cyan-50/40 text-slate-800';
          if (isCorrectOption) {
            optionStyle = 'border-emerald-500 bg-emerald-50 text-emerald-950';
          } else if (isWrongSelection) {
            optionStyle = 'border-rose-400 bg-rose-50 text-rose-950';
          } else if (result) {
            optionStyle = 'border-slate-200 bg-white text-slate-500 opacity-75';
          }

          return (
            <button
              key={opt.label}
              type="button"
              disabled={Boolean(result)}
              onClick={() => handleSelectOption(idx)}
              className={`flex w-full items-start gap-3.5 rounded-2xl border p-4 text-left transition-all ${
                result ? 'cursor-default' : 'cursor-pointer active:scale-[0.99]'
              } ${optionStyle}`}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                  isCorrectOption
                    ? 'bg-emerald-600 text-white'
                    : isWrongSelection
                      ? 'bg-rose-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-700'
                }`}
              >
                {opt.label}
              </span>
              <span className="flex-1 text-sm sm:text-base font-medium leading-snug pt-0.5">
                {opt.text}
              </span>
              {isCorrectOption && (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" aria-hidden="true" />
              )}
              {isWrongSelection && (
                <XCircle className="h-5 w-5 shrink-0 text-rose-600 mt-0.5" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {/* Instant Feedback Panel */}
      {result && result.valid ? (
        <div
          role="status"
          aria-live="polite"
          className={`mt-6 rounded-2xl border p-5 sm:p-6 ${
            result.isCorrect
              ? 'border-emerald-200 bg-emerald-50/70'
              : 'border-amber-200 bg-amber-50/70'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {result.isCorrect ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              ) : (
                <Sparkles className="h-5 w-5 text-amber-600" />
              )}
              <p className="font-display text-base font-bold text-slate-900">
                {result.isCorrect ? 'Spot on — you beat the bank.' : 'Not quite — here is the catch.'}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
              <Coins className="h-3.5 w-3.5 text-amber-500" />
              {result.rewardPreview}
            </span>
          </div>

          <p className="mt-2.5 text-sm leading-relaxed text-slate-700">{result.explanation}</p>
          <p className="mt-3 text-xs font-semibold text-slate-900">
            Key rule: <span className="font-medium text-slate-700">{result.takeaway}</span>
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleNextChallenge}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Try Next Challenge</span>
            </button>
            <Link
              to={isLoggedIn ? '/student?tab=play' : '/register'}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0A1124] px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
            >
              <span>{isLoggedIn ? 'Play Daily Challenges' : 'Keep Playing Free'}</span>
              <ArrowRight className="h-3.5 w-3.5 text-cyan-400" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-5 flex items-center justify-between text-xs text-slate-500">
          <span>Pick an answer above to see the explanation immediately.</span>
          <span className="hidden sm:inline font-medium text-slate-400">
            Challenge {challengeIndex + 1} of {PUBLIC_CHALLENGES.length}
          </span>
        </div>
      )}
    </div>
  );
};
