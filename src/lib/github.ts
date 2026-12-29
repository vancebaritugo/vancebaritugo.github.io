/**
 * Reads .cache/github.json (written by scripts/fetch-github.mjs) at build time
 * and derives what the Activity section and `gh stats` show. Returns null when
 * there is no data, and the section is left out.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

type Raw = {
  login: string;
  sample: boolean;
  generatedAt: string;
  privateCount: number;
  days: { date: string; count: number; level: number }[];
  languages: Record<string, number>;
  pushes: { repo: string; message: string; date: string; commits: number | null }[];
};

export type Cell = { level: number; count: number; date: Date; title: string } | null;

export type GitHubActivity = {
  login: string;
  sample: boolean;
  total: number;
  privateCount: number;
  /** Columns of 7 days, Sunday first; null pads the first week. */
  weeks: Cell[][];
  /** Month labels and the week column each starts at. */
  months: { label: string; col: number }[];
  longest: number;
  current: number;
  busiest: string;
  /** Contributions per week for the last 14 weeks, oldest first. */
  recentWeeks: number[];
  languages: { name: string; pct: number }[];
  pushes: { repo: string; message: string; date: string; commits: number | null }[];
};

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const toDate = (iso: string) => new Date(iso.slice(0, 10) + 'T00:00:00Z');
const fmt = (d: Date, opts: Intl.DateTimeFormatOptions) =>
  d.toLocaleDateString('en-US', { timeZone: 'UTC', ...opts });

export function loadGitHub(): GitHubActivity | null {
  const file = join(process.cwd(), '.cache', 'github.json');
  if (!existsSync(file)) return null;
  let raw: Raw;
  try {
    raw = JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
  if (!raw.days?.length) return null;
  const days = [...raw.days].sort((a, b) => a.date.localeCompare(b.date));

  // Calendar columns, Sunday first, like GitHub's.
  const weeks: Cell[][] = [];
  let col: Cell[] = Array.from({ length: toDate(days[0].date).getUTCDay() }, () => null);
  for (const d of days) {
    const date = toDate(d.date);
    const n = d.count;
    col.push({
      level: Math.max(0, Math.min(4, d.level)),
      count: n,
      date,
      title: `${n === 0 ? 'No' : n} contribution${n === 1 ? '' : 's'} · ${fmt(date, { month: 'short', day: 'numeric' })}`,
    });
    if (col.length === 7) {
      weeks.push(col);
      col = [];
    }
  }
  if (col.length) weeks.push(col);

  // A label where the month changes, skipping one too close to the last.
  const months: { label: string; col: number }[] = [];
  weeks.forEach((w, i) => {
    const first = w.find((c) => c !== null);
    if (!first) return;
    const label = fmt(first.date, { month: 'short' });
    const last = months.at(-1);
    if (!last) months.push({ label, col: i });
    else if (last.label !== label) {
      if (i - last.col < 3) months.pop();
      months.push({ label, col: i });
    }
  });

  let longest = 0;
  let run = 0;
  for (const d of days) {
    run = d.count > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  // Today may not have started yet, so a gap today doesn't break the streak.
  let i = days.length - 1;
  if (days[i].count === 0) i--;
  let current = 0;
  for (; i >= 0 && days[i].count > 0; i--) current++;

  const byWeekday = Array(7).fill(0);
  for (const d of days) byWeekday[toDate(d.date).getUTCDay()] += d.count;
  const busiest = WEEKDAYS[byWeekday.indexOf(Math.max(...byWeekday))];

  const entries = Object.entries(raw.languages ?? {}).sort((a, b) => b[1] - a[1]);
  const sum = entries.reduce((n, [, b]) => n + b, 0) || 1;
  const top = entries.slice(0, 5).map(([name, b]) => ({ name, pct: Math.round((b / sum) * 100) }));
  const rest = 100 - top.reduce((n, l) => n + l.pct, 0);
  const languages = entries.length > 5 && rest > 0 ? [...top, { name: 'Other', pct: rest }] : top;

  return {
    login: raw.login,
    sample: Boolean(raw.sample),
    total: days.reduce((n, d) => n + d.count, 0),
    privateCount: raw.privateCount ?? 0,
    weeks,
    months,
    longest,
    current,
    busiest,
    recentWeeks: weeks.slice(-14).map((w) => w.reduce((n, c) => n + (c?.count ?? 0), 0)),
    languages,
    pushes: (raw.pushes ?? []).map((p) => ({
      ...p,
      date: fmt(new Date(p.date), { month: 'short', day: 'numeric' }),
    })),
  };
}

/** Computed once per build and shared by the section and the terminal. */
export const github = loadGitHub();
