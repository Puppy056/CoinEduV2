const RESERVED_USERNAMES = new Set([
  'admin',
  'administrator',
  'superadmin',
  'coinedu',
  'support',
  'help',
  'system',
  'moderator',
  'staff',
  'root',
  'official',
  'security',
  'login',
  'register',
  'student',
  'api',
]);

export interface UsernameValidationResult {
  valid: boolean;
  normalized: string;
  error: string | null;
}

export function normalizeUsername(rawInput: unknown): string {
  if (typeof rawInput !== 'string') return '';
  return rawInput.trim().replace(/^@+/, '').toLowerCase();
}

/**
 * Normalizes and validates a CoinEdu public username.
 * Allowed: 3-24 lowercase letters, numbers, and underscores; must start with a letter or number.
 */
export function validateUsername(rawInput: unknown): UsernameValidationResult {
  if (typeof rawInput !== 'string') {
    return {
      valid: false,
      normalized: '',
      error: 'Username is required.',
    };
  }

  const trimmed = normalizeUsername(rawInput);

  if (trimmed.length < 3) {
    return {
      valid: false,
      normalized: trimmed,
      error: 'Username must be at least 3 characters long.',
    };
  }

  if (trimmed.length > 24) {
    return {
      valid: false,
      normalized: trimmed,
      error: 'Username must be 24 characters or fewer.',
    };
  }

  if (!/^[a-z0-9][a-z0-9_]*$/.test(trimmed)) {
    return {
      valid: false,
      normalized: trimmed,
      error: 'Username may only contain letters, numbers, and underscores, and must start with a letter or number.',
    };
  }

  if (trimmed.includes('__')) {
    return {
      valid: false,
      normalized: trimmed,
      error: 'Username cannot contain consecutive underscores.',
    };
  }

  if (trimmed.endsWith('_')) {
    return {
      valid: false,
      normalized: trimmed,
      error: 'Username cannot end with an underscore.',
    };
  }

  if (RESERVED_USERNAMES.has(trimmed)) {
    return {
      valid: false,
      normalized: trimmed,
      error: 'This username is reserved. Please choose another one.',
    };
  }

  return {
    valid: true,
    normalized: trimmed,
    error: null,
  };
}
