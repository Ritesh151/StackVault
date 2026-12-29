export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatLongDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
}

export function formatShortDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function isValidEmailFormat(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function sanitizeRedirectPath(path: string | null | undefined): string {
  if (!path) return '/dashboard';
  if (!path.startsWith('/') || path.startsWith('//') || path.startsWith('/login')) {
    return '/dashboard';
  }
  return path;
}

export function isSafeHttpUrl(value: string | null | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  return /^https?:\/\//i.test(trimmed);
}

export function normalizeHttpUrlInput(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const schemeMatch = /^([a-z][a-z0-9+.-]*):/i.exec(trimmed);
  if (schemeMatch) {
    const prefix = schemeMatch[1].toLowerCase();
    const afterColon = trimmed.slice(prefix.length + 1);
    const isHostPort = prefix === 'localhost' || /^\d+(?:\/|$)/.test(afterColon);
    if (!isHostPort) {
      return trimmed;
    }
  }
  const isLocalOrIp = /^(localhost|\d{1,3}(?:\.\d{1,3}){3})(?::\d+)?(\/|$)/i.test(
    trimmed
  );
  return `${isLocalOrIp ? 'http' : 'https'}://${trimmed}`;
}
