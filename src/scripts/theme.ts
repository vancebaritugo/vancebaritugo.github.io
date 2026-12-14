/**
 * Theme toggle.
 *
 * Deliberately vanilla and tiny: the initial theme is already applied by the
 * blocking script in Base.astro, and hydrating a framework here purely to swap
 * an attribute would mean shipping a runtime on the critical path.
 */
type Theme = 'light' | 'dark';

const STORAGE_KEY = 'theme';

function current(): Theme {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

function apply(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Private browsing or blocked storage — the theme still applies for this
    // page view, it just will not be remembered. Not worth surfacing.
  }
  document.dispatchEvent(new CustomEvent('themechange', { detail: { theme } }));
}

export function toggleTheme(): void {
  const next: Theme = current() === 'dark' ? 'light' : 'dark';
  const root = document.documentElement;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Captured into a local so the narrowing survives to the call site below.
  const startViewTransition = document.startViewTransition?.bind(document);

  if (!startViewTransition || reduced) {
    apply(next);
    return;
  }

  // A soft cross-fade between themes (styled in global.css as `theme-fade`).
  root.classList.add('theme-fade');
  const transition = startViewTransition(() => apply(next));
  void transition.finished.finally(() => root.classList.remove('theme-fade'));
}

export function initTheme(): void {
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]');

  const sync = () => {
    const isDark = current() === 'dark';
    buttons.forEach((button) => {
      button.setAttribute('aria-pressed', String(isDark));
      button.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
    });
  };

  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      toggleTheme();
    });
  });

  document.addEventListener('themechange', sync);
  sync();

  // Follow the OS only while the visitor has not made an explicit choice.
  const media = window.matchMedia('(prefers-color-scheme: light)');
  media.addEventListener('change', (event) => {
    try {
      if (localStorage.getItem(STORAGE_KEY)) return;
    } catch {
      /* storage unavailable — fall through and follow the OS */
    }
    document.documentElement.dataset.theme = event.matches ? 'light' : 'dark';
    sync();
  });
}
