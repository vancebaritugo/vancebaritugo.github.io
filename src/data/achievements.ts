/**
 * The achievement list. Nearly every one rewards something that also shows the
 * visitor more of the work (reading a case study to the end, flipping a
 * diagram, opening the full history), so playing and evaluating pull the same
 * way. The secret ones are just for fun.
 *
 * XP adds up to a rank, named after the career path on this site: a visitor
 * who finds everything makes Lead Engineer.
 */
export type Tier = 'common' | 'rare' | 'epic' | 'secret';

export type Achievement = {
  id: string;
  title: string;
  description: string;
  tier: Tier;
  /** Secret achievements show only this hint until they are unlocked. */
  hint?: string;
};

export const xpFor: Record<Tier, number> = { common: 10, rare: 25, epic: 50, secret: 25 };

export const achievements: Achievement[] = [
  {
    id: 'hello-world',
    tier: 'common',
    title: 'Hello, world',
    description: 'Opened the portfolio.',
  },
  {
    id: 'power-user',
    tier: 'common',
    title: 'Power user',
    description: 'Opened the command palette.',
  },
  {
    id: 'before-after',
    tier: 'common',
    title: 'Before & after',
    description: 'Flipped an architecture diagram between Current and Target.',
  },
  {
    id: 'historian',
    tier: 'common',
    title: 'Historian',
    description: 'Opened the full work history.',
  },
  {
    id: 'paper-trail',
    tier: 'common',
    title: 'Paper trail',
    description: 'Downloaded the résumé.',
  },
  { id: 'headhunter', tier: 'common', title: 'Headhunter', description: 'Tried recruiter mode.' },
  { id: 'zen', tier: 'common', title: 'Zen mode', description: 'Turned the motion off.' },
  {
    id: 'cartographer',
    tier: 'rare',
    title: 'Cartographer',
    description: 'Scrolled through every section of the home page.',
  },
  {
    id: 'deep-diver',
    tier: 'rare',
    title: 'Deep diver',
    description: 'Read a case study all the way to the end.',
  },
  {
    id: 'root-access',
    tier: 'rare',
    title: 'Root access',
    description: 'Ran a command in the terminal.',
  },
  {
    id: 'full-stack',
    tier: 'epic',
    title: 'Full stack',
    description: 'Read all four case studies to the end.',
  },
  {
    id: 'sysadmin',
    tier: 'epic',
    title: 'Sysadmin',
    description: 'Ran five different terminal commands.',
  },
  {
    id: 'cheat-code',
    tier: 'secret',
    title: 'Cheat code',
    description: 'Entered the Konami code. Enter it again to undo.',
    hint: '↑ ↑ ↓ ↓ … you know the rest. On a phone, tap my name five times.',
  },
  {
    id: 'nice-try',
    tier: 'secret',
    title: 'Nice try',
    description: 'Asked the terminal for sudo.',
    hint: 'Some commands need more privileges.',
  },
  {
    id: 'chaos',
    tier: 'secret',
    title: 'Chaos engineer',
    description: 'Tried to rm -rf the portfolio.',
    hint: 'Every terminal has a command you should never run.',
  },
  {
    id: 'night-owl',
    tier: 'secret',
    title: 'Night owl',
    description: 'Visited between midnight and 5 a.m.',
    hint: 'Come back when you should be asleep.',
  },
  {
    id: 'lost',
    tier: 'secret',
    title: 'Lost and found',
    description: 'Found the 404 page.',
    hint: 'Not every page exists.',
  },
];

export const totalXp = achievements.reduce((n, a) => n + xpFor[a.tier], 0);

/** Ranks, lowest first. The last one is reached only at 100%. */
export const ranks: { title: string; xp: number }[] = [
  { title: 'Intern', xp: 0 },
  { title: 'Junior Engineer', xp: 40 },
  { title: 'Engineer', xp: 100 },
  { title: 'Senior Engineer', xp: 180 },
  { title: 'Staff Engineer', xp: 260 },
  { title: 'Lead Engineer', xp: totalXp },
];
