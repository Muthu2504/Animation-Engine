/**
 * Palette audit: checks a theme's colour roles against fixed contrast rules, so every theme
 * (light or dark) is judged the same way. Pure functions, no rendering needed.
 *
 *   auditColors(themes['daylight-clean'].colors)  →  one result per rule: { ok, ratio, min, ... }
 *
 * Run for every active theme with `npm run theme:contrast`.
 */
import type { ColorTokens } from './themes';

// ─── Contrast maths (shared by the theme functions, the components and the palette audit) ───

const parse = (color: string): [number, number, number] | null => {
  const hex = color.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const h = hex[1].length === 3 ? hex[1].split('').map((ch) => ch + ch).join('') : hex[1];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  const rgb = color.match(/rgba?\(([^)]+)\)/);
  if (rgb) {
    const p = rgb[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    return [p[0], p[1], p[2]];
  }
  return null;
};

const luminance = ([r, g, b]: [number, number, number]): number => {
  const f = (v: number): number => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};

export const contrastRatio = (a: string, b: string): number => {
  const pa = parse(a);
  const pb = parse(b);
  if (!pa || !pb) return 1;
  const la = luminance(pa);
  const lb = luminance(pb);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
};

/** Of `light` and `dark`, the one that reads better on `fill`. */
export const readableOn = (fill: string, light: string, dark: string): string =>
  contrastRatio(fill, light) >= contrastRatio(fill, dark) ? light : dark;

type Role = keyof ColorTokens;

export interface ContrastRule {
  /** A role, or several: with several, the best of them counts (a component picks the readable one, see `readableOn`). */
  fg: Role | Role[];
  bg: Role;
  /** Minimum contrast ratio (WCAG): 7 = body text (AAA), 4.5 = small text (AA), 3 = large text, icons, chart marks. */
  min: number;
  why: string;
}

export const CONTRAST_RULES: ContrastRule[] = [
  // Body text on every surface
  { fg: 'text', bg: 'background', min: 7, why: 'body text on the canvas' },
  { fg: 'text', bg: 'surface', min: 7, why: 'body text on cards' },
  { fg: 'text', bg: 'surfaceRaised', min: 7, why: 'body text on raised cards' },
  // Secondary text
  { fg: 'textMuted', bg: 'background', min: 4.5, why: 'captions and labels on the canvas' },
  { fg: 'textMuted', bg: 'surface', min: 4.5, why: 'captions and labels on cards' },
  { fg: 'textMuted', bg: 'surfaceRaised', min: 4.5, why: 'captions and labels on raised cards' },
  // Text placed on a coloured fill
  { fg: 'onAccent', bg: 'primary', min: 4.5, why: 'text on primary buttons, chips and bars' },
  { fg: 'onAccent', bg: 'secondary', min: 4.5, why: 'text on secondary buttons, chips and bars' },
  { fg: 'onAccent', bg: 'positive', min: 4.5, why: 'text on the positive colour (green)' },
  { fg: 'onAccent', bg: 'negative', min: 4.5, why: 'text on the negative colour (red)' },
  { fg: 'onAccent', bg: 'tertiary', min: 4.5, why: 'text on the third accent' },
  { fg: 'onAccent', bg: 'quaternary', min: 4.5, why: 'text on the fourth accent' },
  // Accents used as text, lines and chart marks on the canvas and on cards
  { fg: 'primary', bg: 'background', min: 3, why: 'primary lines, marks and large text on the canvas' },
  { fg: 'primary', bg: 'surface', min: 3, why: 'primary lines, marks and large text on cards' },
  { fg: 'secondary', bg: 'background', min: 3, why: 'secondary lines, marks and large text on the canvas' },
  { fg: 'tertiary', bg: 'background', min: 3, why: 'third accent marks on the canvas' },
  { fg: 'quaternary', bg: 'background', min: 3, why: 'fourth accent marks on the canvas' },
  { fg: 'positive', bg: 'background', min: 3, why: 'positive marks and badges on the canvas' },
  { fg: 'negative', bg: 'background', min: 3, why: 'negative marks and badges on the canvas' },
  // Neutral marks (inactive bars, outlines of empty items). Never use `muted` for text.
  { fg: 'muted', bg: 'background', min: 2.2, why: 'inactive chart marks (not for text)' },
];

export interface ContrastResult extends ContrastRule {
  ratio: number;
  ok: boolean;
}

/** Check one palette against every rule. */
export const auditColors = (colors: ColorTokens): ContrastResult[] =>
  CONTRAST_RULES.map((rule) => {
    const fgs = Array.isArray(rule.fg) ? rule.fg : [rule.fg];
    const ratio = Math.max(...fgs.map((fg) => contrastRatio(colors[fg], colors[rule.bg])));
    return { ...rule, ratio, ok: ratio >= rule.min };
  });
