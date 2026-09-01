/**
 * Progressive-enhancement layer: smooth scroll, scroll reveals, pointer effects
 * and nav state.
 *
 * Every function here is additive. The page is complete and usable before any
 * of it runs, and each effect independently opts out under reduced motion,
 * coarse pointers, or missing browser support.
 */
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const hasFinePointer = () =>
  window.matchMedia('(pointer: fine)').matches && window.matchMedia('(hover: hover)').matches;

type Cleanup = () => void;
const cleanups: Cleanup[] = [];

/* -------------------------------------------------------------------------- */
/* Scroll reveals — fallback only                                             */
/* -------------------------------------------------------------------------- */

function initReveals(): void {
  // Browsers with scroll-driven animations handle this in pure CSS; running the
  // observer as well would double up the work for no visual gain.
  if (CSS.supports('animation-timeline: view()')) return;

  const targets = document.querySelectorAll<HTMLElement>('.reveal');
  if (!targets.length) return;

  if (prefersReducedMotion()) {
    targets.forEach((el) => el.classList.add('is-revealed'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-revealed');
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: '0px 0px -12% 0px', threshold: 0.05 },
  );

  targets.forEach((el) => observer.observe(el));
  cleanups.push(() => observer.disconnect());
}

/* -------------------------------------------------------------------------- */
/* Smooth scroll                                                              */
/* -------------------------------------------------------------------------- */

async function initSmoothScroll(): Promise<void> {
  if (prefersReducedMotion() || !hasFinePointer()) return;

  // Dynamically imported so the library is never fetched on touch devices or
  // for visitors who have asked for reduced motion.
  const { default: Lenis } = await import('lenis');
  const lenis = new Lenis({ duration: 1.05, smoothWheel: true });

  let frame = 0;
  const raf = (time: number) => {
    lenis.raf(time);
    frame = requestAnimationFrame(raf);
  };
  frame = requestAnimationFrame(raf);

  // Lenis owns the scroll position, so in-page anchors must go through it.
  const onClick = (event: MouseEvent) => {
    const anchor = (event.target as HTMLElement | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
    if (!anchor) return;
    const id = anchor.getAttribute('href')?.slice(1);
    if (!id) return;
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    lenis.scrollTo(target, { offset: -88 });
    // Keep the URL and focus in sync so the behaviour matches a native jump.
    history.pushState(null, '', `#${id}`);
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  };
  document.addEventListener('click', onClick);

  cleanups.push(() => {
    cancelAnimationFrame(frame);
    document.removeEventListener('click', onClick);
    lenis.destroy();
  });
}

/* -------------------------------------------------------------------------- */
/* Nav: scrolled state + active section                                       */
/* -------------------------------------------------------------------------- */

function initNav(): void {
  const header = document.querySelector<HTMLElement>('[data-site-header]');
  if (header) {
    const sentinel = document.createElement('div');
    sentinel.setAttribute('aria-hidden', 'true');
    sentinel.style.cssText = 'position:absolute;top:0;height:1px;width:1px;';
    document.body.prepend(sentinel);
    const observer = new IntersectionObserver(([entry]) => {
      header.classList.toggle('is-scrolled', !entry.isIntersecting);
    });
    observer.observe(sentinel);
    cleanups.push(() => {
      observer.disconnect();
      sentinel.remove();
    });
  }

  const links = Array.from(
    document.querySelectorAll<HTMLAnchorElement>('[data-nav-link][href^="#"]'),
  );
  if (!links.length) return;

  const byId = new Map(links.map((link) => [link.getAttribute('href')!.slice(1), link]));
  const sections = Array.from(byId.keys())
    .map((id) => document.getElementById(id))
    .filter((el): el is HTMLElement => Boolean(el));

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const link = byId.get(entry.target.id);
        if (!link) return;
        if (entry.isIntersecting) {
          links.forEach((other) => {
            other.classList.remove('is-active');
            other.removeAttribute('aria-current');
          });
          link.classList.add('is-active');
          link.setAttribute('aria-current', 'true');
        }
      });
    },
    // A band across the middle of the viewport: whichever section occupies it
    // is the one the visitor is actually reading.
    { rootMargin: '-45% 0px -50% 0px', threshold: 0 },
  );

  sections.forEach((section) => observer.observe(section));
  cleanups.push(() => observer.disconnect());
}

/* -------------------------------------------------------------------------- */
/* Copy-to-clipboard                                                          */
/* -------------------------------------------------------------------------- */

function initCopyButtons(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((button) => {
    button.addEventListener('click', async () => {
      const value = button.dataset.copy;
      if (!value) return;
      try {
        await navigator.clipboard.writeText(value);
        button.classList.add('is-copied');
        button.setAttribute('aria-label', `Copied ${value} to clipboard`);
        window.setTimeout(() => {
          button.classList.remove('is-copied');
          button.setAttribute('aria-label', `Copy ${value} to clipboard`);
        }, 1800);
      } catch {
        // Clipboard blocked (insecure context or denied permission). The
        // address is visible next to the button, so there is nothing to fix.
      }
    });
  });
}

/* -------------------------------------------------------------------------- */

export function initEffects(): void {
  initReveals();
  initNav();
  initCopyButtons();
  void initSmoothScroll();
}

export function teardownEffects(): void {
  while (cleanups.length) cleanups.pop()?.();
}
