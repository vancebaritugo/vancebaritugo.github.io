#!/usr/bin/env node
/**
 * Fetches GitHub activity for the Activity section and the terminal's
 * `gh stats`, and writes it to .cache/github.json for the build to read.
 *
 *   node scripts/fetch-github.mjs            real data (needs GITHUB_TOKEN or GH_TOKEN)
 *   node scripts/fetch-github.mjs --sample   made-up data, marked as sample, for local work
 *
 * It never fails the build. Without a token, or if GitHub errors, it keeps
 * whatever .cache/github.json already holds; with none, the section is left out.
 *
 * What it publishes, on purpose:
 * - The contribution calendar includes private work only as counts per day
 *   (and only if "Private contributions" is on in the GitHub profile).
 * - Languages and recent pushes come from public repositories only, minus the
 *   ones in HIDDEN_REPOS and forks.
 */
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const LOGIN = process.env.GITHUB_USER || 'vancebaritugo';
/** Public repositories to leave out of languages and recent pushes. */
const HIDDEN_REPOS = (process.env.GITHUB_HIDDEN_REPOS ?? 'config-tool')
  .split(',')
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);
const PUSHES = 4;

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(root, '.cache', 'github.json');

function write(data) {
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(data, null, 2) + '\n');
}

/* --------------------------------------------------------------- sample -- */

function sample() {
  const end = new Date();
  end.setUTCHours(0, 0, 0, 0);
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 364 - start.getUTCDay());
  const days = [];
  for (let d = new Date(start), i = 0; d <= end; d.setUTCDate(d.getUTCDate() + 1), i++) {
    const w = Math.floor(i / 7);
    const wd = d.getUTCDay();
    const s =
      Math.sin(w * 1.7 + wd * 0.9) + Math.sin(w * 0.31) * 0.8 + (wd === 0 || wd === 6 ? -0.9 : 0.4);
    const level = s < -0.6 ? 0 : s < 0.1 ? 1 : s < 0.7 ? 2 : s < 1.3 ? 3 : 4;
    days.push({ date: d.toISOString().slice(0, 10), count: [0, 2, 5, 9, 14][level], level });
  }
  const ago = (n) => new Date(Date.now() - n * 864e5).toISOString();
  return {
    login: LOGIN,
    sample: true,
    generatedAt: new Date().toISOString(),
    privateCount: 640,
    days,
    languages: {
      TypeScript: 410,
      JavaScript: 170,
      Python: 140,
      Scala: 90,
      Shell: 80,
      CSS: 60,
      HTML: 50,
    },
    pushes: [
      {
        repo: `${LOGIN}.github.io`,
        message: 'Add achievements, rebuilt for the new site',
        date: ago(0),
        commits: 3,
      },
      {
        repo: `${LOGIN}.github.io`,
        message: 'Make the palette and terminal Windows-friendly',
        date: ago(1),
        commits: 1,
      },
      {
        repo: `${LOGIN}.github.io`,
        message: 'Tone down the job-seeking signal',
        date: ago(2),
        commits: 2,
      },
      {
        repo: `${LOGIN}.github.io`,
        message: 'Rebuild the portfolio from scratch',
        date: ago(4),
        commits: 1,
      },
    ],
  };
}

/* ----------------------------------------------------------------- real -- */

const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
const headers = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'portfolio-build',
  'X-GitHub-Api-Version': '2022-11-28',
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
};

async function rest(path) {
  const res = await fetch(`https://api.github.com${path}`, { headers });
  if (!res.ok) throw new Error(`GET ${path}: ${res.status}`);
  return res.json();
}

async function graphql(query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.errors)
    throw new Error(`GraphQL: ${res.status} ${JSON.stringify(body.errors ?? '')}`);
  return body.data;
}

const LEVEL = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

/** First line only, trimmed, and never longer than a table cell. */
const tidy = (msg) => {
  const line = String(msg ?? '')
    .split('\n')[0]
    .trim();
  return line.length > 72 ? line.slice(0, 71) + '…' : line;
};

async function real() {
  const data = await graphql(
    `
      query ($login: String!) {
        user(login: $login) {
          contributionsCollection {
            restrictedContributionsCount
            contributionCalendar {
              weeks {
                contributionDays {
                  date
                  contributionCount
                  contributionLevel
                }
              }
            }
          }
        }
      }
    `,
    { login: LOGIN },
  );
  const cc = data.user.contributionsCollection;
  const days = cc.contributionCalendar.weeks.flatMap((w) =>
    w.contributionDays.map((d) => ({
      date: d.date,
      count: d.contributionCount,
      level: LEVEL[d.contributionLevel] ?? 0,
    })),
  );

  const repos = (await rest(`/users/${LOGIN}/repos?type=owner&per_page=100`)).filter(
    (r) => !r.fork && !r.archived && !HIDDEN_REPOS.includes(r.name.toLowerCase()),
  );
  const languages = {};
  for (const r of repos) {
    const langs = await rest(`/repos/${r.full_name}/languages`);
    for (const [name, bytes] of Object.entries(langs))
      languages[name] = (languages[name] ?? 0) + bytes;
  }

  const shown = new Set(repos.map((r) => r.full_name.toLowerCase()));
  const events = await rest(`/users/${LOGIN}/events/public?per_page=100`);
  const pushes = [];
  for (const e of events) {
    if (pushes.length >= PUSHES) break;
    if (e.type !== 'PushEvent' || !shown.has(e.repo.name.toLowerCase())) continue;
    const p = e.payload ?? {};
    const isMerge = (m) => /^Merge (pull request|branch|remote-tracking)/.test(m ?? '');
    let message = [...(p.commits ?? [])].reverse().find((c) => !isMerge(c.message))?.message;
    if (!message && !p.commits?.length && p.head) {
      message = (await rest(`/repos/${e.repo.name}/commits/${p.head}`).catch(() => null))?.commit
        ?.message;
    }
    // Merges repeat work already shown from the branch push.
    if (!message || isMerge(message) || pushes.some((x) => x.message === tidy(message))) continue;
    pushes.push({
      repo: e.repo.name.split('/')[1],
      message: tidy(message),
      date: e.created_at,
      commits: p.size ?? p.distinct_size ?? p.commits?.length ?? null,
    });
  }

  return {
    login: LOGIN,
    sample: false,
    generatedAt: new Date().toISOString(),
    privateCount: cc.restrictedContributionsCount,
    days,
    languages,
    pushes,
  };
}

/* ----------------------------------------------------------------- main -- */

if (process.argv.includes('--sample')) {
  write(sample());
  console.log('github: wrote sample data to .cache/github.json');
} else if (!token) {
  console.log(
    `github: no GITHUB_TOKEN; ${existsSync(OUT) ? 'keeping the cached data' : 'the Activity section is left out'}.`,
  );
} else {
  try {
    const data = await real();
    write(data);
    console.log(
      `github: ${data.days.length} days, ${data.pushes.length} pushes, ${Object.keys(data.languages).length} languages`,
    );
  } catch (err) {
    console.warn(
      `github: fetch failed (${err.message}); ${existsSync(OUT) ? 'keeping the cached data' : 'the Activity section is left out'}.`,
    );
  }
}
