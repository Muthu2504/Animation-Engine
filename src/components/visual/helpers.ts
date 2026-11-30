/**
 * Small helpers shared by the visual-subject components (group C).
 */
import { theme } from '../../theme/theme';

export type AccentName = 'primary' | 'secondary';

export const accentColor = (accent: AccentName): string =>
  accent === 'secondary' ? theme.colors.secondary : theme.colors.primary;

/** "#RRGGBB" + alpha → "rgba(r, g, b, a)". Only for theme hex tokens. */
export const withAlpha = (hex: string, alpha: number): string => {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
};

export type KenBurnsMove = 'zoom-in' | 'zoom-out' | 'pan-left' | 'pan-right' | 'none';

/**
 * Slow camera drift for the hold. Eases asymptotically, so it is time-stretch
 * safe: long holds simply settle instead of drifting off-frame.
 * Returns a CSS transform string for the content layer.
 */
export const kenBurnsTransform = (
  frame: number,
  startFrame: number,
  move: KenBurnsMove,
  { amount = 1, tau = 260 }: { amount?: number; tau?: number } = {},
): string => {
  if (move === 'none') return 'none';
  const t = Math.max(0, frame - startFrame);
  const k = 1 - Math.exp(-t / tau);
  const zoom = 0.14 * amount;
  const pan = 4 * amount; // percent of the layer
  switch (move) {
    case 'zoom-in':
      return `scale(${1.04 + zoom * k}) translate(${-pan * 0.3 * k}%, ${-pan * 0.2 * k}%)`;
    case 'zoom-out':
      return `scale(${1.04 + zoom * (1 - k)}) translate(${pan * 0.3 * (1 - k)}%, 0%)`;
    case 'pan-left':
      return `scale(${1.12 + zoom * 0.2 * k}) translate(${pan * (0.5 - k)}%, 0%)`;
    case 'pan-right':
      return `scale(${1.12 + zoom * 0.2 * k}) translate(${-pan * (0.5 - k)}%, 0%)`;
  }
};

export type ToneName = AccentName | 'text' | 'positive' | 'negative';

/** Theme color for an icon tone. */
export const toneColor = (tone: ToneName): string => {
  switch (tone) {
    case 'secondary':
      return theme.colors.secondary;
    case 'text':
      return theme.colors.text;
    case 'positive':
      return theme.colors.positive;
    case 'negative':
      return theme.colors.negative;
    default:
      return theme.colors.primary;
  }
};

/** Deterministic pseudo-random 0..1 from an integer seed (no Math.random). */
export const hash01 = (seed: number): number => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
