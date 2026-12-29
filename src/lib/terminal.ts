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
