/**
 * Small helpers shared by the layout components (group F: backgrounds,
 * containers, reveals, overlays).
 */
import { theme } from '../../theme/theme';

export type AccentName = 'primary' | 'secondary' | 'positive' | 'negative' | 'neutral';

export const accentColor = (accent: AccentName): string => {
  switch (accent) {
    case 'secondary':
      return theme.colors.secondary;
    case 'positive':
      return theme.colors.positive;
    case 'negative':
      return theme.colors.negative;
    case 'neutral':
      return theme.colors.textMuted;
    case 'primary':
      return theme.colors.primary;
  }
};

/** "#RRGGBB" + alpha → "rgba(r, g, b, a)". Only for theme hex tokens. */
export const withAlpha = (hex: string, alpha: number): string => {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
};

/** Deterministic PRNG (mulberry32). Same seed → same sequence, every render. */
export const seededRandom = (seed: number): (() => number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** React's useId output made safe for SVG `url(#id)` references. */
export const safeId = (id: string): string => `l${id.replace(/[^a-zA-Z0-9_-]/g, '')}`;

export const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

/** Round to 2 decimals — keeps generated SVG / clip-path strings short. */
export const r2 = (v: number): number => Math.round(v * 100) / 100;

/** Thin line used for card outlines and rules (half the uniform stroke). */
export const HAIRLINE = (): number => theme.strokeWidth / 2;
