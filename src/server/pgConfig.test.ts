import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveDatabaseUrlConfig } from './pgConfig';

test('resolveDatabaseUrlConfig disables PostgreSQL when DATABASE_URL is empty or invalid', () => {
  assert.equal(resolveDatabaseUrlConfig(undefined).enabled, false);
  assert.equal(resolveDatabaseUrlConfig('').enabled, false);
  assert.equal(resolveDatabaseUrlConfig('not-a-valid-url').enabled, false);
  assert.equal(resolveDatabaseUrlConfig('mysql://user:pass@localhost:3306/db').enabled, false);
});

test('resolveDatabaseUrlConfig parses valid PostgreSQL DATABASE_URL and redacts credentials', () => {
  const cfg = resolveDatabaseUrlConfig(
    'postgresql://coinedu_user:SuperSecretPass@db.coinedu.in:5432/coinedu_db?schema=public'
  );
  assert.equal(cfg.enabled, true);
  assert.equal(cfg.useSsl, false);
  assert.equal(cfg.redactedLabel, 'db.coinedu.in:5432/coinedu_db');
  assert.ok(!cfg.redactedLabel.includes('SuperSecretPass'));
  assert.ok(!cfg.redactedLabel.includes('coinedu_user'));
});

test('resolveDatabaseUrlConfig enables SSL when sslmode=require or DATABASE_SSL=true', () => {
  const fromQuery = resolveDatabaseUrlConfig(
    'postgres://user:pass@host.example.com:5432/mydb?sslmode=require'
  );
  assert.equal(fromQuery.enabled, true);
  assert.equal(fromQuery.useSsl, true);

  const fromEnv = resolveDatabaseUrlConfig(
    'postgresql://user:pass@host.example.com:5432/mydb',
    'true'
  );
  assert.equal(fromEnv.enabled, true);
  assert.equal(fromEnv.useSsl, true);

  const fromSslParam = resolveDatabaseUrlConfig(
    'postgresql://user:pass@host.example.com:5432/mydb?ssl=true'
  );
  assert.equal(fromSslParam.enabled, true);
  assert.equal(fromSslParam.useSsl, true);
});

test('resolveDatabaseUrlConfig respects explicit disable flags and preserves DATABASE_URL verbatim', () => {
  const raw = 'postgresql://user:pass@localhost:5432/coinedu_db?schema=public&sslmode=disable';
  const cfg = resolveDatabaseUrlConfig(raw);
  assert.equal(cfg.enabled, true);
  assert.equal(cfg.useSsl, false);
  assert.equal(cfg.connectionString, raw);

  const overrideOff = resolveDatabaseUrlConfig(
    'postgresql://user:pass@localhost:5432/coinedu_db?sslmode=require',
    'false'
  );
  assert.equal(overrideOff.useSsl, false);
});

