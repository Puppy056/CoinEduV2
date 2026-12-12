import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, XCircle, ArrowRight, RotateCcw } from 'lucide-react';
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
    <div className="rounded-2xl border border-[#E6E3DC] bg-white p-6 sm:p-8 lg:p-9">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[#EFECE6] pb-5">
        <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#15131B] text-balance">
          {challenge.title}
        </h3>

        <SectionScroller
          items={PUBLIC_CHALLENGES.map((item, idx) => ({
            id: item.id,
            label: `Question ${idx + 1} of ${PUBLIC_CHALLENGES.length}`,
          }))}
          activeId={challenge.id}
          onChange={handleSwitchById}
          prevAriaLabel="Previous challenge"
          nextAriaLabel="Next challenge"
          variant="light"
          className="sm:max-w-[235px]"
        />
      </div>

      {/* Scenario Prompt */}
      <p className="mt-6 text-base sm:text-[1.0625rem] leading-relaxed text-[#2D2A38]">
        {challenge.scenario}
      </p>

      {/* Interactive Options */}
      <div className="mt-6 divide-y divide-[#EFECE6] border-y border-[#EFECE6]" role="group" aria-label="Answer choices">
        {challenge.options.map((opt, idx) => {
          const isSelected = selectedIndex === idx;
          const isCorrectOption = result && idx === result.correctIndex;
          const isWrongSelection = result && isSelected && !result.isCorrect;

          let rowStyle =
            'bg-white hover:bg-[#FAF9F6] text-[#15131B]';
          if (isCorrectOption) {
            rowStyle = 'bg-emerald-50/70 text-emerald-950';
          } else if (isWrongSelection) {
            rowStyle = 'bg-rose-50/70 text-rose-950';
          } else if (result) {
            rowStyle = 'bg-white text-[#7A7587]';
          }

          return (
            <button
              key={opt.label}
              type="button"
              disabled={Boolean(result)}
              onClick={() => handleSelectOption(idx)}
              className={`flex w-full items-start gap-4 px-3 py-4 text-left transition-colors ${
                result ? 'cursor-default' : 'cursor-pointer'
              } ${rowStyle}`}
            >
              <span
                className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-semibold font-mono ${
                  isCorrectOption
                    ? 'bg-emerald-700 text-white'
                    : isWrongSelection
                      ? 'bg-rose-700 text-white'
                      : 'border border-[#DDD9D0] bg-[#FAF9F6] text-[#474454]'
                }`}
              >
                {opt.label}
              </span>
              <span className="flex-1 text-[15px] sm:text-base font-medium leading-snug pt-0.5">
                {opt.text}
              </span>
              {isCorrectOption && (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700 mt-0.5" aria-hidden="true" />
              )}
              {isWrongSelection && (
                <XCircle className="h-5 w-5 shrink-0 text-rose-700 mt-0.5" aria-hidden="true" />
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
          className="mt-6 space-y-3 rounded-xl bg-[#FAF9F6] border border-[#E6E3DC] p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-base font-semibold text-[#15131B]">
              {result.isCorrect ? 'Spot on.' : 'Not quite — here is why.'}
            </p>
            <span className="font-mono text-xs font-medium text-[#6D28D9]">
              {result.rewardPreview}
            </span>
          </div>

          <p className="text-[15px] leading-relaxed text-[#474454]">{result.explanation}</p>
          <p className="text-sm text-[#15131B]">
            <span className="font-semibold">Key takeaway:</span>{' '}
            <span className="text-[#474454]">{result.takeaway}</span>
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleNextChallenge}
              className="inline-flex items-center gap-2 rounded-lg border border-[#DDD9D0] bg-white px-4 py-2 text-sm font-medium text-[#15131B] hover:border-[#15131B]/40 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Try another question</span>
            </button>
            <Link
              to={isLoggedIn ? '/student?tab=play' : '/register'}
              className="inline-flex items-center gap-2 rounded-lg bg-[#15131B] px-4 py-2 text-sm font-medium text-white hover:bg-[#2A2635] transition-colors"
            >
              <span>{isLoggedIn ? 'Open daily challenges' : 'Keep practicing free'}</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#C4B5FD]" />
            </Link>
          </div>
        </div>
      ) : (
        <p className="mt-5 text-sm text-[#6E6A7C]">
          Choose an option to see the explanation right away.
        </p>
      )}
    </div>
  );
};
