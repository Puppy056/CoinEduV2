import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  hashPassword,
  verifyPassword,
  issueAuthToken,
  verifyAuthToken,
  revokeAuthToken,
  setTokenRevocationPersistence,
  generateSecureResetToken,
  hashResetToken,
  sanitizeInternalRedirect,
  validateSafeUrl,
  validateDataThumbnailOrUrl,
  validateProductionSecurityConfig,
} from './security.ts';

describe('CoinEdu Security Utilities', () => {
  it('hashes and verifies passwords with per-user salt', () => {
    const h1 = hashPassword('StrongPass!2026');
    const h2 = hashPassword('StrongPass!2026');
    assert.notEqual(h1, h2, 'Each password hash must use a unique random salt');
    assert.equal(verifyPassword('StrongPass!2026', h1), true);
    assert.equal(verifyPassword('WrongPass!2026', h1), false);
  });

  it('issues, verifies, and persistently revokes HMAC auth tokens', () => {
    const persisted = new Map<string, number>();
    setTokenRevocationPersistence({
      isRevoked: (sig: string) => {
        const exp = persisted.get(sig);
        return typeof exp === 'number' && exp > Date.now();
      },
      revoke: (sig: string, expiresAtIso: string) => {
        persisted.set(sig, new Date(expiresAtIso).getTime());
      },
    });

    const token = issueAuthToken('usr_test_1', 'learner@coinedu.in', 'STUDENT');

    const decoded = verifyAuthToken(token);
    assert.ok(decoded);
    assert.equal(decoded.sub, 'usr_test_1');
    assert.equal(decoded.role, 'STUDENT');

    revokeAuthToken(token);
    assert.equal(persisted.size, 1, 'Revoked signature must be recorded in persistent store');
    assert.equal(verifyAuthToken(token), null, 'Revoked token must be rejected');

    // Reset persistence hook cleanly for other tests
    setTokenRevocationPersistence(null);
  });

  it('generates high-entropy single-use reset tokens and deterministic SHA-256 hashes', () => {
    const r1 = generateSecureResetToken();
    const r2 = generateSecureResetToken();
    assert.notEqual(r1.rawToken, r2.rawToken);
    assert.ok(r1.rawToken.length >= 64);
    assert.equal(r1.tokenHash, hashResetToken(r1.rawToken));
    assert.notEqual(r1.tokenHash, r1.rawToken);
    assert.equal(r1.tokenHash.length, 64);
  });

  it('blocks protocol-relative, backslash, and external open redirects', () => {
    assert.equal(sanitizeInternalRedirect('/student/courses/crs_1'), '/student/courses/crs_1');
    assert.equal(sanitizeInternalRedirect('/courses?category=cat_1'), '/courses?category=cat_1');
    assert.equal(sanitizeInternalRedirect('//evil.example/phish', '/student'), '/student');
    assert.equal(sanitizeInternalRedirect('/\\evil.example', '/student'), '/student');
    assert.equal(sanitizeInternalRedirect('https://evil.example/login', '/student'), '/student');
    assert.equal(sanitizeInternalRedirect('javascript:alert(1)', '/student'), '/student');
    assert.equal(sanitizeInternalRedirect('', '/student'), '/student');
  });

  it('validates safe URLs and data thumbnails while rejecting javascript: and SVG data schemes', () => {
    assert.equal(validateSafeUrl('https://coinedu.in/guide'), 'https://coinedu.in/guide');
    assert.equal(validateSafeUrl('javascript:alert(1)'), '');
    assert.equal(validateSafeUrl('data:text/html,<script>alert(1)</script>'), '');
    assert.equal(
      validateDataThumbnailOrUrl('data:image/png;base64,iVBORw0KGgo='),
      'data:image/png;base64,iVBORw0KGgo='
    );
    assert.equal(validateDataThumbnailOrUrl('data:image/svg+xml;base64,PHN2Zz4='), '');
    assert.throws(() =>
      validateDataThumbnailOrUrl(`data:image/png;base64,${'A'.repeat(1_600_000)}`)
    );
  });

  it('requires SESSION_SECRET of at least 32 characters in production and never silently falls back', () => {
    assert.throws(
      () => validateProductionSecurityConfig({ NODE_ENV: 'production' }),
      /SESSION_SECRET is mandatory in production/i
    );
    assert.throws(
      () => validateProductionSecurityConfig({ NODE_ENV: 'production', SESSION_SECRET: 'short_secret_16c' }),
      /at least 32 characters/i
    );
    assert.doesNotThrow(() =>
      validateProductionSecurityConfig({
        NODE_ENV: 'production',
        SESSION_SECRET: 'production_secret_with_at_least_32_characters_ok',
      })
    );
    assert.doesNotThrow(() => validateProductionSecurityConfig({ NODE_ENV: 'development' }));
  });
});
