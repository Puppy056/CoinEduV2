import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createEmptyGamificationRecord,
  getDailyChallengeForDate,
  recordLearningActivity,
  getEffectiveStreak,
  completeDailyChallengeRecord,
  completePlayChallengeRecord,
  computeTotalCoins,
  computeLevelInfo,
  computeStudentAchievements,
} from './studentGamification';

describe('studentGamification pure logic', () => {
  it('selects a deterministic daily challenge per calendar date', () => {
    const dayA = getDailyChallengeForDate(new Date(2026, 4, 10));
    const dayASame = getDailyChallengeForDate(new Date(2026, 4, 10));
    const dayB = getDailyChallengeForDate(new Date(2026, 4, 11));
    assert.equal(dayA.id, dayASame.id);
    assert.notEqual(dayA.id, dayB.id);
  });

  it('tracks consecutive-day streaks cleanly and resets gently after missed days', () => {
    const base = createEmptyGamificationRecord();
    const d1 = new Date(2026, 4, 10);
    const d2 = new Date(2026, 4, 11);
    const d4 = new Date(2026, 4, 13);

    const step1 = recordLearningActivity(base, d1);
    assert.equal(step1.next.currentStreak, 1);
    assert.equal(step1.streakIncreased, true);

    // Same day again does not double increment
    const step1Again = recordLearningActivity(step1.next, d1);
    assert.equal(step1Again.next.currentStreak, 1);
    assert.equal(step1Again.streakIncreased, false);

    // Consecutive day increments
    const step2 = recordLearningActivity(step1.next, d2);
    assert.equal(step2.next.currentStreak, 2);
    assert.equal(step2.next.longestStreak, 2);
    assert.equal(getEffectiveStreak(step2.next, d2), 2);

    // Skipping a day resets display streak gently without losing longestStreak
    assert.equal(getEffectiveStreak(step2.next, d4), 0);
    const step4 = recordLearningActivity(step2.next, d4);
    assert.equal(step4.next.currentStreak, 1);
    assert.equal(step4.next.longestStreak, 2);
  });

  it('prevents duplicate Coin awards for completing the same daily or play challenge twice', () => {
    const base = createEmptyGamificationRecord();
    const day = new Date(2026, 4, 10);

    const firstDaily = completeDailyChallengeRecord(base, 25, day);
    assert.equal(firstDaily.newlyCompleted, true);
    assert.equal(firstDaily.next.bonusCoins, 25);

    const repeatDaily = completeDailyChallengeRecord(firstDaily.next, 25, day);
    assert.equal(repeatDaily.newlyCompleted, false);
    assert.equal(repeatDaily.next.bonusCoins, 25);

    const firstPlay = completePlayChallengeRecord(firstDaily.next, 'play_scam_radar', 35, day);
    assert.equal(firstPlay.newlyCompleted, true);
    assert.equal(firstPlay.next.bonusCoins, 60);

    const repeatPlay = completePlayChallengeRecord(firstPlay.next, 'play_scam_radar', 35, day);
    assert.equal(repeatPlay.newlyCompleted, false);
    assert.equal(repeatPlay.next.bonusCoins, 60);
  });

  it('computes Coins, levels, and achievements accurately from real progress', () => {
    let record = createEmptyGamificationRecord();
    record = completeDailyChallengeRecord(record, 25, new Date(2026, 4, 10)).next;
    record = completePlayChallengeRecord(record, 'play_scam_radar', 35, new Date(2026, 4, 10)).next;

    const metrics = {
      completedLessonsCount: 4, // 60
      completedCoursesCount: 1, // 100
      enrolledCoursesCount: 2,
      passedQuizzesCount: 1, // 40
      totalQuizAttempts: 1,
      bestQuizScore: 90,
    };

    const coins = computeTotalCoins(metrics, record);
    assert.equal(coins, 60 + 100 + 40 + 60);

    const level = computeLevelInfo(coins);
    assert.equal(level.level, 3);
    assert.equal(level.title, 'Budget Builder');

    const achievements = computeStudentAchievements(metrics, record);
    const unlockedIds = achievements.filter((a) => a.unlocked).map((a) => a.id);
    assert.ok(unlockedIds.includes('first_lesson'));
    assert.ok(unlockedIds.includes('daily_challenger'));
    assert.ok(unlockedIds.includes('quiz_ace'));
    assert.ok(unlockedIds.includes('scam_shield'));
    assert.ok(unlockedIds.includes('coin_collector'));
    assert.ok(unlockedIds.includes('course_finisher'));
  });
});
