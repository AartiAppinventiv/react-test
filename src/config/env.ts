/**
 * Every environment-specific value is read here and nowhere else.
 * Switching from mocks to a real backend is a .env change, not a code change.
 */
export const env = {
  apiUrl: (import.meta.env.VITE_API_URL ?? '/api').replace(/\/$/, ''),
  useMocks: import.meta.env.VITE_USE_MOCKS !== 'false',
} as const
