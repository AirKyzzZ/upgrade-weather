import type { CATEGORIES, Outcome } from './schemas';

export const CATEGORY_LABELS: Record<(typeof CATEGORIES)[number], string> = {
  virtualization: 'Virtualization',
  database: 'Databases',
  orchestration: 'Orchestration',
  'self-hosted': 'Self-hosted',
  os: 'Operating systems',
  other: 'Other',
};

export const OUTCOME_LABELS: Record<Outcome, string> = {
  smooth: 'Smooth',
  minor: 'Minor issues',
  broken: 'Broken',
  'rolled-back': 'Rolled back',
};

export function href(path = '/'): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

export function formatMinutes(minutes: number | null): string {
  if (minutes === null) return '–';
  const rounded = Math.round(minutes);
  if (rounded < 60) return `${rounded} min`;
  const hours = Math.floor(rounded / 60);
  const rest = rounded % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${String(rest).padStart(2, '0')}`;
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export function formatPercent(share: number): string {
  return `${Math.round(share * 100)}%`;
}

export function compareVersions(a: string, b: string): number {
  const left = a.split(/[.-]/);
  const right = b.split(/[.-]/);
  for (let i = 0; i < Math.max(left.length, right.length); i += 1) {
    const diff = (Number.parseInt(left[i] ?? '0', 10) || 0) - (Number.parseInt(right[i] ?? '0', 10) || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}
