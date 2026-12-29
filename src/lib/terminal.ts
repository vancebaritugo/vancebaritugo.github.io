/**
 * The palette's terminal mode (type `>`). A pure interpreter: it takes a
 * command line and returns lines to print plus, at most, one side effect for
 * the caller to perform. Add a command by adding a case to `run`.
 */

export type TermData = {
  whoami: string;
  about: string[];
  contact: [string, string][];
  jobs: { id: string; title: string; period: string; key: string[] }[];
  cases: { slug: string; file: string; title: string; metric: string; summary: string }[];
  /** GitHub activity, when the build had it (see src/lib/github.ts). */
  github?: {
    login: string;
    sample: boolean;
    total: number;
    privateCount: number;
    longest: number;
    current: number;
    busiest: string;
    recentWeeks: number[];
    languages: { name: string; pct: number }[];
    pushes: { repo: string; message: string; date: string }[];
  };
};

export type Tone = 'out' | 'ac' | 'dim' | 'err';
export type Line = { text: string; tone: Tone };
export type Effect =
  | { kind: 'clear' }
  | { kind: 'exit' }
  | { kind: 'go'; to: string }
  | { kind: 'toggle'; what: 'recruiter' | 'motion' }
  | { kind: 'achievements' };

export type Result = { lines: Line[]; effect?: Effect };

const out = (text: string, tone: Tone = 'out'): Line => ({ text, tone });

/** Sections and pages `open` understands. Values are site paths. */
const SECTIONS: Record<string, string> = {
  work: '/#work',
  path: '/#path',
  experience: '/#path',
  builds: '/#builds',
  activity: '/#activity',
  github: '/#activity',
  contact: '/#contact',
  resume: '/resume.pdf',
  home: '/',
};

const HELP = [
  'whoami              who is this',
  'ls [dir]            list files · try ls case-studies',
  'cat <file>          print a file',
  'open <name>         work · path · builds · contact · resume',
  '                    or a case study: payments · onboarding · …',
  'gh stats            GitHub activity · --langs · --recent',
  'recruiter           toggle recruiter mode',
  'motion              toggle animations',
  'achievements        your progress (there are secrets)',
  'clear · exit        (cls, dir and type work too)',
];

export function run(input: string, data: TermData): Result {
  const [rawCmd = '', rawArg = ''] = input.trim().split(/\s+/);
  const cmd = rawCmd.toLowerCase();
  // Accept Windows-style paths too: .\case-studies\payments.md
  const arg = rawArg.toLowerCase().replace(/\\/g, '/').replace(/^\.\//, '').replace(/\/$/, '');

  switch (cmd) {
    case '':
      return { lines: [] };
    case 'help':
    case '?':
      return { lines: HELP.map((t) => out(t)) };
    case 'clear':
    case 'cls':
      return { lines: [], effect: { kind: 'clear' } };
    case 'exit':
      return { lines: [], effect: { kind: 'exit' } };
    case 'whoami':
      return { lines: [out(data.whoami)] };
    case 'ls':
    case 'dir':
      return { lines: ls(arg, data) };
    case 'cat':
    case 'type':
      return { lines: cat(arg, data) };
    case 'open':
    case 'cd':
      return open(arg, data);
    case 'gh':
      return { lines: gh(input.trim().split(/\s+/).slice(1), data) };
    case 'recruiter':
      return {
        lines: [out('toggling recruiter mode…', 'dim')],
        effect: { kind: 'toggle', what: 'recruiter' },
      };
    case 'motion':
      return {
        lines: [out('toggling motion…', 'dim')],
        effect: { kind: 'toggle', what: 'motion' },
      };
    case 'achievements':
    case 'trophies':
      return { lines: [], effect: { kind: 'achievements' } };
    case 'rm':
      return { lines: [out('rm: permission denied: this portfolio is read-only', 'err')] };
    case 'sudo':
      return { lines: [out('nice try.', 'err')] };
    default:
      return { lines: [out(`command not found: ${cmd} — try help`, 'err')] };
  }
}

const pad = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s.padEnd(n));
const num = (x: number) => x.toLocaleString('en-US');

/** `gh stats [--langs | --recent]`: a tiny imitation of the GitHub CLI. */
function gh(args: string[], data: TermData): Line[] {
  const [sub = '', flag = ''] = args.map((a) => a.toLowerCase());
  if (sub !== 'stats') return [out('usage: gh stats [--langs | --recent]', 'dim')];
  const g = data.github;
  if (!g) return [out('gh: no GitHub data in this build', 'err')];
  const head = g.sample ? [out('(sample data)', 'dim')] : [];

  if (flag === '--langs' || flag === '-l') {
    return [
      ...head,
      ...g.languages.map((l) => {
        const filled = Math.round((l.pct / 100) * 24);
        return out(
          `${pad(l.name, 14)}${'█'.repeat(filled)}${'░'.repeat(24 - filled)} ${String(l.pct).padStart(3)}%`,
        );
      }),
      out('public repositories, by bytes', 'dim'),
    ];
  }
  if (flag === '--recent' || flag === '-r') {
    if (!g.pushes.length) return [...head, out('no recent public pushes', 'dim')];
    return [
      ...head,
      ...g.pushes.map((p) => out(`${pad(p.date, 8)}${pad(p.repo, 25)}${pad(p.message, 38)}`)),
      out('private repositories are counted, never named', 'dim'),
    ];
  }
  if (flag) return [out(`gh stats: unknown flag ${flag}`, 'err')];

  const ticks = '▁▂▃▄▅▆▇█';
  const max = Math.max(1, ...g.recentWeeks);
  const spark = g.recentWeeks.map((n) => ticks[Math.round((n / max) * 7)]).join('');
  return [
    ...head,
    out(`${pad('contributions', 16)}${num(g.total)} in the last 12 months`),
    ...(g.privateCount > 0
      ? [out(`${pad('', 16)}${num(g.privateCount)} to private repos, counted but not named`, 'dim')]
      : []),
    out(`${pad('streak', 16)}current ${g.current}d · longest ${g.longest}d`),
    out(`${pad('busiest day', 16)}${g.busiest}`),
    out(`${pad('per week', 16)}${spark}  last ${g.recentWeeks.length} weeks`),
    out(`tip: gh stats --langs · gh stats --recent · open activity`, 'dim'),
  ];
}

function ls(arg: string, data: TermData): Line[] {
  if (!arg || arg === '~' || arg === '.') {
    return [out('about.md   contact.txt   resume.pdf   experience/   case-studies/')];
  }
  if (arg === 'experience') return [out(data.jobs.map((j) => `${j.id}.md`).join('   '))];
  if (arg === 'case-studies') return [out(data.cases.map((c) => c.file).join('   '))];
  return [out(`ls: ${arg}: no such directory`, 'err')];
}

function cat(arg: string, data: TermData): Line[] {
  if (!arg) return [out('usage: cat <file>', 'dim')];
  if (arg === 'about.md') return data.about.map((t) => out(t));
  if (arg === 'contact.txt') return data.contact.map(([k, v]) => out(`${k.padEnd(9)} ${v}`));
  if (arg === 'resume.pdf') return [out('Binary file. Try: open resume', 'dim')];

  const [dir, file = ''] = arg.split('/');
  const id = file.replace(/\.md$/, '');
  if (dir === 'experience') {
    const job = data.jobs.find((j) => j.id === id);
    if (job)
      return [
        out(`# ${job.title}`, 'ac'),
        out(job.period, 'dim'),
        ...job.key.map((b) => out(`- ${b}`)),
      ];
  }
  if (dir === 'case-studies') {
    const cs = data.cases.find((c) => c.slug === id);
    if (cs) {
      return [
        out(`# ${cs.title}`, 'ac'),
        out(cs.metric, 'dim'),
        out(cs.summary),
        out(`→ open ${cs.slug} to read it`, 'dim'),
      ];
    }
  }
  return [out(`cat: ${arg}: no such file`, 'err')];
}

function open(arg: string, data: TermData): Result {
  if (!arg) return { lines: [out('usage: open <name>', 'dim')] };
  const section = SECTIONS[arg];
  if (section) return { lines: [], effect: { kind: 'go', to: section } };
  const cs = data.cases.find((c) => c.slug === arg || c.slug.startsWith(arg));
  if (cs) return { lines: [], effect: { kind: 'go', to: `/work/${cs.slug}` } };
  return { lines: [out(`open: ${arg}: nothing by that name — try ls`, 'err')] };
}
