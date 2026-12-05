export interface ParsedDatabaseUrlConfig {
  enabled: boolean;
  connectionString: string;
  useSsl: boolean;
  redactedLabel: string;
}

/**
 * Parses and validates DATABASE_URL from process.env.
 * Rejects empty strings, placeholder templates, or non-PostgreSQL protocols,
 * and returns a redacted host/database label safe for server logs.
 */
export function resolveDatabaseUrlConfig(
  rawUrl: string | undefined,
  sslEnvFlag?: string
): ParsedDatabaseUrlConfig {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) {
    return {
      enabled: false,
      connectionString: '',
      useSsl: false,
      redactedLabel: 'unconfigured',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      enabled: false,
      connectionString: '',
      useSsl: false,
      redactedLabel: 'invalid-url',
    };
  }

  if (parsed.protocol !== 'postgres:' && parsed.protocol !== 'postgresql:') {
    return {
      enabled: false,
      connectionString: '',
      useSsl: false,
      redactedLabel: 'unsupported-protocol',
    };
  }

  const sslMode = parsed.searchParams.get('sslmode')?.toLowerCase();
  const sslQueryFlag = parsed.searchParams.get('ssl')?.toLowerCase();
  const normalizedEnvSsl = sslEnvFlag?.trim().toLowerCase();

  let useSsl = false;
  if (normalizedEnvSsl === 'true' || normalizedEnvSsl === '1') {
    useSsl = true;
  } else if (normalizedEnvSsl === 'false' || normalizedEnvSsl === '0') {
    useSsl = false;
  } else if (sslMode === 'disable' || sslQueryFlag === 'false' || sslQueryFlag === '0') {
    useSsl = false;
  } else if (
    sslQueryFlag === 'true' ||
    sslQueryFlag === '1' ||
    sslMode === 'require' ||
    sslMode === 'verify-full' ||
    sslMode === 'verify-ca'
  ) {
    useSsl = true;
  }

  const host = parsed.hostname || 'localhost';
  const port = parsed.port || '5432';
  const dbName = parsed.pathname.replace(/^\//, '') || 'postgres';

  return {
    enabled: true,
    connectionString: trimmed,
    useSsl,
    redactedLabel: `${host}:${port}/${dbName}`,
  };
}
