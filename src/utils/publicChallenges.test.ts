import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  PUBLIC_TOPICS,
  PUBLIC_CHALLENGES,
  evaluatePublicChallenge,
  matchCourseToTopic,
  calculateMiniSip,
} from './publicChallenges.ts';

describe('publicChallenges', () => {
  it('defines 6 distinct public topics and 3 interactive challenges starting with Can you beat the bank?', () => {
    assert.equal(PUBLIC_TOPICS.length, 6);
    assert.equal(PUBLIC_CHALLENGES.length, 3);
    assert.equal(PUBLIC_CHALLENGES[0].title, 'Can you beat the bank?');
    assert.equal(new Set(PUBLIC_TOPICS.map((t) => t.id)).size, 6);
  });

  it('evaluates correct and incorrect challenge selections accurately', () => {
    const right = evaluatePublicChallenge('beat-the-bank', 1);
    assert.equal(right.valid, true);
    assert.equal(right.isCorrect, true);
    assert.equal(right.correctIndex, 1);
    assert.ok(right.explanation.includes('purchasing power'));

    const wrong = evaluatePublicChallenge('beat-the-bank', 0);
    assert.equal(wrong.valid, true);
    assert.equal(wrong.isCorrect, false);
    assert.equal(wrong.correctIndex, 1);

    const invalid = evaluatePublicChallenge('non-existent', 0);
    assert.equal(invalid.valid, false);
  });

  it('matches courses to topics using keywords and supports the all filter', () => {
    const course = {
      title: 'Personal Finance & UPI Banking Basics',
      category: 'Personal Finance',
      description: 'Learn how bank accounts and inflation work.',
    };
    assert.equal(matchCourseToTopic(course, 'all'), true);
    assert.equal(matchCourseToTopic(course, 'money-banking'), true);
    assert.equal(matchCourseToTopic(course, 'business-accounting'), false);
  });

  it('computes realistic mini SIP compounding values and handles 0% rate safely', () => {
    const zeroRate = calculateMiniSip(2000, 0, 5);
    assert.equal(zeroRate.invested, 120000);
    assert.equal(zeroRate.estimatedValue, 120000);
    assert.equal(zeroRate.gains, 0);

    const growth = calculateMiniSip(2000, 12, 10);
    assert.equal(growth.invested, 240000);
    assert.ok(growth.estimatedValue > 440000 && growth.estimatedValue < 480000);
    assert.equal(growth.gains, growth.estimatedValue - growth.invested);
  });
});
