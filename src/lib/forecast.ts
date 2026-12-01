import { OUTCOMES, type GotchaStatus, type Outcome } from './schemas';

export type Weather = 'sunny' | 'partly-cloudy' | 'stormy' | 'unknown';

export interface ForecastReport {
  outcome: Outcome;
  time_spent_minutes: number;
  gotchas?: { id: string; title: string; fix?: string }[];
}

export interface KnownGotcha {
  id: string;
  title: string;
  status: GotchaStatus;
  fixed_in?: string | null;
  me_too: number;
  issue?: number;
}

export interface GotchaForecast {
  id: string;
  title: string;
  mentions: number;
  meToo: number;
  status: GotchaStatus | 'new';
  fixedIn?: string;
  issue?: number;
  fix?: string;
}

export interface Forecast {
  total: number;
  counts: Record<Outcome, number>;
  shares: Record<Outcome, number>;
  weather: Weather;
  medianMinutes: number | null;
  gotchas: GotchaForecast[];
}

export const WEATHER_LABELS: Record<Weather, string> = {
  sunny: 'Sunny',
  'partly-cloudy': 'Partly cloudy',
  stormy: 'Stormy',
  unknown: 'No data yet',
};

export const WEATHER_BLURBS: Record<Weather, string> = {
  sunny: 'Most people upgraded without trouble.',
  'partly-cloudy': 'Expect a few manual fixes along the way.',
  stormy: 'A worrying share of upgrades broke or were rolled back.',
  unknown: 'Nobody has reported this upgrade yet.',
};

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle];
}

export function weatherFor(counts: Record<Outcome, number>): Weather {
  const total = OUTCOMES.reduce((sum, outcome) => sum + counts[outcome], 0);
  if (total === 0) return 'unknown';
  const troubled = (counts.broken + counts['rolled-back']) / total;
  if (troubled >= 1 / 3) return 'stormy';
  if (counts.smooth / total >= 0.6 && troubled < 0.2) return 'sunny';
  return 'partly-cloudy';
}

function gotchaForecasts(reports: ForecastReport[], known: KnownGotcha[]): GotchaForecast[] {
  const byId = new Map<string, GotchaForecast>();
  for (const gotcha of known) {
    byId.set(gotcha.id, {
      id: gotcha.id,
      title: gotcha.title,
      mentions: 0,
      meToo: gotcha.me_too,
      status: gotcha.status,
      fixedIn: gotcha.fixed_in ?? undefined,
      issue: gotcha.issue,
    });
  }
  for (const report of reports) {
    for (const mention of report.gotchas ?? []) {
      const entry = byId.get(mention.id) ?? { id: mention.id, title: mention.title, mentions: 0, meToo: 0, status: 'new' };
      entry.mentions += 1;
      entry.fix ??= mention.fix;
      byId.set(mention.id, entry);
    }
  }
  return [...byId.values()].sort(
    (a, b) => b.mentions + b.meToo - (a.mentions + a.meToo) || a.title.localeCompare(b.title),
  );
}

export function forecast(reports: ForecastReport[], known: KnownGotcha[] = []): Forecast {
  const counts = Object.fromEntries(OUTCOMES.map((outcome) => [outcome, 0])) as Record<Outcome, number>;
  for (const report of reports) counts[report.outcome] += 1;
  const total = reports.length;
  const shares = Object.fromEntries(
    OUTCOMES.map((outcome) => [outcome, total === 0 ? 0 : counts[outcome] / total]),
  ) as Record<Outcome, number>;
  return {
    total,
    counts,
    shares,
    weather: weatherFor(counts),
    medianMinutes: median(reports.map((report) => report.time_spent_minutes)),
    gotchas: gotchaForecasts(reports, known),
  };
}
