/**
 * Achievements: an optional game layer over the portfolio.
 *
 * Nothing is gated. Without JavaScript, or in recruiter mode, the game is
 * simply absent. Progress lives in localStorage, so it carries across pages
 * and visits.
 *
 * Other modules never import this one; they dispatch DOM events:
 *   ach                 detail: an achievement id
 *   palette-open
 *   term                detail: the command line that just ran
 *   recruiterchange, motionchange
 */
import { achievements, ranks, totalXp, xpFor } from '../data/achievements';
import type { Line } from '../lib/terminal';
import { isTyping } from './typing';

const KEY = 'achievements:v2';
const KONAMI =
  'ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight b a'.split(' ');

type State = { unlocked: Record<string, number>; read: string[]; cmds: string[] };

function load(): State {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (raw && typeof raw === 'object') {
      return { unlocked: raw.unlocked ?? {}, read: raw.read ?? [], cmds: raw.cmds ?? [] };
    }
  } catch {
    /* blocked or corrupt storage: start fresh */
  }
  return { unlocked: {}, read: [], cmds: [] };
}

let state = load();
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* progress lasts for this page only */
  }
};

const byId = new Map(achievements.map((a) => [a.id, a]));
const xp = () => achievements.reduce((n, a) => n + (state.unlocked[a.id] ? xpFor[a.tier] : 0), 0);
const rankAt = (points: number) => [...ranks].reverse().find((r) => points >= r.xp)!;
const nextRank = (points: number) => ranks.find((r) => r.xp > points);
const count = () => achievements.filter((a) => state.unlocked[a.id]).length;

/** Progress as terminal output, for the `achievements` command. */
export function achievementLines(): Line[] {
  const points = xp();
  const next = nextRank(points);
  const out: Line[] = [
    {
      text: `${rankAt(points).title} · ${points}/${totalXp} XP · ${count()}/${achievements.length} unlocked`,
      tone: 'ac',
    },
  ];
  if (next) out.push({ text: `next rank: ${next.title} at ${next.xp} XP`, tone: 'dim' });
  for (const a of achievements) {
    const on = Boolean(state.unlocked[a.id]);
    const name = on || a.tier !== 'secret' ? a.title : '???';
    out.push({
      text: `${on ? '[x]' : '[ ]'} ${name.padEnd(16)} ${a.tier}`,
      tone: on ? 'out' : 'dim',
    });
  }
  return out;
}

export function initAchievements() {
  const found = document.querySelector<HTMLElement>('[data-ach]');
  if (!found) return;
  const root: HTMLElement = found;
  const panel = root.querySelector<HTMLElement>('.panel')!;
  const hud = root.querySelector<HTMLButtonElement>('.hud')!;
  const toasts = root.querySelector<HTMLElement>('.toasts')!;
  const html = document.documentElement;

  function render() {
    const points = xp();
    const rank = rankAt(points);
    const next = nextRank(points);
    const done = count();
    root.querySelectorAll('[data-count]').forEach((n) => (n.textContent = String(done)));
    root.querySelector('[data-rank]')!.textContent = rank.title;
    root.querySelector('[data-xp]')!.textContent = String(points);
    root.querySelector('[data-next]')!.textContent = next
      ? `${next.xp - points} XP to ${next.title}`
      : 'Top rank. Nothing left to find.';
    root.style.setProperty('--p', String(points / totalXp));
    root.classList.toggle('complete', points >= totalXp);
    for (const row of root.querySelectorAll<HTMLElement>('[data-id]')) {
      const on = Boolean(state.unlocked[row.dataset.id!]);
      row.classList.toggle('on', on);
      row.querySelector('.state')!.textContent = on ? 'unlocked' : 'locked';
    }
  }

  function toast(kicker: string, title: string, body: string, big = false) {
    // Recruiter mode is about getting to the point: no game noise.
    if (html.classList.contains('recruiter')) return;
    const t = document.createElement('div');
    t.className = big ? 'toast big' : 'toast';
    t.innerHTML = '<span class="tk mono"></span><b></b><span class="tb"></span>';
    t.querySelector('.tk')!.textContent = kicker;
    t.querySelector('b')!.textContent = title;
    t.querySelector('.tb')!.textContent = body;
    toasts.append(t);
    setTimeout(() => {
      t.classList.add('out');
      setTimeout(() => t.remove(), html.classList.contains('calm') ? 0 : 300);
    }, 4200);
  }

  function unlock(id: string) {
    const a = byId.get(id);
    if (!a || state.unlocked[id]) return;
    const before = rankAt(xp());
    state.unlocked[id] = Date.now();
    save();
    render();
    hud.classList.remove('bump');
    void hud.offsetWidth; // restart the bump animation
    hud.classList.add('bump');
    toast(`Achievement unlocked · +${xpFor[a.tier]} XP`, a.title, a.description);
    const after = rankAt(xp());
    if (after !== before) {
      const last = after === ranks[ranks.length - 1];
      setTimeout(
        () =>
          last
            ? toast(
                '100% complete',
                'Promoted to Lead Engineer',
                'Took me six years. Thanks for exploring.',
                true,
              )
            : toast('Promoted', after.title, 'Keep exploring to rank up.', true),
        700,
      );
    }
  }
  const on = <E extends Event>(
    t: EventTarget,
    type: string,
    fn: (e: E) => void,
    opts?: AddEventListenerOptions,
  ) => t.addEventListener(type, fn as EventListener, opts);

  /* ------------------------------------------------------------ triggers -- */

  on<CustomEvent<string>>(document, 'ach', (e) => unlock(e.detail));
  on(document, 'palette-open', () => unlock('power-user'));
  on(
    document,
    'recruiterchange',
    () => html.classList.contains('recruiter') && unlock('headhunter'),
  );
  on(document, 'motionchange', () => html.classList.contains('calm') && unlock('zen'));

  on<CustomEvent<string>>(document, 'term', (e) => {
    const line = e.detail.trim().toLowerCase();
    const cmd = line.split(/\s+/)[0];
    if (!cmd) return;
    unlock('root-access');
    if (cmd === 'sudo') unlock('nice-try');
    if (cmd === 'rm' && /-\w*r\w*f|-\w*f\w*r/.test(line)) unlock('chaos');
    if (!state.cmds.includes(cmd)) {
      state.cmds.push(cmd);
      save();
    }
    if (state.cmds.length >= 5) unlock('sysadmin');
  });

  on<MouseEvent>(document, 'click', (e) => {
    if ((e.target as Element).closest('a[href$=".pdf"]')) unlock('paper-trail');
  });

  on<Event>(document, 'change', (e) => {
    const id = (e.target as HTMLElement).id;
    if (id === 'v-before' || id === 'v-after') unlock('before-after');
    if (id === 'xp-full') unlock('historian');
  });

  // Elements that award an achievement just by being on the page (the 404).
  for (const el of document.querySelectorAll<HTMLElement>('[data-ach-load]'))
    unlock(el.dataset.achLoad!);

  const hour = new Date().getHours();
  if (hour < 5) unlock('night-owl');

  // A beat after arrival, so the first thing a visitor sees is the page.
  setTimeout(() => unlock('hello-world'), 2500);

  // Cartographer: every home section has crossed the middle of the viewport.
  const sections = [
    ...document.querySelectorAll<HTMLElement>('[data-home] > section, [data-home] ~ footer'),
  ];
  if (sections.length) {
    const seen = new Set<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) if (en.isIntersecting) seen.add(en.target);
        if (seen.size === sections.length) {
          unlock('cartographer');
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -30% 0px' },
    );
    sections.forEach((s) => io.observe(s));
  }

  // Deep diver / Full stack: reached the last section of a case study.
  const end = document.querySelector<HTMLElement>('[data-case-end]');
  if (end) {
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((en) => en.isIntersecting)) return;
      io.disconnect();
      const slug = end.dataset.caseEnd!;
      if (!state.read.includes(slug)) {
        state.read.push(slug);
        save();
      }
      unlock('deep-diver');
      if (state.read.length >= Number(end.dataset.caseTotal)) unlock('full-stack');
    });
    io.observe(end);
  }

  /* ----------------------------------------------------------- cheat code -- */

  function cheat() {
    const now = html.classList.toggle('cheat');
    if (state.unlocked['cheat-code']) {
      toast(
        'Cheat mode',
        now ? 'On' : 'Off',
        now ? '+30 lives. Enter it again to undo.' : 'Back to normal.',
      );
    }
    unlock('cheat-code');
  }

  let step = 0;
  on<KeyboardEvent>(document, 'keydown', (e) => {
    if (isTyping(e.target)) return;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    step = key === KONAMI[step] ? step + 1 : key === KONAMI[0] ? 1 : 0;
    if (step === KONAMI.length) {
      step = 0;
      cheat();
    }
  });

  // Phones have no arrow keys: five quick taps on the name instead.
  const name = document.querySelector<HTMLElement>('#top h1');
  if (name) {
    let taps: number[] = [];
    on(name, 'click', () => {
      const now = Date.now();
      taps = [...taps.filter((t) => now - t < 2500), now];
      if (taps.length >= 5) {
        taps = [];
        cheat();
      }
    });
  }

  /* ------------------------------------------------------------------ UI -- */

  on(root.querySelector('[data-reset]')!, 'click', () => {
    state = { unlocked: {}, read: [], cmds: [] };
    save();
    render();
  });
  // Opened from the palette or the terminal.
  on(document, 'open-achievements', () => panel.showPopover?.());
  on<ToggleEvent>(panel, 'toggle', (e) =>
    hud.setAttribute('aria-expanded', String(e.newState === 'open')),
  );

  render();
}
