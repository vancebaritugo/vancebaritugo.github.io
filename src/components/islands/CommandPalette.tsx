import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toggleTheme } from '../../scripts/theme';

// The terminal (and the resume data its interpreter reads) is only fetched
// once someone actually opens it.
const Terminal = lazy(() => import('./Terminal'));

type Mode = 'palette' | 'terminal';

export type PaletteSection = { id: string; label: string };

export type PaletteProps = {
  sections: readonly PaletteSection[];
  email: string;
  resumeUrl: string;
  links: { label: string; href: string }[];
};

type Command = {
  id: string;
  label: string;
  group: 'Navigate' | 'Actions' | 'Links';
  hint?: string;
  keywords?: string;
  /** Run without closing the dialog (used to switch into terminal mode). */
  stay?: boolean;
  run: () => void;
};

/**
 * Rank a command against the query.
 *
 * Subsequence matching (so "expr" finds "Experience") with a bonus for
 * contiguous runs and for matches at the start of a word, which is what makes
 * short queries land on the command you actually meant.
 */
function score(haystack: string, needle: string): number {
  if (!needle) return 1;
  const target = haystack.toLowerCase();
  const query = needle.toLowerCase();

  const direct = target.indexOf(query);
  if (direct === 0) return 1000;
  if (direct > 0) return 700 - direct;

  let value = 0;
  let cursor = 0;
  let streak = 0;
  for (const char of query) {
    const found = target.indexOf(char, cursor);
    if (found === -1) return 0;
    streak = found === cursor ? streak + 1 : 0;
    value += 10 + streak * 4 + (found === 0 || target[found - 1] === ' ' ? 6 : 0);
    cursor = found + 1;
  }
  return value;
}

function goToSection(id: string): void {
  // Route through the real nav link when one exists so the smooth-scroll layer
  // stays in charge of the scroll position; otherwise fall back to native.
  const link = document.querySelector<HTMLAnchorElement>(
    `[data-nav-link][href="#${CSS.escape(id)}"]`,
  );
  if (link) {
    link.click();
    return;
  }
  const target = document.getElementById(id);
  if (!target) return;
  target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  history.pushState(null, '', `#${id}`);
}

export default function CommandPalette({ sections, email, resumeUrl, links }: PaletteProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const [mode, setMode] = useState<Mode>('palette');
  const [seed, setSeed] = useState('');
  // Which mode the next open should start in (the backtick shortcut opens
  // straight into the terminal).
  const pendingModeRef = useRef<Mode>('palette');

  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  const close = useCallback(() => setOpen(false), []);

  const commands = useMemo<Command[]>(() => {
    const navigation: Command[] = sections.map((section) => ({
      id: `nav:${section.id}`,
      label: section.label,
      group: 'Navigate',
      hint: `#${section.id}`,
      run: () => goToSection(section.id),
    }));

    const actions: Command[] = [
      {
        id: 'action:theme',
        label: 'Toggle theme',
        group: 'Actions',
        keywords: 'dark light mode appearance',
        hint: 'Light / Dark',
        run: () => toggleTheme(),
      },
      {
        id: 'action:copy-email',
        label: 'Copy email address',
        group: 'Actions',
        keywords: `mail contact ${email}`,
        hint: email,
        run: () => {
          navigator.clipboard
            .writeText(email)
            .then(() => {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1800);
            })
            .catch(() => {
              // Clipboard unavailable; the address is shown in the hint anyway.
            });
        },
      },
      {
        id: 'action:resume',
        label: 'Download resume (PDF)',
        group: 'Actions',
        keywords: 'cv pdf download',
        run: () => {
          document.dispatchEvent(new CustomEvent('achievement', { detail: 'paper-trail' }));
          window.open(resumeUrl, '_blank', 'noopener');
        },
      },
      {
        id: 'action:terminal',
        label: 'Open terminal',
        group: 'Actions',
        keywords: 'shell cli console bash command line hacker >',
        hint: '> or `',
        stay: true,
        run: () => {
          setSeed('');
          setMode('terminal');
        },
      },
      {
        id: 'action:brief',
        label: 'Toggle 60-second view',
        group: 'Actions',
        keywords: 'tldr summary short brief recruiter quick highlights',
        hint: 'Highlights only',
        run: () => document.dispatchEvent(new CustomEvent('toggle-brief-view')),
      },
      {
        id: 'action:achievements',
        label: 'Show achievements',
        group: 'Actions',
        keywords: 'trophy game progress secrets',
        hint: '🏆',
        run: () => document.dispatchEvent(new CustomEvent('open-achievements')),
      },
    ];

    const external: Command[] = links.map((link) => ({
      id: `link:${link.href}`,
      label: `Open ${link.label}`,
      group: 'Links',
      keywords: link.href,
      run: () => window.open(link.href, '_blank', 'noopener,noreferrer'),
    }));

    return [...navigation, ...actions, ...external];
  }, [sections, email, resumeUrl, links]);

  const results = useMemo(() => {
    const scored = commands
      .map((command) => ({
        command,
        value: score(`${command.label} ${command.keywords ?? ''}`, query.trim()),
      }))
      .filter((entry) => entry.value > 0);
    scored.sort((a, b) => b.value - a.value);
    return scored.map((entry) => entry.command);
  }, [commands, query]);

  const grouped = useMemo(() => {
    const order: Command['group'][] = ['Navigate', 'Actions', 'Links'];
    // Index against the flat result list so keyboard selection and render order
    // can never disagree.
    let cursor = 0;
    return order
      .map((group) => ({
        group,
        items: results
          .filter((command) => command.group === group)
          .map((command) => ({ command, index: cursor++ })),
      }))
      .filter((section) => section.items.length > 0);
  }, [results]);

  // Global shortcut.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const isToggle = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k';
      if (isToggle) {
        event.preventDefault();
        setOpen((value) => !value);
        return;
      }
      // "/" is a familiar search shortcut and "`" opens the terminal (the
      // classic game-console key), but neither may steal real typing.
      if ((event.key === '/' || event.key === '`') && !open) {
        const target = event.target as HTMLElement | null;
        const typing =
          target?.isContentEditable ||
          ['INPUT', 'TEXTAREA', 'SELECT'].includes(target?.tagName ?? '');
        if (typing) return;
        event.preventDefault();
        pendingModeRef.current = event.key === '`' ? 'terminal' : 'palette';
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  // Let any element on the page open the palette.
  useEffect(() => {
    const onOpen = () => setOpen(true);
    const onOpenTerminal = () => {
      pendingModeRef.current = 'terminal';
      setOpen(true);
    };
    document.addEventListener('open-command-palette', onOpen);
    document.addEventListener('open-terminal', onOpenTerminal);
    return () => {
      document.removeEventListener('open-command-palette', onOpen);
      document.removeEventListener('open-terminal', onOpenTerminal);
    };
  }, []);

  useEffect(() => {
    if (!open) {
      restoreFocusRef.current?.focus?.();
      restoreFocusRef.current = null;
      return;
    }
    restoreFocusRef.current = document.activeElement as HTMLElement | null;
    document.dispatchEvent(new CustomEvent('achievement', { detail: 'power-user' }));
    setQuery('');
    setActiveIndex(0);
    setSeed('');
    setMode(pendingModeRef.current);
    pendingModeRef.current = 'palette';
    // Focus after paint so the dialog is mounted and scroll lock has applied.
    const id = requestAnimationFrame(() => inputRef.current?.focus());

    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      cancelAnimationFrame(id);
      document.body.style.overflow = overflow;
    };
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  // Keep the highlighted row in view during keyboard navigation.
  useEffect(() => {
    if (!open) return;
    const node = listRef.current?.querySelector<HTMLElement>('[data-active="true"]');
    node?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  const onDialogKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    // The terminal owns every other key (arrows are history, Tab completes).
    if (mode === 'terminal') return;
    if (event.key === 'ArrowDown' || (event.key === 'n' && event.ctrlKey)) {
      event.preventDefault();
      setActiveIndex((index) => (results.length ? (index + 1) % results.length : 0));
      return;
    }
    if (event.key === 'ArrowUp' || (event.key === 'p' && event.ctrlKey)) {
      event.preventDefault();
      setActiveIndex((index) =>
        results.length ? (index - 1 + results.length) % results.length : 0,
      );
      return;
    }
    if (event.key === 'Home') {
      event.preventDefault();
      setActiveIndex(0);
      return;
    }
    if (event.key === 'End') {
      event.preventDefault();
      setActiveIndex(Math.max(results.length - 1, 0));
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      const command = results[activeIndex];
      if (!command) return;
      if (command.stay) {
        command.run();
        return;
      }
      close();
      // Run after the dialog unmounts so scroll lock is lifted before a
      // command tries to scroll the page.
      requestAnimationFrame(() => command.run());
      return;
    }
    if (event.key === 'Tab') {
      // Single focusable element, so the trap is just: stay put.
      event.preventDefault();
      inputRef.current?.focus();
    }
  };

  if (!open) return null;

  // Keyboard hints are noise on a touch device, where the palette is the
  // primary navigation rather than a shortcut.
  const hint =
    typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
      ? 'Tap to select'
      : '↑↓ navigate · ↵ select';

  const activeId = results[activeIndex] ? `cmd-${results[activeIndex].id}` : undefined;

  return (
    <div
      className="fixed inset-0 z-100 flex items-start justify-center px-4 pt-[12vh] sm:pt-[16vh]"
      role="presentation"
      // Keeps the smooth-scroll layer from scrolling the page behind the dialog.
      data-lenis-prevent
      onKeyDown={onDialogKeyDown}
    >
      <div
        className="absolute inset-0 bg-black/55 backdrop-blur-sm motion-safe:animate-[fade-in_180ms_ease-out]"
        onClick={close}
        aria-hidden="true"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={mode === 'terminal' ? 'Terminal' : 'Command palette'}
        className={`surface-card border-border-strong relative w-full overflow-hidden ${mode === 'terminal' ? 'max-w-2xl' : 'max-w-xl'} shadow-2xl motion-safe:animate-[palette-in_220ms_var(--ease-out-soft)]`}
      >
        {mode === 'terminal' ? (
          <>
            <div className="border-border-base bg-bg-subtle flex items-center gap-3 border-b px-4 py-2.5">
              <span className="flex gap-1.5" aria-hidden="true">
                <span className="size-2.5 rounded-full bg-[#ff5f57]" />
                <span className="size-2.5 rounded-full bg-[#febc2e]" />
                <span className="size-2.5 rounded-full bg-[#28c840]" />
              </span>
              <span className="text-text-faint flex-1 text-center font-mono text-[11px]">
                vance@portfolio — sh
              </span>
              <button
                type="button"
                onClick={() => {
                  setMode('palette');
                  requestAnimationFrame(() => inputRef.current?.focus());
                }}
                className="text-text-faint hover:text-text-base font-mono text-[11px]"
              >
                exit
              </button>
            </div>
            <Suspense
              fallback={
                <p className="text-text-faint min-h-[18rem] px-4 py-3 font-mono text-[13px]">
                  booting shell…
                </p>
              }
            >
              <Terminal
                initialInput={seed}
                resumeUrl={resumeUrl}
                onExit={() => {
                  setMode('palette');
                  requestAnimationFrame(() => inputRef.current?.focus());
                }}
                onClose={close}
                onNavigate={goToSection}
              />
            </Suspense>
          </>
        ) : (
          <>
            <div className="border-border-base flex items-center gap-3 border-b px-4">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="text-text-faint shrink-0"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" strokeLinecap="round" />
              </svg>
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => {
                  const { value } = event.target;
                  // A leading ">" switches to the terminal, as in an editor's palette.
                  if (value.startsWith('>')) {
                    setSeed(value.slice(1));
                    setMode('terminal');
                    setQuery('');
                    return;
                  }
                  setQuery(value);
                }}
                type="text"
                role="combobox"
                aria-expanded="true"
                aria-controls="command-palette-list"
                aria-activedescendant={activeId}
                aria-autocomplete="list"
                placeholder="Jump to a section, grab the PDF… or type > for a terminal"
                className="text-fluid-base text-text-base placeholder:text-text-faint w-full bg-transparent py-4 outline-none"
              />
              <kbd className="border-border-base text-text-faint hidden shrink-0 rounded border px-1.5 py-0.5 font-mono text-[11px] sm:block">
                esc
              </kbd>
            </div>

            <ul
              ref={listRef}
              id="command-palette-list"
              role="listbox"
              aria-label="Commands"
              className="max-h-[min(24rem,50vh)] overflow-y-auto overscroll-contain p-2"
            >
              {grouped.length === 0 && (
                <li className="text-fluid-sm text-text-muted px-3 py-8 text-center">
                  No matches for “{query}”
                </li>
              )}
              {grouped.map((section) => (
                <li key={section.group}>
                  <p className="text-text-faint px-3 pt-3 pb-1.5 font-mono text-[11px] tracking-[0.14em] uppercase">
                    {section.group}
                  </p>
                  <ul role="group" aria-label={section.group}>
                    {section.items.map(({ command, index }) => {
                      const isActive = index === activeIndex;
                      return (
                        <li key={command.id}>
                          <button
                            id={`cmd-${command.id}`}
                            role="option"
                            aria-selected={isActive}
                            data-active={isActive}
                            type="button"
                            onMouseMove={() => setActiveIndex(index)}
                            onClick={() => {
                              if (command.stay) {
                                command.run();
                                return;
                              }
                              close();
                              requestAnimationFrame(() => command.run());
                            }}
                            className={`text-fluid-sm flex w-full items-center justify-between gap-4 rounded-lg px-3 py-2.5 text-left transition-colors duration-100 ${
                              isActive
                                ? 'bg-accent text-accent-contrast'
                                : 'text-text-base hover:bg-bg-subtle'
                            }`}
                          >
                            <span className="truncate">{command.label}</span>
                            {command.hint && (
                              <span
                                className={`shrink-0 truncate font-mono text-[11px] ${
                                  isActive ? 'opacity-80' : 'text-text-faint'
                                }`}
                              >
                                {command.hint}
                              </span>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </li>
              ))}
            </ul>
          </>
        )}

        <div
          className="border-border-base text-text-faint flex items-center justify-between border-t px-4 py-2.5 font-mono text-[11px]"
          aria-live="polite"
        >
          <span>
            {copied
              ? 'Copied to clipboard'
              : mode === 'terminal'
                ? 'type help · tab completes · ↑↓ history'
                : hint}
          </span>
          <span className="hidden sm:inline">
            {mode === 'terminal' ? 'esc to close' : '> terminal · ⌘K'}
          </span>
        </div>
      </div>
    </div>
  );
}
