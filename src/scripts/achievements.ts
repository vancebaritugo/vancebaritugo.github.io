/**
 * Achievements: a small, optional game layer over the portfolio.
 *
 * Everything that unlocks one is something that also shows the visitor more of
 * the work, so playing and evaluating pull in the same direction. Nothing is
 * gated: the page is complete whether or not anyone ever opens the panel.
 *
 * Other modules never import this one. They dispatch a DOM event
 * (`achievement`, `skill-evidence`, `themechange`), which keeps the React
 * palette and the vanilla scripts decoupled from the game.
 */
import { achievements } from '../data/achievements';

const STORAGE_KEY = 'achievements:v1';
const SKILLS_NEEDED = 3;
const KONAMI = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'b',
  'a',
];

type State = { unlocked: Record<string, number>; skills: string[] };

function load(): State {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (raw && typeof raw === 'object') {
      return { unlocked: raw.unlocked ?? {}, skills: raw.skills ?? [] };
    }
  } catch {
    /* corrupt or blocked storage: start fresh */
  }
  return { unlocked: {}, skills: [] };
}

function save(state: State): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* progress lasts for this page view only */
  }
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initAchievements(): () => void {
  const root = document.querySelector<HTMLElement>('[data-achievements]');
  if (!root) return () => {};

  const panel = root.querySelector<HTMLElement>('[data-achievements-panel]')!;
  const toggle = root.querySelector<HTMLButtonElement>('[data-achievements-toggle]')!;
  const toasts = root.querySelector<HTMLElement>('[data-achievements-toasts]')!;
  const bar = root.querySelector<HTMLElement>('[data-achievements-bar]')!;
  const complete = root.querySelector<HTMLElement>('[data-achievements-complete]')!;

  let state = load();
  const cleanups: (() => void)[] = [];
  const listen = <K extends string>(
    target: EventTarget,
    type: K,
    handler: (event: Event) => void,
    options?: AddEventListenerOptions,
  ) => {
    target.addEventListener(type, handler, options);
    cleanups.push(() => target.removeEventListener(type, handler, options));
  };

  /* ------------------------------------------------------------------ UI -- */

  const render = () => {
    const count = achievements.filter((item) => state.unlocked[item.id]).length;
    root.querySelectorAll('[data-achievements-count]').forEach((node) => {
      node.textContent = String(count);
    });
    bar.style.width = `${(count / achievements.length) * 100}%`;
    complete.hidden = count < achievements.length;
    toggle.classList.toggle('is-complete', count === achievements.length);
    root.querySelectorAll<HTMLElement>('[data-achievement]').forEach((row) => {
      const on = Boolean(state.unlocked[row.dataset.achievement!]);
      row.classList.toggle('is-unlocked', on);
      const label = row.querySelector('[data-achievement-state]');
      if (label) label.textContent = on ? ', unlocked' : ', locked';
    });
  };

  const toast = (title: string, body: string) => {
    const node = document.createElement('div');
    node.className = 'achievement-toast surface-card';
    node.innerHTML =
      '<span class="achievement-toast-icon" aria-hidden="true">🏆</span><span><strong></strong><span></span></span>';
    node.querySelector('strong')!.textContent = title;
    node.querySelector('span > span')!.textContent = body;
    toasts.appendChild(node);
    window.setTimeout(() => {
      node.classList.add('is-leaving');
      window.setTimeout(() => node.remove(), reducedMotion() ? 0 : 300);
    }, 3800);
  };

  const unlock = (id: string) => {
    const item = achievements.find((entry) => entry.id === id);
    if (!item || state.unlocked[id]) return;
    state.unlocked[id] = Date.now();
    save(state);
    render();
    toggle.classList.remove('is-bumped');
    void toggle.offsetWidth; // restart the bump animation
    toggle.classList.add('is-bumped');
    toast(`Achievement unlocked: ${item.title}`, item.description);
    if (Object.keys(state.unlocked).length === achievements.length) {
      window.setTimeout(
        () => toast('100% complete', 'You found everything. Open the trophy for your reward.'),
        900,
      );
    }
  };

  const setOpen = (open: boolean) => {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  };

  listen(toggle, 'click', () => setOpen(panel.hidden));
  listen(root.querySelector('[data-achievements-close]')!, 'click', () => {
    setOpen(false);
    toggle.focus();
  });
  listen(root.querySelector('[data-achievements-reset]')!, 'click', () => {
    state = { unlocked: {}, skills: [] };
    save(state);
    render();
  });
  listen(document, 'keydown', (event) => {
    if ((event as KeyboardEvent).key === 'Escape' && !panel.hidden) {
      setOpen(false);
      toggle.focus();
    }
  });
  listen(document, 'pointerdown', (event) => {
    if (!panel.hidden && !root.contains(event.target as Node)) setOpen(false);
  });
  listen(document, 'open-achievements', () => {
    setOpen(true);
    toggle.focus();
  });

  /* ------------------------------------------------------------ Triggers -- */

  // Generic hook for any module: dispatch `achievement` with the id.
  listen(document, 'achievement', (event) => unlock((event as CustomEvent<string>).detail));
  listen(document, 'themechange', () => unlock('night-shift'));

  listen(document, 'click', (event) => {
    const link = (event.target as HTMLElement | null)?.closest('a[href$="resume.pdf"]');
    if (link) unlock('paper-trail');
  });

  document.querySelectorAll<HTMLDetailsElement>('[data-case-study]').forEach((details) => {
    listen(details, 'toggle', () => {
      if (details.open) unlock('deep-diver');
    });
  });

  listen(document, 'skill-evidence', (event) => {
    const id = (event as CustomEvent<string>).detail;
    if (!state.skills.includes(id)) {
      state.skills.push(id);
      save(state);
    }
    if (state.skills.length >= SKILLS_NEEDED) unlock('fact-checker');
  });

  // Cartographer: every section has crossed the middle of the viewport.
  const sections = Array.from(document.querySelectorAll<HTMLElement>('main > section[id]'));
  const seen = new Set<string>();
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) seen.add(entry.target.id);
      });
      if (seen.size === sections.length) {
        unlock('cartographer');
        observer.disconnect();
      }
    },
    { rootMargin: '-40% 0px -40% 0px' },
  );
  sections.forEach((section) => observer.observe(section));
  cleanups.push(() => observer.disconnect());

  // A beat after arrival, so the first thing a visitor sees is the page, not a toast.
  const hello = window.setTimeout(() => unlock('hello-world'), 2500);
  cleanups.push(() => window.clearTimeout(hello));

  /* ----------------------------------------------------------- Cheat code -- */

  const toggleCheatMode = () => {
    const on = document.documentElement.classList.toggle('cheat-mode');
    // The hero shader reads its colours from CSS; ask it to re-read them.
    document.dispatchEvent(new CustomEvent('accentchange'));
    if (state.unlocked['cheat-code']) {
      toast(
        on ? 'Cheat mode: on' : 'Cheat mode: off',
        on ? '+30 lives. Enter it again to undo.' : 'Back to normal.',
      );
    }
    unlock('cheat-code');
  };

  let progress = 0;
  listen(document, 'keydown', (event) => {
    const { key, target } = event as KeyboardEvent;
    const el = target as HTMLElement | null;
    if (el?.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el?.tagName ?? '')) {
      return;
    }
    const expected = KONAMI[progress];
    const pressed = key.length === 1 ? key.toLowerCase() : key;
    progress = pressed === expected ? progress + 1 : pressed === KONAMI[0] ? 1 : 0;
    if (progress === KONAMI.length) {
      progress = 0;
      toggleCheatMode();
    }
  });

  // Touch alternative: phones have no arrow keys, so five quick taps on the name.
  const name = document.querySelector<HTMLElement>('#hero h1');
  if (name) {
    let taps: number[] = [];
    listen(name, 'click', () => {
      const now = Date.now();
      taps = [...taps.filter((time) => now - time < 2500), now];
      if (taps.length >= 5) {
        taps = [];
        toggleCheatMode();
      }
    });
  }

  render();
  return () => {
    while (cleanups.length) cleanups.pop()?.();
  };
}
