/**
 * Foundational design tokens + 12-column layout grid.
 * Every component and scene should read from here — never hard-code colors,
 * sizes, strokes, radii or positions.
 *
 * Canvas: 1920×1080 @ 30fps.
 */

import type { CSSProperties } from 'react';

// ─── Video ──────────────────────────────────────────────────────────────────

export const video = {
  width: 1920,
  height: 1080,
  fps: 30,
} as const;

// ─── Colors (switchable theme) ──────────────────────────────────────────────

import { DEFAULT_THEME, themeNames, themes, type ColorTokens, type ShadowTokens, type ThemeName, type ThemeStyle } from './themes';
import { contrastRatio } from './contrast';

export { DEFAULT_THEME, themeNames, themes };
export type { ColorTokens, ShadowTokens, ThemeName };

/**
 * LIVE colour tokens. This is one object for the lifetime of the page; `setTheme()`
 * rewrites its values in place. So:
 *   ✔ read `theme.colors.primary` (or `colors.primary`) while RENDERING
 *   ✘ never copy a colour into a module-level constant — it would stay frozen on the
 *     theme that was active when the file loaded.
 * Colours are the ONLY thing a theme changes; fonts, radius, stroke, spacing and
 * motion are the same in every theme.
 */
export const colors: ColorTokens = { ...themes[DEFAULT_THEME].colors };

/** Soft elevation for cards and panels (rewritten by `setTheme()` like `colors`). */
export const shadows: ShadowTokens = { ...themes[DEFAULT_THEME].shadows };

/**
 * LIVE shape settings (radius and line ends), rewritten by `setTheme()` like `colors`.
 * Read them while rendering through `theme.radius`, `theme.lineCap`, `theme.lineJoin`.
 */
type LiveStyle = Pick<ThemeStyle, 'radius' | 'strokeWidth' | 'lineCap' | 'lineJoin'>;
const liveStyleOf = (s: ThemeStyle): LiveStyle => ({ radius: s.radius, strokeWidth: s.strokeWidth, lineCap: s.lineCap, lineJoin: s.lineJoin });
export const style: LiveStyle = liveStyleOf(themes[DEFAULT_THEME].style);

let activeTheme: ThemeName = DEFAULT_THEME;

/** Switch the palette. Unknown names fall back to the default theme. Idempotent. */
export const setTheme = (name: ThemeName | string | undefined): ThemeName => {
  const next: ThemeName = name && name in themes ? (name as ThemeName) : DEFAULT_THEME;
  // Compared as plain strings so this stays valid whether one theme or many are active.
  if ((next as string) !== (activeTheme as string)) {
    Object.assign(colors, themes[next].colors);
    Object.assign(shadows, themes[next].shadows);
    Object.assign(style, liveStyleOf(themes[next].style));
    Object.assign(fonts, themes[next].style.fonts);
    activeTheme = next;
  }
  return activeTheme;
};

export const getTheme = (): ThemeName => activeTheme;

// ─── Colour functions: ask the theme for a readable colour instead of choosing one ───

/**
 * Readable text colour for a fill drawn in the active theme: the best of `onAccent`, `ink` and `text` for that fill.
 * Use it whenever the fill is NOT a plain theme colour: a mix, a ramp, a gradient stop or a translucent tint.
 * (For a plain accent fill such as `colors.primary`, `colors.onAccent` is already guaranteed to read by `npm run theme:contrast`.)
 * Reads the live palette, so call it while rendering.
 */
export const onFill = (fill: string): string => {
  // onAccent and ink are both dark in dark themes, so the full text colour must be a candidate too.
  const candidates = [colors.onAccent, colors.ink, colors.text];
  return candidates.reduce((best, c) => (contrastRatio(c, fill) > contrastRatio(best, fill) ? c : best), candidates[0]);
};

/**
 * Secondary-text colour for a surface: `textMuted` when it reads well on that surface (4.5:1), otherwise the full text colour.
 * Use it for captions and labels on custom surfaces. Never use `colors.muted` for text.
 */
export const captionOn = (surface: string): string => (contrastRatio(colors.textMuted, surface) >= 4.5 ? colors.textMuted : colors.text);

// ─── Typography ─────────────────────────────────────────────────────────────

/** LIVE typefaces, rewritten in place by `setTheme()` (read `theme.fonts.heading` while rendering). */
export const fonts: ThemeStyle['fonts'] = { ...themes[DEFAULT_THEME].style.fonts };

/** Type scale in px, tuned for legibility at 1080p. */
export const fontSizes = {
  display: 120, // hero numbers, single-word statements
  h1: 80, // scene titles
  h2: 56, // section / card titles
  h3: 40, // emphasis, large data labels
  body: 32, // sentences, data values
  label: 24, // category labels, captions under visuals
  caption: 20, // footnotes, sources — smallest allowed size
} as const;

export const fontWeights = {
  regular: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
} as const;

export const lineHeights = {
  tight: 1.1, // display & headings
  snug: 1.25,
  normal: 1.45, // body copy
} as const;

export const letterSpacing = {
  tight: '-0.02em', // display & h1
  normal: '0',
  wide: '0.08em', // uppercase kickers
} as const;

// ─── Shape ──────────────────────────────────────────────────────────────────

/** Line weight is per theme: read `theme.strokeWidth` (live). See `ThemeStyle` in themes.ts. */

/** Corner radius is per theme: read `theme.radius` (live). See `ThemeStyle` in themes.ts. */

// ─── Spacing ────────────────────────────────────────────────────────────────

/** 8px base unit. Use space(n) for paddings/gaps so everything snaps to it. */
export const SPACE_UNIT = 8;
export const space = (n: number): number => n * SPACE_UNIT;

// ─── 12-column grid ─────────────────────────────────────────────────────────

const COLUMNS = 12;
const MARGIN_X = 96;
const MARGIN_Y = 96;
const GUTTER = 32;

const CONTENT_WIDTH = video.width - MARGIN_X * 2; // 1728
const CONTENT_HEIGHT = video.height - MARGIN_Y * 2; // 888
const COLUMN_WIDTH = (CONTENT_WIDTH - GUTTER * (COLUMNS - 1)) / COLUMNS; // ≈114.67

export interface GridRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

const assertColumns = (col: number, span: number): void => {
  if (!Number.isInteger(col) || !Number.isInteger(span)) {
    throw new Error(`grid: col (${col}) and span (${span}) must be integers`);
  }
  if (col < 1 || span < 1 || col + span - 1 > COLUMNS) {
    throw new Error(`grid: col ${col} + span ${span} falls outside columns 1–${COLUMNS}`);
  }
};

export const grid = {
  columns: COLUMNS,
  marginX: MARGIN_X,
  marginY: MARGIN_Y,
  gutter: GUTTER,
  columnWidth: COLUMN_WIDTH,
  contentWidth: CONTENT_WIDTH,
  contentHeight: CONTENT_HEIGHT,
  /** Content-area bounds (inside the margins). */
  content: { x: MARGIN_X, y: MARGIN_Y, width: CONTENT_WIDTH, height: CONTENT_HEIGHT } as GridRect,

  /** Left edge (px) of a 1-based column. */
  colX(col: number): number {
    assertColumns(col, 1);
    return MARGIN_X + (col - 1) * (COLUMN_WIDTH + GUTTER);
  },

  /** Width (px) of `span` columns, including the gutters between them. */
  spanWidth(span: number): number {
    assertColumns(1, span);
    return span * COLUMN_WIDTH + (span - 1) * GUTTER;
  },

  /**
   * Rectangle covering columns [col, col + span − 1].
   * `y` and `height` default to the full content height.
   *
   * @example grid.area(1, 6)               // left half
   * @example grid.area(8, 5, 200, 400)      // right 5/12, custom vertical band
   */
  area(col: number, span: number, y: number = MARGIN_Y, height: number = CONTENT_HEIGHT): GridRect {
    assertColumns(col, span);
    return { x: this.colX(col), y, width: this.spanWidth(span), height };
  },

  /**
   * Split the content area into `count` equal columns of `span` each
   * (e.g. columns(3) → three 4-col boxes). `count` must divide 12.
   */
  columnsOf(count: number, y?: number, height?: number): GridRect[] {
    if (COLUMNS % count !== 0) {
      throw new Error(`grid: ${count} does not divide ${COLUMNS} columns evenly`);
    }
    const span = COLUMNS / count;
    return Array.from({ length: count }, (_, i) => this.area(1 + i * span, span, y, height));
  },

  /** Absolute-position style for a GridRect, ready to spread onto a div. */
  style(rect: GridRect): CSSProperties {
    return {
      position: 'absolute',
      left: rect.x,
      top: rect.y,
      width: rect.width,
      height: rect.height,
    };
  },
} as const;

// ─── Aggregate ──────────────────────────────────────────────────────────────

export const theme = {
  video,
  colors,
  shadows,
  fonts,
  fontSizes,
  fontWeights,
  lineHeights,
  letterSpacing,
  get strokeWidth(): number {
    return style.strokeWidth;
  },
  get radius(): number {
    return style.radius;
  },
  get lineCap(): ThemeStyle['lineCap'] {
    return style.lineCap;
  },
  get lineJoin(): ThemeStyle['lineJoin'] {
    return style.lineJoin;
  },
  space,
  grid,
  onFill,
  captionOn,
} as const;

export type Theme = typeof theme;
export default theme;
