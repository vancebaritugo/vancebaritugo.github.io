/**
 * "Click a skill to see the proof."
 *
 * The evidence itself is matched at build time and already in the HTML; this
 * only shows one panel at a time and keeps aria-expanded in step. Without
 * JavaScript the panels simply stay hidden and the chips read as a list.
 */
export function initSkills(): () => void {
  const chips = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-skill-chip]'));
  if (!chips.length) return () => {};

  const panelFor = (id: string) =>
    document.querySelector<HTMLElement>(`[data-skill-proof="${CSS.escape(id)}"]`);

  const closeAll = () => {
    chips.forEach((chip) => chip.setAttribute('aria-expanded', 'false'));
    document.querySelectorAll<HTMLElement>('[data-skill-proof]').forEach((panel) => {
      panel.hidden = true;
    });
  };

  const onClick = (event: MouseEvent) => {
    const target = event.target as HTMLElement | null;

    if (target?.closest('[data-skill-close]')) {
      const panel = target.closest<HTMLElement>('[data-skill-proof]');
      const chip = panel && chips.find((c) => c.dataset.skillChip === panel.dataset.skillProof);
      closeAll();
      chip?.focus();
      return;
    }

    const chip = target?.closest<HTMLButtonElement>('[data-skill-chip]');
    if (!chip) return;
    const id = chip.dataset.skillChip!;
    const wasOpen = chip.getAttribute('aria-expanded') === 'true';
    closeAll();
    if (wasOpen) return;

    chip.setAttribute('aria-expanded', 'true');
    const panel = panelFor(id);
    if (panel) panel.hidden = false;
    document.dispatchEvent(new CustomEvent('skill-evidence', { detail: id }));
  };

  document.addEventListener('click', onClick);
  return () => document.removeEventListener('click', onClick);
}
