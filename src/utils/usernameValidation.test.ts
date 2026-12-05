import test from 'node:test';
import assert from 'node:assert/strict';
import { validateUsername } from './usernameValidation';

test('validateUsername accepts valid alphanumeric and underscore usernames and normalizes case', () => {
  const res = validateUsername('  @Aarav_Fin24  ');
  assert.equal(res.valid, true);
  assert.equal(res.normalized, 'aarav_fin24');
  assert.equal(res.error, null);
});

test('validateUsername rejects too short, too long, invalid characters, and reserved names', () => {
  assert.equal(validateUsername('ab').valid, false);
  assert.equal(validateUsername('a'.repeat(25)).valid, false);
  assert.equal(validateUsername('bad-name').valid, false);
  assert.equal(validateUsername('_leading').valid, false);
  assert.equal(validateUsername('trailing_').valid, false);
  assert.equal(validateUsername('double__under').valid, false);
  assert.equal(validateUsername('admin').valid, false);
  assert.equal(validateUsername('coinedu').valid, false);
});
