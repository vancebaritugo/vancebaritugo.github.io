/**
 * Motion and recruiter mode. Both are classes on <html>, applied before first
 * paint by the inline script in Base.astro; this module flips and persists
 * them. Recruiter mode implies motion off, but doesn't overwrite the visitor's
 * own motion setting, so leaving recruiter mode restores it.
 */

const root = document.documentElement;

function store(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* storage blocked: the setting lasts for this page only */
  }
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export const isRecruiter = () => root.classList.contains('recruiter');
export const isCalm = () => root.classList.contains('calm');

function apply() {
  const recruiter = read('recruiter') === '1';
  root.classList.toggle('recruiter', recruiter);
  root.classList.toggle('calm', recruiter || read('motion') === 'off');
  sync();
}

/** Keep aria-pressed on every toggle in step with the state. */
export function sync() {
  for (const b of document.querySelectorAll<HTMLElement>('[data-toggle="motion"]')) {
    b.setAttribute('aria-pressed', String(!isCalm()));
  }
  for (const b of document.querySelectorAll<HTMLElement>('[data-toggle="recruiter"]')) {
    b.setAttribute('aria-pressed', String(isRecruiter()));
  }
}

export function toggleMotion() {
  store('motion', isCalm() ? null : 'off');
  // Turning motion on from inside recruiter mode means "I want the full site".
  if (isRecruiter() && isCalm()) store('recruiter', null);
  apply();
  document.dispatchEvent(new CustomEvent('motionchange'));
}

export function toggleRecruiter() {
  store('recruiter', isRecruiter() ? null : '1');
  apply();
  document.dispatchEvent(new CustomEvent('recruiterchange'));
}

export function initPrefs() {
  sync();
  document.addEventListener('click', (e) => {
    const t = (e.target as Element).closest<HTMLElement>('[data-toggle]');
    if (!t) return;
    if (t.dataset.toggle === 'motion') toggleMotion();
    if (t.dataset.toggle === 'recruiter') toggleRecruiter();
  });
  // Another tab changed a setting.
  window.addEventListener('storage', (e) => {
    if (e.key === 'motion' || e.key === 'recruiter') apply();
  });
}
