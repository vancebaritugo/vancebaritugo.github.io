/**
 * Single source of truth for every piece of resume content on this site.
 *
 * The homepage sections, the /resume print route, the generated PDF and the
 * JSON-LD structured data all read from this file — so they can never drift
 * out of sync. Editing this file is the only thing needed to update the site.
 *
 * Anything marked `TODO:` is a placeholder awaiting real content.
 */
import type { IconName } from '../lib/icons';

export type Link = {
  label: string;
  href: string;
  /** Shown instead of the raw URL in the PDF and on hover. */
  handle?: string;
  icon?: IconName;
};

export type Experience = {
  company: string;
  role: string;
  /** ISO-ish `YYYY-MM`, or a plain year. Used for both display and sorting. */
  start: string;
  end: string | 'Present';
  location?: string;
  summary?: string;
  /** Impact-form bullets: verb + what + measurable result. */
  bullets: string[];
  tech: string[];
};

export type Project = {
  name: string;
  blurb: string;
  role?: string;
  tech: string[];
  links: { repo?: string; live?: string; docs?: string };
  /** Featured projects span two columns in the grid and lead the section. */
  featured?: boolean;
};

export type SkillGroup = {
  group: string;
  items: string[];
};

export type Education = {
  school: string;
  degree: string;
  field?: string;
  start?: string;
  end?: string;
  location?: string;
  notes?: string;
};

export type Certification = {
  name: string;
  issuer: string;
  issued?: string;
  credentialUrl?: string;
};

export type Resume = {
  profile: {
    name: string;
    shortName: string;
    headline: string;
    location: string;
    email: string;
    /** Rendered as the About section and reused as the meta description. */
    summary: string;
    /** Short single sentence for the hero. */
    pitch: string;
    available: boolean;
    links: Link[];
  };
  experience: Experience[];
  projects: Project[];
  skills: SkillGroup[];
  education: Education[];
  certifications: Certification[];
};

export const resume: Resume = {
  profile: {
    name: 'Vance Richiel Baritugo',
    shortName: 'Vance Baritugo',
    headline: 'Full-Stack Software Engineer',
    location: 'TODO: City, Country',
    // TODO: swap for a personal address — a work email on a public portfolio
    // stops working the moment you change jobs.
    email: 'TODO@example.com',
    summary:
      'TODO: Replace with your LinkedIn "About" section. Two or three short ' +
      'paragraphs: what you build, the domains you have worked in, and what ' +
      'you are looking for next.',
    pitch:
      'I build scalable, maintainable software across the stack — from Angular ' +
      'front ends to Snowflake and Airflow data pipelines.',
    available: true,
    links: [
      {
        label: 'GitHub',
        href: 'https://github.com/vancebaritugo',
        handle: '@vancebaritugo',
        icon: 'github',
      },
      {
        label: 'LinkedIn',
        href: 'https://www.linkedin.com/in/vance-richiel-baritugo/',
        handle: 'in/vance-richiel-baritugo',
        icon: 'linkedin',
      },
    ],
  },

  experience: [
    {
      company: 'Radiant Logistics',
      role: 'TODO: your exact title',
      start: 'TODO: YYYY-MM',
      end: 'Present',
      location: 'TODO: location / Remote',
      summary: 'TODO: one line on the team and what it owns.',
      bullets: [
        'TODO: Impact bullet — verb + what you built + measurable result.',
        'TODO: e.g. "Cut nightly pipeline runtime from 4h to 40m by ..."',
        'TODO: Include at least one number per role where you can.',
      ],
      tech: ['Angular', 'TypeScript', 'Snowflake', 'Apache Airflow'],
    },
    {
      company: 'TODO: previous employer',
      role: 'TODO: title',
      start: 'TODO: YYYY-MM',
      end: 'TODO: YYYY-MM',
      location: 'TODO',
      bullets: ['TODO: impact bullet.', 'TODO: impact bullet.'],
      tech: ['TODO'],
    },
  ],

  projects: [
    {
      name: 'WandEnhancer',
      blurb:
        'Open-source interoperability tool that extends local client-side ' +
        'configuration for the Wand desktop app — a .NET patcher plus a ' +
        'Preact remote web panel that drives the client from your phone over LAN.',
      role: 'Creator & maintainer',
      tech: ['C#', '.NET', 'Preact', 'TypeScript', 'Vite', 'WebSockets'],
      links: { repo: 'https://github.com/vancebaritugo/Wand-Enhancer' },
      featured: true,
    },
    {
      name: 'TODO: second project',
      blurb: 'TODO: one or two sentences — the problem, your approach, the outcome.',
      tech: ['TODO'],
      links: {},
    },
  ],

  skills: [
    { group: 'Languages', items: ['TypeScript', 'JavaScript', 'C#', 'SQL', 'TODO: Python?'] },
    { group: 'Frontend', items: ['Angular', 'React', 'Preact', 'Tailwind CSS', 'Vite'] },
    { group: 'Backend', items: ['.NET', 'TODO: Node.js / ASP.NET Core / ...'] },
    { group: 'Data', items: ['Snowflake', 'Apache Airflow', 'TODO: dbt / Kafka / ...'] },
    { group: 'Platform', items: ['Git', 'GitHub Actions', 'TODO: Docker / Azure / AWS'] },
  ],

  education: [
    {
      school: 'TODO: university',
      degree: 'TODO: e.g. BSc',
      field: 'TODO: Computer Science',
      start: 'TODO: YYYY',
      end: 'TODO: YYYY',
      location: 'TODO',
    },
  ],

  certifications: [
    // Delete this array entry if you have none — the section hides itself when empty.
    { name: 'TODO: certification', issuer: 'TODO: issuer', issued: 'TODO: YYYY-MM' },
  ],
};

/* -------------------------------------------------------------------------- */
/* Derived helpers                                                            */
/* -------------------------------------------------------------------------- */

/** `2023-04` -> `Apr 2023`. Passes through anything it can't parse (incl. TODOs). */
export function formatPeriod(value: string): string {
  if (value === 'Present') return 'Present';
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) return value;
  const [, year, month] = match;
  const date = new Date(Number(year), Number(month) - 1, 1);
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

export function formatRange(start: string, end: string): string {
  return `${formatPeriod(start)} — ${formatPeriod(end)}`;
}

/** Section list, shared by the nav, the command palette and the skip target. */
export const sections = [
  { id: 'about', label: 'About' },
  { id: 'experience', label: 'Experience' },
  { id: 'skills', label: 'Skills' },
  { id: 'projects', label: 'Projects' },
  { id: 'contact', label: 'Contact' },
] as const;
