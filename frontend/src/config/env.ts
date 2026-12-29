export const env = {
  apiBaseUrl: (
    process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
  ).replace(/\/+$/, ''),
  internalApiBaseUrl: (
    process.env.INTERNAL_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'http://localhost:8000'
  ).replace(/\/+$/, ''),
} as const;

export const AUTH_COOKIE_NAME = 'access_token';
