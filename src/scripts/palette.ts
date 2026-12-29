/**
 * Drives the <dialog> in Palette.astro: ⌘K / Ctrl+K (or /) to open, type to
 * filter, arrows to move, Enter to run. A leading `>` swaps the list for the
 * terminal, and ` (backtick) opens straight into it.
 */
import { run, type Line, type TermData } from '../lib/terminal';
import { toggleMotion, toggleRecruiter } from './prefs';
import { copyEmail } from './copy';
import { achievementLines } from './achievements';
import { isTyping } from './typing';

export function initPalette() {
  const dialog = document.querySelector<HTMLDialogElement>('#palette');
  if (!dialog) return;
  const input = dialog.querySelector<HTMLInputElement>('#pal-q')!;
  const glyph = dialog.querySelector<HTMLElement>('.glyph')!;
  const list = dialog.querySelector<HTMLElement>('.list')!;
  const empty = dialog.querySelector<HTMLElement>('.empty')!;
  const term = dialog.querySelector<HTMLElement>('.term')!;
  const lines = dialog.querySelector<HTMLElement>('.lines')!;
  const enter = dialog.querySelector<HTMLElement>('.enter')!;
  const rows = [...list.querySelectorAll<HTMLLIElement>('li')];
  const base = (dialog.dataset.base ?? '/').replace(/\/$/, '');
  let data: TermData | null = null;
  const history: string[] = [];
  let back = 0;

  const visible = () =>
    rows.filter((r) => !r.hidden).map((r) => r.firstElementChild as HTMLElement);

  function render() {
    const q = input.value;
    const termMode = q.startsWith('>');
    glyph.textContent = termMode ? '$' : '/';
    list.hidden = termMode;
    term.hidden = !termMode;
    enter.textContent = termMode ? 'the command' : 'the first match';
    if (termMode) {
      empty.hidden = true;
      return;
    }
    const words = q
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
    for (const r of rows) r.hidden = !words.every((w) => r.dataset.text!.includes(w));
    const shown = visible();
    empty.hidden = shown.length > 0;
    rows.forEach((r) => r.firstElementChild!.classList.remove('active'));
    shown[0]?.classList.add('active');
  }

  function open(prefill = '') {
    if (dialog!.open) return;
    input.value = prefill;
    render();
    dialog!.showModal();
    input.focus();
    document.dispatchEvent(new CustomEvent('palette-open'));
  }

  function close() {
    if (dialog!.open) dialog!.close();
  }

  function print(newLines: Line[]) {
    for (const l of newLines) {
      const div = document.createElement('div');
      div.textContent = l.text;
      if (l.tone !== 'out') div.className = l.tone;
      lines.append(div);
    }
    term.scrollTop = term.scrollHeight;
  }

  function go(to: string) {
    close();
    const url = to.startsWith('/') ? base + to : to;
    if (to.endsWith('.pdf')) window.open(url, '_blank', 'noopener');
    else window.location.href = url;
  }

  function exec(cmdLine: string) {
    data ??= JSON.parse(document.getElementById('term-data')!.textContent!) as TermData;
    if (cmdLine) history.push(cmdLine);
    back = history.length;
    print([{ text: `$ ${cmdLine}`, tone: 'ac' }]);
    const res = run(cmdLine, data);
    print(res.lines);
    document.dispatchEvent(new CustomEvent('term', { detail: cmdLine }));
    input.value = '>';
    switch (res.effect?.kind) {
      case 'clear':
        lines.replaceChildren();
        break;
      case 'exit':
        close();
        break;
      case 'go':
        go(res.effect.to);
        break;
      case 'achievements':
        print(achievementLines());
        break;
      case 'toggle':
        if (res.effect.what === 'motion') toggleMotion();
        else toggleRecruiter();
        print([{ text: 'done.', tone: 'dim' }]);
        break;
    }
  }

  function runCmd(name: string) {
    switch (name) {
      case 'recruiter':
        close();
        toggleRecruiter();
        break;
      case 'motion':
        close();
        toggleMotion();
        break;
      case 'copy':
        void copyEmail();
        close();
        break;
      case 'achievements':
        close();
        document.dispatchEvent(new CustomEvent('open-achievements'));
        break;
      case 'terminal':
        input.value = '>';
        render();
        input.focus();
        break;
    }
  }

  input.addEventListener('input', render);

  input.addEventListener('keydown', (e) => {
    const termMode = input.value.startsWith('>');
    if (e.key === 'Enter') {
      e.preventDefault();
      if (termMode) exec(input.value.slice(1).trim());
      else (list.querySelector('.active') as HTMLElement | null)?.click();
    } else if (termMode && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      back = Math.max(0, Math.min(history.length, back + (e.key === 'ArrowUp' ? -1 : 1)));
      input.value = '>' + (history[back] ?? '');
    } else if (!termMode && e.key === 'ArrowDown') {
      e.preventDefault();
      visible()[0]?.focus();
    }
  });

  list.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const items = visible();
    const i = items.indexOf(document.activeElement as HTMLElement);
    const next = i + (e.key === 'ArrowDown' ? 1 : -1);
    if (next < 0) input.focus();
    else items[Math.min(next, items.length - 1)]?.focus();
  });

  list.addEventListener('click', (e) => {
    const item = (e.target as Element).closest<HTMLElement>('.item');
    if (!item) return;
    if (item.dataset.cmd) runCmd(item.dataset.cmd);
    else close();
  });

  // A click on the backdrop lands on the <dialog> itself.
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) close();
  });

  document.addEventListener('keydown', (e) => {
    // `code` is the physical key, so this also works on non-Latin layouts.
    if (
      (e.metaKey || e.ctrlKey) &&
      !e.altKey &&
      (e.code === 'KeyK' || e.key.toLowerCase() === 'k')
    ) {
      e.preventDefault();
      if (dialog.open) close();
      else open();
      return;
    }
    if (dialog.open || e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
    if (e.key === '`') {
      e.preventDefault();
      open('>');
    } else if (e.key === '/') {
      e.preventDefault();
      open();
    }
  });

  document.addEventListener('click', (e) => {
    const opener = (e.target as Element).closest<HTMLElement>('[data-open-palette]');
    if (opener) open(opener.dataset.openPalette ?? '');
  });
}
