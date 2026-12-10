import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SOUND_SETTINGS,
  clampVolume,
  normalizeSoundSettings,
  isRouteMusicEligible,
} from './soundEffects';

describe('soundEffects pure preferences & route eligibility', () => {
  it('defaults background music strictly to OFF while SFX is ON', () => {
    assert.equal(DEFAULT_SOUND_SETTINGS.musicEnabled, false);
    assert.equal(DEFAULT_SOUND_SETTINGS.sfxEnabled, true);
    assert.equal(DEFAULT_SOUND_SETTINGS.mutedAll, false);
  });

  it('clamps volume values safely between 0 and 1', () => {
    assert.equal(clampVolume(-0.4, 0.5), 0);
    assert.equal(clampVolume(1.8, 0.5), 1);
    assert.equal(clampVolume(Number.NaN, 0.5), 0.5);
    assert.equal(clampVolume(0.654, 0.5), 0.65);
  });

  it('normalizes partial or invalid settings objects safely', () => {
    const normalized = normalizeSoundSettings({
      musicEnabled: true,
      sfxVolume: 2,
      musicVolume: -1,
    });
    assert.equal(normalized.musicEnabled, true);
    assert.equal(normalized.sfxEnabled, true);
    assert.equal(normalized.sfxVolume, 1);
    assert.equal(normalized.musicVolume, 0);
    assert.equal(normalized.mutedAll, false);
  });

  it('restricts background music strictly to student learning/play routes', () => {
    // Allowed routes for authenticated student users
    assert.equal(isRouteMusicEligible('/student', true), true);
    assert.equal(isRouteMusicEligible('/student/courses/course_personal_finance', true), true);

    // Forbidden sensitive, admin, settings, auth, and unauthenticated routes
    assert.equal(isRouteMusicEligible('/student', false), false);
    assert.equal(isRouteMusicEligible('/admin', true), false);
    assert.equal(isRouteMusicEligible('/admin/bootstrap', true), false);
    assert.equal(isRouteMusicEligible('/settings', true), false);
    assert.equal(isRouteMusicEligible('/login', true), false);
    assert.equal(isRouteMusicEligible('/register', true), false);
    assert.equal(isRouteMusicEligible('/forgot-password', true), false);
    assert.equal(isRouteMusicEligible('/reset-password', true), false);
    assert.equal(isRouteMusicEligible('/', true), false);
  });
});
