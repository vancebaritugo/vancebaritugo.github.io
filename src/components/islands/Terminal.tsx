import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  complete,
  execute,
  formatCwd,
  welcome,
  type Effect,
  type Line,
  type Seg,
  type Tone,
} from '../../lib/terminal';
import { toggleTheme } from '../../scripts/theme';

/**
 * The command palette's terminal mode. Lazy-loaded: the interpreter and the
 * resume data it reads only download once a visitor types `>` or opens it.
 * All command logic lives in `lib/terminal.ts`; this file only renders output
 * and carries out the side effects the interpreter asks for.
 */
type Entry = { id: number; cwd?: string; input?: string; lines: Line[] };

export type TerminalProps = {
  initialInput?: string;
  resumeUrl: string;
  /** Back to the normal palette. */
  onExit: () => void;
  /** Close the whole dialog. */
  onClose: () => void;
  /** Scroll the page to a section; called after the dialog has closed. */
  onNavigate: (id: string) => void;
};

const toneClass: Record<Tone, string> = {
  accent: 'text-accent',
  muted: 'text-text-faint',
  ok: 'text-accent-2',
  err: 'text-red-400',
  warn: 'text-amber-400',
  strong: 'text-text-base font-bold',
  mark: 'bg-accent-2/25 text-text-base rounded-sm',
};

let nextId = 0;

export default function Terminal({
  initialInput = '',
  resumeUrl,
  onExit,
  onClose,
  onNavigate,
}: TerminalProps) {
  const [entries, setEntries] = useState<Entry[]>(() => [{ id: nextId++, lines: welcome }]);
  const [cwd, setCwd] = useState<string[]>([]);
  const [input, setInput] = useState(initialInput.trimStart());
  const [history, setHistory] = useState<string[]>([]);
  const historyIndex = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const ranOnce = useRef(false);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Keep the prompt in view as output grows.
  useLayoutEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [entries]);

  const apply = (effects: Effect[]) => {
    let navigateTo: string | null = null;
    for (const effect of effects) {
      switch (effect.type) {
        case 'clear':
          setEntries([]);
          break;
        case 'exit':
          onExit();
          break;
        case 'close':
          onClose();
          break;
        case 'navigate':
          navigateTo = effect.id;
          break;
        case 'open':
          if (effect.url.startsWith('mailto:')) window.location.href = effect.url;
          else window.open(effect.url, '_blank', 'noopener,noreferrer');
          break;
        case 'copy':
          navigator.clipboard?.writeText(effect.text).catch(() => {
            /* the address is printed anyway */
          });
          break;
        case 'event':
          if (effect.name === 'toggle-theme') toggleTheme();
          else document.dispatchEvent(new CustomEvent(effect.name, { detail: effect.detail }));
          break;
      }
    }
    // After the dialog unmounts, so scroll lock is lifted before scrolling.
    if (navigateTo) {
      const id = navigateTo;
      requestAnimationFrame(() => requestAnimationFrame(() => onNavigate(id)));
    }
  };

  const run = (raw: string) => {
    const value = raw.trim();
    const prompt = formatCwd(cwd);
    if (!value) {
      setEntries((list) => [...list, { id: nextId++, cwd: prompt, input: '', lines: [] }]);
      return;
    }
    const nextHistory = [...history, value];
    setHistory(nextHistory);
    historyIndex.current = null;

    const result = execute(value, { cwd, history: nextHistory, resumeUrl });
    if (result.cwd) setCwd(result.cwd);
    setEntries((list) => [
      ...list,
      { id: nextId++, cwd: prompt, input: value, lines: result.lines },
    ]);
    apply(result.effects);

    if (!ranOnce.current) {
      ranOnce.current = true;
      document.dispatchEvent(new CustomEvent('achievement', { detail: 'root-access' }));
    }
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      run(input);
      setInput('');
      return;
    }
    if (event.key === 'Tab') {
      event.preventDefault();
      const { value, options } = complete(input, cwd);
      if (value !== undefined) setInput(value);
      if (options && options.length > 1) {
        setEntries((list) => [
          ...list,
          {
            id: nextId++,
            cwd: formatCwd(cwd),
            input,
            lines: [
              options.map((option, i) => ({ text: (i ? '   ' : '') + option, tone: 'muted' })),
            ],
          },
        ]);
      }
      return;
    }
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      if (!history.length) return;
      event.preventDefault();
      const current = historyIndex.current ?? history.length;
      const next =
        event.key === 'ArrowUp' ? Math.max(current - 1, 0) : Math.min(current + 1, history.length);
      historyIndex.current = next;
      setInput(history[next] ?? '');
      return;
    }
    if (event.key.toLowerCase() === 'l' && event.ctrlKey) {
      event.preventDefault();
      setEntries([]);
      return;
    }
    if (event.key.toLowerCase() === 'c' && event.ctrlKey && !window.getSelection()?.toString()) {
      event.preventDefault();
      setEntries((list) => [
        ...list,
        { id: nextId++, cwd: formatCwd(cwd), input: `${input}^C`, lines: [] },
      ]);
      setInput('');
      return;
    }
    // Backspace on an empty prompt steps back out to the palette, like
    // deleting the `>` in an editor's command palette.
    if (event.key === 'Backspace' && !input) {
      event.preventDefault();
      onExit();
    }
  };

  const renderSeg = (seg: Seg, key: number): ReactNode => {
    if (typeof seg === 'string') return <span key={key}>{seg}</span>;
    const className = seg.tone ? toneClass[seg.tone] : undefined;
    if (seg.href) {
      return (
        <a
          key={key}
          href={seg.href}
          target={seg.href.startsWith('mailto:') ? undefined : '_blank'}
          rel="noopener noreferrer"
          className={`${className ?? ''} underline decoration-dotted underline-offset-2 hover:decoration-solid`}
        >
          {seg.text}
        </a>
      );
    }
    if (seg.run) {
      const command = seg.run;
      return (
        <button
          key={key}
          type="button"
          onClick={() => {
            run(command);
            inputRef.current?.focus();
          }}
          className={`${className ?? ''} cursor-pointer whitespace-pre underline decoration-dotted underline-offset-2 hover:decoration-solid`}
        >
          {seg.text}
        </button>
      );
    }
    return (
      <span key={key} className={className}>
        {seg.text}
      </span>
    );
  };

  const prompt = (path: string) => (
    <>
      <span className="text-accent-2">vance@portfolio</span>
      <span className="text-text-faint">:</span>
      <span className="text-accent">{path}</span>
      <span className="text-text-faint">$ </span>
    </>
  );

  return (
    <div
      className="flex max-h-[min(30rem,62vh)] min-h-[18rem] flex-col"
      onMouseUp={() => {
        // Click anywhere to type, but never steal a text selection.
        if (!window.getSelection()?.toString()) inputRef.current?.focus();
      }}
    >
      <div
        ref={scrollRef}
        role="log"
        aria-live="polite"
        aria-label="Terminal output"
        className="flex-1 overflow-y-auto overscroll-contain px-4 pt-3 pb-1 font-mono text-[13.5px] leading-relaxed sm:text-[13px]"
      >
        {entries.map((entry) => (
          <div key={entry.id} className="mb-1.5">
            {entry.input !== undefined && (
              <div className="break-words whitespace-pre-wrap">
                {prompt(entry.cwd ?? '~')}
                <span className="text-text-base">{entry.input}</span>
              </div>
            )}
            {entry.lines.map((line, index) => (
              <div
                key={index}
                className="text-text-muted min-h-[1.2em] break-words whitespace-pre-wrap"
              >
                {line.map(renderSeg)}
              </div>
            ))}
          </div>
        ))}

        <label className="flex items-baseline whitespace-pre">
          <span className="shrink-0">{prompt(formatCwd(cwd))}</span>
          <span className="sr-only">Terminal command</span>
          <input
            ref={inputRef}
            value={input}
            onChange={(event) => {
              setInput(event.target.value);
              historyIndex.current = null;
            }}
            onKeyDown={onKeyDown}
            type="text"
            autoCapitalize="off"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="go"
            // 16px on phones: iOS Safari zooms the whole page into any input
            // smaller than that, and leaves the visitor to pinch back out.
            className="text-text-base caret-accent min-w-0 flex-1 bg-transparent text-base outline-none sm:text-[13px]"
          />
        </label>
      </div>
    </div>
  );
}
