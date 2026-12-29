/**
 * A tiny diagram kit: cards on a 3×3 grid, orthogonal arrows and labels, laid
 * out on a fixed 1000×480 canvas that the page scales to fit (CSS only).
 *
 * Coordinates are canvas pixels. `cx`/`cy` give a card's centre and `L`/`R`/`T`/`B`
 * its edges, so arrows can be written in terms of the cards they join.
 */

export const CARD_W = 220;
export const CARD_H = 84;
export const COLS = [20, 390, 760] as const;
export const ROWS = [20, 190, 360] as const;
export const CANVAS = { w: 1000, h: 480 } as const;

export type Col = 0 | 1 | 2;
export type Row = 0 | 1 | 2;
export type Point = readonly [number, number];

export const cx = (c: Col) => COLS[c] + CARD_W / 2;
export const cy = (r: Row) => ROWS[r] + CARD_H / 2;

export type CardStyle = 'normal' | 'hero' | 'legacy' | 'ext' | 'warn' | 'none';

export type Card = {
  col: Col;
  row: Row;
  title: string;
  sub?: string;
  /** Small accent-coloured third line. */
  note?: string;
  style?: CardStyle;
};

export type Arrow = {
  points: Point[];
  /** Draw an arrowhead at the last point. Default true. */
  head?: boolean;
  /** Dotted, and never carries a moving packet. */
  dashed?: boolean;
};

export type Label = {
  x: number;
  y: number;
  w: number;
  /** `\n` breaks the line. */
  text: string;
  align?: 'left' | 'center' | 'right';
};

export type Zone = { x: number; y: number; w: number; h: number; label: string };

export type Diagram = {
  /** Read out instead of the drawing (role="img"). Write it as a description. */
  description: string;
  /** Shown under the diagram. */
  caption: string;
  zone?: Zone;
  arrows: Arrow[];
  cards: Card[];
  labels: Label[];
};

/** Arrow from points; a terse alternative to `{ points: [...] }`. */
export const a = (...points: Point[]): Arrow => ({ points });

export const card = (
  col: Col,
  row: Row,
  title: string,
  sub?: string,
  style?: CardStyle,
  note?: string,
): Card => ({ col, row, title, sub, style, note });

export const lab = (
  x: number,
  y: number,
  w: number,
  text: string,
  align: Label['align'] = 'center',
): Label => ({ x, y, w, text, align });

/** `M x y L x y …` for SVG paths and CSS offset-path. */
export const pathOf = (points: readonly Point[]) =>
  'M ' + points.map(([x, y]) => `${x} ${y}`).join(' L ');
