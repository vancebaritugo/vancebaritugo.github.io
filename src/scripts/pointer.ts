/**
 * Pointer-driven light: any element with [data-track] gets --mx/--my set to
 * the pointer's position inside it, at most once per frame. The CSS decides
 * what to do with them (the hero dot grid, the step-card spotlights).
 */
import { isCalm } from './prefs';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

export function initPointer() {
  let frame = 0;
  let target: HTMLElement | null = null;
  let x = 0;
  let y = 0;

  document.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse' || isCalm() || reduced.matches) return;
      const el = (e.target as Element).closest<HTMLElement>('[data-track]');
      if (!el) return;
      const r = el.getBoundingClientRect();
      target = el;
      x = e.clientX - r.left;
      y = e.clientY - r.top;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        target?.style.setProperty('--mx', `${x}px`);
        target?.style.setProperty('--my', `${y}px`);
      });
    },
    { passive: true },
  );
}
