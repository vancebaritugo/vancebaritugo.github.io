/**
 * The achievement list. Every one rewards something that also shows the
 * visitor more of the work — reading case studies, checking evidence,
 * grabbing the resume — so the game and the portfolio pull the same way.
 */
export type Achievement = {
  id: string;
  title: string;
  description: string;
  /** Secret achievements show only this hint until they are unlocked. */
  hint?: string;
};

export const achievements: Achievement[] = [
  { id: 'hello-world', title: 'Hello, world', description: 'Opened the portfolio.' },
  {
    id: 'cartographer',
    title: 'Cartographer',
    description: 'Scrolled through every section of the page.',
  },
  {
    id: 'deep-diver',
    title: 'Deep diver',
    description: 'Opened a case study to read the full story.',
  },
  {
    id: 'fact-checker',
    title: 'Fact checker',
    description: 'Checked the evidence behind three different skills.',
  },
  {
    id: 'speed-runner',
    title: 'Speed runner',
    description: 'Switched to the 60-second view.',
  },
  { id: 'power-user', title: 'Power user', description: 'Opened the command palette (⌘K).' },
  {
    id: 'root-access',
    title: 'Root access',
    description: 'Ran a command in the terminal (type > in ⌘K, or press `).',
  },
  { id: 'night-shift', title: 'Night shift', description: 'Switched the theme.' },
  { id: 'paper-trail', title: 'Paper trail', description: 'Downloaded the resume.' },
  {
    id: 'cheat-code',
    title: 'Cheat code',
    description: 'Entered the Konami code. Respect.',
    hint: '↑ ↑ ↓ ↓ … you know the rest. On a phone, tap my name five times.',
  },
];
