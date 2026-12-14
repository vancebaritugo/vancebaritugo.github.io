/**
 * The 60-second view: one switch that collapses the page to its highlights.
 *
 * The state lives on <html data-view>, applied before first paint by the
 * blocking script in Base.astro, so a returning visitor who chose the short
 * version never sees the long one flash first. CSS does the hiding
 * (`.brief-hide`); this module flips the attribute, keeps every toggle's label
 * and state honest, and makes the switch feel calm rather than jarring:
 *
 * - the reader's place is kept: whatever was under their eyes stays there,
 *   instead of the page jumping as content above it collapses;
 * - what disappears fades out and what returns fades in, on the live page,
 *   and it is instant under reduced motion.
 */
const STORAGE_KEY = 'view';

const isBrief = () => document.documentElement.dataset.view === 'brief';

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function sync(): void {
  const on = isBrief();
  document.querySelectorAll<HTMLElement>('[data-brief-toggle]').forEach((toggle) => {
    if (toggle.getAttribute('role') === 'switch') toggle.setAttribute('aria-checked', String(on));
    else toggle.setAttribute('aria-pressed', String(on));
  });
  document.querySelectorAll<HTMLElement>('[data-brief-label]').forEach((label) => {
    label.textContent = on
      ? 'You’re reading the 60-second version'
      : 'Short on time? Read the 60-second version';
  });
  document.querySelectorAll<HTMLElement>('[data-brief-sub]').forEach((label) => {
    label.textContent = on
      ? 'Results only. Switch off to see the full story.'
      : 'Just the results, in about a minute. Switch back any time.';
  });
  document.querySelectorAll<HTMLElement>('[data-brief-short]').forEach((label) => {
    label.textContent = on ? 'Full view' : '60s view';
  });
}

/**
 * Pick what should stay put on screen. A toggle that lives in the page (the
 * hero switch) anchors itself; one in a fixed bar (header, banner) or the
 * palette anchors to the section the visitor is currently reading.
 */
function pickAnchor(trigger: Element | null): Element | null {
  const inFixedChrome = trigger?.closest('[data-site-header], .brief-banner, [role="dialog"]');
  if (trigger && !inFixedChrome) return trigger;
  const line = window.innerHeight * 0.35;
  return (
    Array.from(document.querySelectorAll('main > section')).find((section) => {
      const rect = section.getBoundingClientRect();
      return rect.top <= line && rect.bottom > line;
    }) ?? null
  );
}

const LEAVE_MS = 200;
const ENTER_MS = 380;
let pending = 0;
let entering = 0;

/**
 * Flip the view. Everything stays live (no view transition: those freeze the
 * page behind a screenshot, which paused the hero animation and then made it
 * jump). Instead:
 *
 * - turning ON: the content that is about to go fades out in place, then is
 *   removed in one step;
 * - turning OFF: the content comes back and fades in;
 * - either way the reader's place is held, so the page never lurches.
 */
export function setBrief(on: boolean, trigger: Element | null = null): void {
  const root = document.documentElement;
  const anchor = pickAnchor(trigger);

  const commit = () => {
    const before = anchor?.getBoundingClientRect().top ?? 0;
    root.dataset.view = on ? 'brief' : 'full';
    try {
      localStorage.setItem(STORAGE_KEY, on ? 'brief' : 'full');
    } catch {
      // Storage blocked: the view still applies, it just will not persist.
    }
    sync();
    // Hold the anchor where it was, so the page does not lurch.
    if (anchor) {
      const delta = anchor.getBoundingClientRect().top - before;
      if (Math.abs(delta) > 1) window.scrollBy({ top: delta, behavior: 'instant' });
    }
  };

  window.clearTimeout(pending);
  window.clearTimeout(entering);
  root.classList.remove('brief-leaving', 'brief-entering');

  if (reducedMotion()) {
    commit();
  } else if (on) {
    root.classList.add('brief-leaving');
    // Collapse only once the fade-out has actually finished. A fixed timer
    // alone can fire before a slow device has painted the fade at all, so it
    // stays only as a fallback in case no transition runs (nothing to hide).
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      window.clearTimeout(pending);
      commit();
      root.classList.remove('brief-leaving');
    };
    pending = window.setTimeout(finish, LEAVE_MS + 400);
    requestAnimationFrame(() => {
      const fading = Array.from(document.querySelectorAll('.brief-hide'))
        .flatMap((el) => el.getAnimations())
        .filter((animation) => animation.playState === 'running');
      if (!fading.length) return finish();
      void Promise.all(fading.map((animation) => animation.finished.catch(() => undefined))).then(
        finish,
      );
    });
  } else {
    commit();
    root.classList.add('brief-entering');
    entering = window.setTimeout(() => root.classList.remove('brief-entering'), ENTER_MS);
  }

  if (on) document.dispatchEvent(new CustomEvent('achievement', { detail: 'speed-runner' }));
}

export function initBrief(): () => void {
  const onClick = (event: MouseEvent) => {
    const toggle = (event.target as HTMLElement | null)?.closest('[data-brief-toggle]');
    if (!toggle) return;
    setBrief(!isBrief(), toggle);
  };
  const onToggle = () => setBrief(!isBrief());

  document.addEventListener('click', onClick);
  document.addEventListener('toggle-brief-view', onToggle);
  sync();

  return () => {
    document.removeEventListener('click', onClick);
    document.removeEventListener('toggle-brief-view', onToggle);
  };
}
