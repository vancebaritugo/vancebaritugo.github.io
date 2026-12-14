/**
 * The portfolio as a shell.
 *
 * A pure command interpreter over a virtual filesystem built from `resume.ts`:
 * `execute()` takes a line of input and returns the lines to print plus a list
 * of side effects (navigate, open a link, toggle the theme…) for the UI to
 * carry out. Keeping it free of DOM and React means the terminal can never
 * drift from the resume data, and the logic can be tested in plain Node.
 */
import { resume, formatRange, slugify } from '../data/resume';

/* -------------------------------------------------------------------------- */
/* Output model                                                               */
/* -------------------------------------------------------------------------- */

export type Tone = 'accent' | 'muted' | 'ok' | 'err' | 'warn' | 'strong' | 'mark';

/** A run of text. `run` makes it a button that executes that command. */
export type Seg = string | { text: string; tone?: Tone; href?: string; run?: string };
export type Line = Seg[];

export type Effect =
  | { type: 'clear' }
  | { type: 'exit' }
  | { type: 'close' }
  | { type: 'navigate'; id: string }
  | { type: 'open'; url: string }
  | { type: 'copy'; text: string }
  | { type: 'event'; name: string; detail?: string };

export type Context = {
  cwd: string[];
  history: string[];
  resumeUrl: string;
};

export type Result = { lines: Line[]; effects: Effect[]; cwd?: string[] };

const t = (text: string, tone?: Tone): Seg => (tone ? { text, tone } : text);
const cmd = (name: string, text = name): Seg => ({ text, tone: 'accent', run: name });
const line = (...segs: Seg[]): Line => segs;
const blank: Line = [];
const ok = (lines: Line[], effects: Effect[] = []): Result => ({ lines, effects });

/* -------------------------------------------------------------------------- */
/* Virtual filesystem                                                         */
/* -------------------------------------------------------------------------- */

type FileNode = { type: 'file'; read: () => Line[]; section?: string };
type DirNode = { type: 'dir'; children: Record<string, Node> };
type Node = FileNode | DirNode;

const bullets = (items: string[]): Line[] => items.map((item) => line(t('  • ', 'muted'), item));

const stack = (items: string[]): Line[] =>
  items.length ? [blank, line(t('stack: ', 'muted'), items.join(' · '))] : [];

function buildFs(): DirNode {
  const { profile } = resume;

  const experience: Record<string, Node> = {};
  for (const job of resume.experience) {
    experience[`${slugify(job.company)}.md`] = {
      type: 'file',
      section: `exp-${slugify(job.company)}`,
      read: () => [
        line(t(`# ${job.role}`, 'strong'), t(` @ ${job.company}`, 'accent')),
        line(
          t(
            `${formatRange(job.start, job.end)}${job.location ? ` · ${job.location}` : ''}`,
            'muted',
          ),
        ),
        blank,
        ...bullets(job.bullets),
        ...stack(job.tech),
      ],
    };
  }

  const caseStudies: Record<string, Node> = {};
  for (const study of resume.caseStudies) {
    caseStudies[`${study.slug}.md`] = {
      type: 'file',
      section: `case-${study.slug}`,
      read: () => [
        line(t(`# ${study.title}`, 'strong')),
        line(t(`${study.company} · ${study.period}`, 'muted')),
        blank,
        line(t(study.metric.value, 'accent'), t(`  ${study.metric.label}`, 'muted')),
        blank,
        line(t('## The challenge', 'accent')),
        line(study.challenge),
        blank,
        line(t('## What I did', 'accent')),
        ...bullets(study.approach),
        blank,
        line(t('## The result', 'accent')),
        ...study.outcome.map((item) => line(t('  ✓ ', 'ok'), item)),
        blank,
        line(t('role: ', 'muted'), study.role),
        ...stack(study.tech),
      ],
    };
  }

  const projects: Record<string, Node> = {};
  for (const project of resume.projects) {
    const link = project.links.live ?? project.links.repo;
    projects[`${slugify(project.name)}.md`] = {
      type: 'file',
      section: `proj-${slugify(project.name)}`,
      read: () => [
        line(t(`# ${project.name}`, 'strong')),
        ...(project.role ? [line(t(project.role, 'muted'))] : []),
        blank,
        line(project.blurb),
        ...stack(project.tech),
        ...(link ? [line(t('link: ', 'muted'), { text: link, href: link, tone: 'accent' })] : []),
      ],
    };
  }

  return {
    type: 'dir',
    children: {
      'about.md': {
        type: 'file',
        section: 'about',
        read: () => [
          line(t(`# ${profile.name}`, 'strong')),
          line(t(profile.headline, 'accent')),
          blank,
          ...profile.summary
            .split('\n\n')
            .flatMap((paragraph, index) => (index ? [blank, line(paragraph)] : [line(paragraph)])),
        ],
      },
      'contact.md': {
        type: 'file',
        section: 'contact',
        read: () => [
          line(t('# Contact', 'strong')),
          blank,
          line(t('email     ', 'muted'), {
            text: profile.email,
            href: `mailto:${profile.email}`,
            tone: 'accent',
          }),
          ...profile.links.map((link) =>
            line(t(`${link.label.toLowerCase().padEnd(10)}`, 'muted'), {
              text: link.handle ?? link.href,
              href: link.href,
              tone: 'accent',
            }),
          ),
        ],
      },
      'skills.md': {
        type: 'file',
        section: 'skills',
        read: () => [
          line(t('# Skills', 'strong')),
          blank,
          ...resume.skills.map((group) =>
            line(t(`${group.group}`.padEnd(24), 'accent'), group.items.join(', ')),
          ),
          blank,
          line(
            t('tip: ', 'muted'),
            cmd('grep kubernetes'),
            t(' finds where a skill was actually used.', 'muted'),
          ),
        ],
      },
      'certifications.md': {
        type: 'file',
        section: 'about',
        read: () => [
          line(t('# Certifications', 'strong')),
          blank,
          ...resume.certifications.map((cert) =>
            line(
              t('  ✓ ', 'ok'),
              cert.name,
              t(` · ${cert.issuer}${cert.issued ? `, ${cert.issued}` : ''}`, 'muted'),
            ),
          ),
          blank,
          line(t('# Languages', 'strong')),
          blank,
          ...resume.spokenLanguages.map((lang) =>
            line(t('  • ', 'muted'), lang.name, t(` (${lang.level.toLowerCase()})`, 'muted')),
          ),
        ],
      },
      'resume.pdf': {
        type: 'file',
        read: () => [
          line(t('Binary file. Try ', 'muted'), cmd('resume'), t(' to download it.', 'muted')),
        ],
      },
      'case-studies': { type: 'dir', children: caseStudies },
      experience: { type: 'dir', children: experience },
      projects: { type: 'dir', children: projects },
    },
  };
}

const fs = buildFs();

/** Resolve a path against the cwd. Returns the segments, or null if it escapes root. */
function resolvePath(cwd: string[], raw = ''): string[] | null {
  const parts = raw.startsWith('~') || raw.startsWith('/') ? [] : [...cwd];
  for (const piece of raw.replace(/^~\/?|^\//, '').split('/')) {
    if (!piece || piece === '.') continue;
    if (piece === '..') {
      if (!parts.length) return parts; // `cd ..` at root stays at root, like a real shell
      parts.pop();
    } else {
      parts.push(piece);
    }
  }
  return parts;
}

function lookup(path: string[]): Node | null {
  let node: Node = fs;
  for (const piece of path) {
    if (node.type !== 'dir') return null;
    const next: Node | undefined = node.children[piece];
    if (!next) return null;
    node = next;
  }
  return node;
}

export const formatCwd = (cwd: string[]) => (cwd.length ? `~/${cwd.join('/')}` : '~');

/* -------------------------------------------------------------------------- */
/* Commands                                                                   */
/* -------------------------------------------------------------------------- */

type Command = {
  summary: string;
  usage?: string;
  /** Hidden commands work but are not listed in `help`. */
  hidden?: boolean;
  run: (args: string[], ctx: Context, raw: string) => Result;
};

const sectionTargets: Record<string, string> = {
  about: 'about',
  work: 'work',
  'case-studies': 'work',
  experience: 'experience',
  skills: 'skills',
  projects: 'projects',
  contact: 'contact',
};

function linkTargets(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const link of resume.profile.links) out[link.label.toLowerCase()] = link.href;
  return out;
}

function grep(term: string): Line[] {
  const pattern = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
  const hits: { file: string; text: string }[] = [];
  const add = (file: string, text: string) => {
    pattern.lastIndex = 0;
    if (pattern.test(text)) hits.push({ file, text });
  };

  for (const study of resume.caseStudies) {
    const file = `case-studies/${study.slug}.md`;
    [study.title, study.summary, study.challenge, ...study.approach, ...study.outcome].forEach(
      (text) => add(file, text),
    );
  }
  for (const job of resume.experience) {
    const file = `experience/${slugify(job.company)}.md`;
    job.bullets.forEach((text) => add(file, text));
    if (job.tech.length) add(file, `stack: ${job.tech.join(', ')}`);
  }
  for (const project of resume.projects) {
    const file = `projects/${slugify(project.name)}.md`;
    add(file, project.blurb);
    add(file, `stack: ${project.tech.join(', ')}`);
  }
  for (const group of resume.skills) add('skills.md', `${group.group}: ${group.items.join(', ')}`);

  if (!hits.length) return [line(t(`No matches for "${term}".`, 'muted'))];

  const MAX = 12;
  const highlight = (text: string): Seg[] => {
    const segs: Seg[] = [];
    let last = 0;
    pattern.lastIndex = 0;
    for (const found of text.matchAll(pattern)) {
      const index = found.index ?? 0;
      if (index > last) segs.push(text.slice(last, index));
      segs.push(t(found[0], 'mark'));
      last = index + found[0].length;
    }
    segs.push(text.slice(last));
    return segs;
  };

  const lines: Line[] = hits
    .slice(0, MAX)
    .map((hit) => [
      { text: hit.file, tone: 'accent', run: `cat ${hit.file}` },
      t(': ', 'muted'),
      ...highlight(hit.text),
    ]);
  if (hits.length > MAX) lines.push(line(t(`… and ${hits.length - MAX} more.`, 'muted')));
  return lines;
}

const commands: Record<string, Command> = {
  help: {
    summary: 'List the commands',
    run: () => {
      const visible = Object.entries(commands).filter(([, command]) => !command.hidden);
      return ok([
        line(t('Available commands', 'strong'), t(' (click one, or type it):', 'muted')),
        blank,
        ...visible.map(([name, command]) =>
          line(
            // Padding sits outside the button, so the clickable underline
            // covers only the command itself.
            cmd(name, command.usage ?? name),
            t(' '.repeat(Math.max(2, 18 - (command.usage ?? name).length))),
            t(command.summary, 'muted'),
          ),
        ),
        blank,
        line(t('Tab completes · ↑↓ history · Ctrl+L clears · Esc closes', 'muted')),
        line(t('There are a few commands not listed here.', 'muted')),
      ]);
    },
  },

  whoami: {
    summary: 'Who is this?',
    run: () => {
      const { profile } = resume;
      return ok([
        line(t(profile.name, 'strong'), t(` — ${profile.headline}`, 'accent')),
        line(t(profile.location, 'muted')),
        blank,
        line(profile.pitch),
        blank,
        line(
          t('next: ', 'muted'),
          cmd('cat about.md'),
          t('  ·  ', 'muted'),
          cmd('ls case-studies'),
        ),
      ]);
    },
  },

  ls: {
    summary: 'List files',
    usage: 'ls [dir]',
    run: (args, ctx) => {
      const path = resolvePath(ctx.cwd, args[0]);
      const node = path && lookup(path);
      if (!path || !node) return ok([line(t(`ls: ${args[0]}: No such file or directory`, 'err'))]);
      if (node.type === 'file') return ok([line(args[0])]);
      const base = path.join('/');
      const entries = Object.entries(node.children).map(([name, child]): Seg => {
        const full = base ? `${base}/${name}` : name;
        return child.type === 'dir'
          ? { text: `${name}/`, tone: 'accent', run: `ls ~/${full}` }
          : { text: name, run: name.endsWith('.pdf') ? 'resume' : `cat ~/${full}` };
      });
      return ok(entries.map((entry) => line(entry)));
    },
  },

  cd: {
    summary: 'Change directory',
    usage: 'cd <dir>',
    run: (args, ctx) => {
      const path = resolvePath(ctx.cwd, args[0] ?? '~');
      const node = path && lookup(path);
      if (!path || !node) return ok([line(t(`cd: ${args[0]}: No such file or directory`, 'err'))]);
      if (node.type !== 'dir') return ok([line(t(`cd: ${args[0]}: Not a directory`, 'err'))]);
      return { lines: [], effects: [], cwd: path };
    },
  },

  pwd: {
    summary: 'Where am I?',
    hidden: true,
    run: (_args, ctx) => ok([line(`/home/vance${ctx.cwd.length ? `/${ctx.cwd.join('/')}` : ''}`)]),
  },

  cat: {
    summary: 'Read a file',
    usage: 'cat <file>',
    run: (args, ctx) => {
      if (!args[0]) return ok([line(t('cat: missing file. Try ', 'err'), cmd('ls'))]);
      const path = resolvePath(ctx.cwd, args[0]);
      const node = path && lookup(path);
      if (!path || !node) return ok([line(t(`cat: ${args[0]}: No such file or directory`, 'err'))]);
      if (node.type === 'dir') return ok([line(t(`cat: ${args[0]}: Is a directory`, 'err'))]);
      const jump: Line[] = node.section
        ? [
            blank,
            line({ text: '↳ show this on the page', tone: 'muted', run: `goto ${node.section}` }),
          ]
        : [];
      return ok([...node.read(), ...jump]);
    },
  },

  grep: {
    summary: 'Search everything I have written',
    usage: 'grep <term>',
    run: (_args, _ctx, raw) => {
      const term = raw
        .replace(/^\s*grep\s+(-\w+\s+)*/, '')
        .replace(/^["']|["']$/g, '')
        .trim();
      if (!term) return ok([line(t('usage: grep <term>   e.g. ', 'muted'), cmd('grep aws'))]);
      return ok(grep(term));
    },
  },

  open: {
    summary: 'Jump to a section or open a link',
    usage: 'open <target>',
    run: (args) => {
      const target = (args[0] ?? '').toLowerCase();
      const links = linkTargets();
      if (sectionTargets[target]) {
        return ok(
          [line(t(`→ ${target}`, 'muted'))],
          [{ type: 'navigate', id: sectionTargets[target] }, { type: 'close' }],
        );
      }
      if (links[target])
        return ok([line(t(`Opening ${target}…`, 'muted'))], [{ type: 'open', url: links[target] }]);
      const options = [...Object.keys(sectionTargets), ...Object.keys(links)];
      return ok([
        line(
          t(
            target ? `open: unknown target "${target}"` : 'usage: open <target>',
            target ? 'err' : 'muted',
          ),
        ),
        line(
          t('targets: ', 'muted'),
          ...options.flatMap((name, i) => [
            cmd(`open ${name}`, name),
            ...(i < options.length - 1 ? [t(' · ', 'muted')] : []),
          ]),
        ),
      ]);
    },
  },

  goto: {
    summary: 'Scroll the page to an element id',
    hidden: true,
    run: (args) => ok([], [{ type: 'navigate', id: args[0] ?? 'hero' }, { type: 'close' }]),
  },

  contact: {
    summary: 'How to reach me (copies my email)',
    run: () => {
      const { email } = resume.profile;
      return ok(
        [
          line(
            t('email: ', 'muted'),
            { text: email, href: `mailto:${email}`, tone: 'accent' },
            t('  (copied to clipboard)', 'ok'),
          ),
          line(t('or try ', 'muted'), cmd('sudo hire vance')),
        ],
        [{ type: 'copy', text: email }],
      );
    },
  },

  resume: {
    summary: 'Download my resume (PDF)',
    run: (_args, ctx) =>
      ok(
        [line(t('Downloading resume.pdf…', 'muted'))],
        [
          { type: 'open', url: ctx.resumeUrl },
          { type: 'event', name: 'achievement', detail: 'paper-trail' },
        ],
      ),
  },

  theme: {
    summary: 'Toggle light / dark',
    run: () => ok([line(t('Theme toggled.', 'muted'))], [{ type: 'event', name: 'toggle-theme' }]),
  },

  tldr: {
    summary: 'Toggle the 60-second view',
    run: () =>
      ok(
        [line(t('60-second view toggled.', 'muted'))],
        [{ type: 'event', name: 'toggle-brief-view' }],
      ),
  },

  achievements: {
    summary: 'Show achievement progress',
    run: () => ok([], [{ type: 'close' }, { type: 'event', name: 'open-achievements' }]),
  },

  neofetch: {
    summary: 'System information',
    run: () => {
      const { profile } = resume;
      const art = [
        ' __      __ ',
        ' \\ \\    / / ',
        '  \\ \\  / /  ',
        '   \\ \\/ /   ',
        '    \\__/    ',
        '            ',
        '            ',
      ];
      const info: Line[] = [
        line(t('vance', 'accent'), t('@', 'muted'), t('portfolio', 'accent')),
        line(t('---------------', 'muted')),
        line(t('Role     ', 'accent'), profile.headline),
        line(t('Location ', 'accent'), profile.location),
        line(t('Uptime   ', 'accent'), `${resume.highlights[0]?.value ?? ''} years in production`),
        line(t('Stack    ', 'accent'), 'Angular · TypeScript · AWS · Kubernetes'),
        line(
          t('Status   ', 'accent'),
          profile.available ? t('open to opportunities', 'ok') : 'busy',
        ),
      ];
      return ok(info.map((row, i) => [t(art[i] ?? ''.padEnd(12), 'accent'), t('  '), ...row]));
    },
  },

  history: {
    summary: 'Commands you have run',
    hidden: true,
    run: (_args, ctx) =>
      ok(ctx.history.map((entry, i) => line(t(`${String(i + 1).padStart(4)}  `, 'muted'), entry))),
  },

  clear: { summary: 'Clear the screen', run: () => ok([], [{ type: 'clear' }]) },
  exit: { summary: 'Back to the command palette', run: () => ok([], [{ type: 'exit' }]) },

  /* ---- Easter eggs ------------------------------------------------------- */

  sudo: {
    summary: 'Run as superuser',
    hidden: true,
    run: (args) => {
      const rest = args.join(' ').toLowerCase();
      if (/^hire\s+(vance|me)\b/.test(rest)) {
        const { email } = resume.profile;
        const subject = encodeURIComponent("Let's talk: saw your portfolio");
        return ok(
          [
            line(t('[sudo] password for recruiter: ', 'muted'), t('********')),
            line(t('✓ Access granted. ', 'ok'), 'Excellent decision.'),
            line(t('Opening your email client…', 'muted')),
          ],
          [{ type: 'open', url: `mailto:${email}?subject=${subject}` }],
        );
      }
      return ok([
        line(t('visitor is not in the sudoers file. This incident will be reported.', 'err')),
        line(t('(there is exactly one sudo command that works here)', 'muted')),
      ]);
    },
  },

  rm: {
    summary: 'Remove files',
    hidden: true,
    run: () =>
      ok([line(t('rm: permission denied. ', 'err'), 'Six years of work is not going anywhere.')]),
  },

  kubectl: {
    summary: 'Kubernetes',
    hidden: true,
    run: (args) => {
      if (args[0] !== 'get' || !/^(pods?|po)$/.test(args[1] ?? '')) {
        return ok([line(t('try: ', 'muted'), cmd('kubectl get pods'))]);
      }
      const rows = [
        ['NAME', 'READY', 'STATUS', 'AGE'],
        ['minecraft-server-0', '1/1', 'Running', '128d'],
        ['minecraft-server-1', '1/1', 'Running', '128d'],
        ['home-automation-7c9f', '1/1', 'Running', '64d'],
        ['curiosity-5d8b', '1/1', 'Running', 'since 2014'],
      ];
      return ok([
        ...rows.map((row, i) =>
          line(
            t(row[0].padEnd(24), i ? undefined : 'muted'),
            t(row[1].padEnd(8), i ? undefined : 'muted'),
            t(row[2].padEnd(10), i ? 'ok' : 'muted'),
            t(row[3], 'muted'),
          ),
        ),
        blank,
        line(
          t('# output is a joke; the K3s homelab is real → ', 'muted'),
          cmd('cat ~/projects/k3s-homelab-iot-workshop.md', 'read about it'),
        ),
      ]);
    },
  },

  vim: {
    summary: 'Editor',
    hidden: true,
    run: () =>
      ok([
        line(
          'You are now trapped in vim. ',
          t('Just kidding, there is no vim here. ', 'muted'),
          cmd(':q'),
        ),
      ]),
  },
  ':q': {
    summary: 'Quit vim',
    hidden: true,
    run: () => ok([line(t('Escaped. Few make it out.', 'ok'))]),
  },
};
// Aliases: they work, but `help` lists only the canonical name.
commands.emacs = { ...commands.vim, hidden: true };
commands.ll = { ...commands.ls, hidden: true };
commands.dir = { ...commands.ls, hidden: true };

/* -------------------------------------------------------------------------- */
/* Public API                                                                 */
/* -------------------------------------------------------------------------- */

export const commandNames = Object.keys(commands).filter((name) => !commands[name].hidden);

export function execute(input: string, ctx: Context): Result {
  const raw = input.trim();
  if (!raw) return ok([]);
  const [name, ...args] = raw.split(/\s+/);
  const command = commands[name.toLowerCase()];
  if (!command) {
    return ok([
      line(
        t(`command not found: ${name}. `, 'err'),
        t('Type ', 'muted'),
        cmd('help'),
        t('.', 'muted'),
      ),
    ]);
  }
  return command.run(args, ctx, raw);
}

export const welcome: Line[] = [
  line(
    t(`${resume.profile.shortName.toLowerCase().replace(/\s+/g, '')}`, 'accent'),
    t(' portfolio shell — everything on the page, as files.', 'muted'),
  ),
  line(
    t('Start with ', 'muted'),
    cmd('help'),
    t(', ', 'muted'),
    cmd('whoami'),
    t(' or ', 'muted'),
    cmd('ls'),
    t('.', 'muted'),
  ),
];

/**
 * Tab completion. Completes the command name for the first word, file paths
 * for path-taking commands, and targets for `open`. Returns the new input when
 * there is one unambiguous completion, otherwise the candidates to print.
 */
export function complete(input: string, cwd: string[]): { value?: string; options?: string[] } {
  const parts = input.split(/\s+/);
  if (parts.length === 1) {
    const matches = commandNames.filter((name) => name.startsWith(parts[0].toLowerCase()));
    if (matches.length === 1) return { value: `${matches[0]} ` };
    return matches.length ? { options: matches } : {};
  }

  const [name, ...rest] = parts;
  const partial = rest.join(' ');

  if (name === 'open') {
    const targets = [...Object.keys(sectionTargets), ...Object.keys(linkTargets())];
    const matches = targets.filter((target) => target.startsWith(partial.toLowerCase()));
    if (matches.length === 1) return { value: `open ${matches[0]}` };
    return matches.length ? { options: matches } : {};
  }

  if (!['cat', 'ls', 'cd', 'll', 'dir'].includes(name)) return {};

  const slash = partial.lastIndexOf('/');
  const dirPart = slash >= 0 ? partial.slice(0, slash + 1) : '';
  const stem = slash >= 0 ? partial.slice(slash + 1) : partial;
  const dirPath = resolvePath(cwd, dirPart || '.');
  const dir = dirPath && lookup(dirPath);
  if (!dir || dir.type !== 'dir') return {};

  const matches = Object.entries(dir.children)
    .filter(([entry]) => entry.startsWith(stem))
    .map(([entry, node]) => (node.type === 'dir' ? `${entry}/` : entry));
  if (matches.length === 1) return { value: `${name} ${dirPart}${matches[0]}` };
  if (!matches.length) return {};

  // Extend to the longest shared prefix, like bash does.
  let prefix = matches[0];
  for (const match of matches) while (!match.startsWith(prefix)) prefix = prefix.slice(0, -1);
  if (prefix.length > stem.length)
    return { value: `${name} ${dirPart}${prefix}`, options: matches };
  return { options: matches };
}
