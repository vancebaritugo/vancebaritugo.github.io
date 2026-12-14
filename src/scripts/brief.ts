/**
 * The 60-second view: one switch that collapses the page to its highlights.
 *
 * The state lives on <html data-view>, applied before first paint by the
 * blocking script in Base.astro, so a returning visitor who chose the short
 * version never sees the long one flash first. CSS does the hiding
 * (`.brief-hide`); this module only flips the attribute and keeps every toggle
 * button's label and pressed state honest.
 */
const STORAGE_KEY = 'view';

const isBrief = () => document.documentElement.dataset.view === 'brief';

function sync(): void {
  const on = isBrief();
  document.querySelectorAll<HTMLElement>('[data-brief-toggle]').forEach((button) => {
    button.setAttribute('aria-pressed', String(on));
  });
  document.querySelectorAll<HTMLElement>('[data-brief-label]').forEach((label) => {
    label.textContent = on
      ? 'Showing the 60-second view. Back to the full story'
      : 'Short on time? Switch to the 60-second view';
  });
  document.querySelectorAll<HTMLElement>('[data-brief-short]').forEach((label) => {
    label.textContent = on ? 'Full view' : '60s view';
  });
}

export function setBrief(on: boolean): void {
  document.documentElement.dataset.view = on ? 'brief' : 'full';
  try {
    localStorage.setItem(STORAGE_KEY, on ? 'brief' : 'full');
  } catch {
    // Storage blocked: the view still applies, it just will not persist.
  }
  sync();
  if (on) document.dispatchEvent(new CustomEvent('achievement', { detail: 'speed-runner' }));
}

export function initBrief(): () => void {
  const onClick = (event: MouseEvent) => {
    const toggle = (event.target as HTMLElement | null)?.closest('[data-brief-toggle]');
    if (!toggle) return;
    setBrief(!isBrief());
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
