/**
 * Shared helpers for the UI group: color tints, typing, avatars, icon-fill
 * rows. Not a component (no manifest).
 */
import React from 'react';
import { theme } from '../../theme/theme';
import { liveArray, liveObject } from '../../theme/live';
import { Icon } from '../shared/Icon';

export const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

/** Theme hex color + alpha (0–1) → #RRGGBBAA. */
export const withAlpha = (hex: string, alpha: number): string => {
  const a = Math.round(clamp01(alpha) * 255)
    .toString(16)
    .padStart(2, '0');
  return `${hex}${a}`;
};

const channels = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

/** Blend two #RRGGBB theme colors. t=0 → a, t=1 → b. */
export const mixHex = (a: string, b: string, t: number): string => {
  const ca = channels(a);
  const cb = channels(b);
  const k = clamp01(t);
  return `#${ca
    .map((v, i) =>
      Math.round(v + (cb[i] - v) * k)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
};

export const tabularNums: React.CSSProperties = { fontVariantNumeric: 'tabular-nums' };

/** Ease-out cubic. */
export const easeOut = (t: number): number => 1 - Math.pow(1 - clamp01(t), 3);

/** Accent cycle used for avatars and series, emphasis first. */
export const accentPalette: readonly string[] = liveArray(() => [
  theme.colors.primary,
  theme.colors.secondary,
  theme.colors.positive,
  theme.colors.textMuted,
  theme.colors.negative,
]);

export type Tone = 'info' | 'success' | 'warning' | 'error';

export const toneColor: Record<Tone, string> = liveObject(() => ({
  info: theme.colors.primary,
  success: theme.colors.positive,
  warning: theme.colors.secondary,
  error: theme.colors.negative,
}));

export const toneIcon: Record<Tone, string> = {
  info: 'info',
  success: 'circle-check',
  warning: 'triangle-alert',
  error: 'circle-x',
};

/** Standard card surface. */
export const cardStyle: React.CSSProperties = liveObject(() => ({
  backgroundColor: theme.colors.surface,
  borderRadius: theme.radius,
  boxShadow: theme.shadows.card,
  boxSizing: 'border-box',
}));

// ─── Typing ─────────────────────────────────────────────────────────────────

/** Default typing speed (characters per frame). Fixed, so typing never stretches. */
export const TYPE_SPEED = 0.9;

/** Characters of `text` visible at `frame` when typing starts at `startFrame`. */
export const typedChars = (frame: number, startFrame: number, text: string, charsPerFrame: number = TYPE_SPEED): number =>
  Math.min(text.length, Math.max(0, Math.floor((frame - startFrame) * charsPerFrame)));

/** Frames needed to type `text`. */
export const typeFrames = (text: string, charsPerFrame: number = TYPE_SPEED): number =>
  Math.ceil(text.length / charsPerFrame);

/** Blinking text caret that takes no layout width. */
export const Caret: React.FC<{ frame: number; color?: string; block?: boolean; steady?: boolean }> = ({
  frame,
  color = theme.colors.primary,
  block = false,
  steady = false,
}) => {
  const on = steady || Math.floor(frame / 15) % 2 === 0;
  return (
    <span style={{ display: 'inline-block', width: 0, height: '1em', position: 'relative', verticalAlign: 'baseline' }}>
      <span
        style={{
          position: 'absolute',
          left: 2,
          bottom: '-0.15em',
          width: block ? '0.58em' : theme.strokeWidth,
          height: '1.1em',
          borderRadius: block ? 0 : theme.strokeWidth / 2,
          backgroundColor: color,
          opacity: on ? 1 : 0,
        }}
      />
    </span>
  );
};

/**
 * Text that types in without its box changing size: the untyped remainder is
 * laid out invisibly so wrapping never jumps.
 */
export const TypedText: React.FC<{
  text: string;
  chars: number;
  frame: number;
  caret?: boolean;
  caretColor?: string;
}> = ({ text, chars, frame, caret = true, caretColor }) => {
  const typing = chars > 0 && chars < text.length;
  return (
    <span>
      <span>{text.slice(0, chars)}</span>
      {caret && chars < text.length && <Caret frame={frame} color={caretColor} steady={typing} />}
      <span style={{ visibility: 'hidden' }}>{text.slice(chars)}</span>
    </span>
  );
};

// ─── Avatars ────────────────────────────────────────────────────────────────

export const initialsOf = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

/** Initials circle, tinted from a theme accent. */
export const Avatar: React.FC<{
  name: string;
  size: number;
  /** Accent color; defaults to the palette entry at `index`. */
  color?: string;
  index?: number;
  /** Outline color (e.g. to separate overlapping avatars). */
  ring?: string;
  /** 0→1: fades the accent toward neutral. */
  dim?: number;
  /** Text shown instead of initials (e.g. "+3"). */
  text?: string;
  /** Lucide icon shown instead of initials. */
  icon?: string;
}> = ({ name, size, color, index = 0, ring, dim = 0, text, icon }) => {
  const accent = mixHex(color ?? accentPalette[index % accentPalette.length], theme.colors.muted, dim);
  const fill = mixHex(theme.colors.surface, accent, 0.3);
  const ink = mixHex(accent, theme.colors.text, 0.45 - dim * 0.25);
  return (
    <div
      style={{
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: '50%',
        boxSizing: 'border-box',
        backgroundColor: fill,
        border: `${theme.strokeWidth}px solid ${accent}`,
        boxShadow: ring ? `0 0 0 ${theme.strokeWidth}px ${ring}` : undefined,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: ink,
        fontFamily: theme.fonts.heading,
        fontWeight: theme.fontWeights.bold,
        fontSize: Math.max(theme.fontSizes.caption, Math.round(size * 0.36)),
        lineHeight: 1,
        letterSpacing: theme.letterSpacing.normal,
      }}
    >
      {icon ? <Icon name={icon} size={size * 0.5} color={ink} /> : (text ?? initialsOf(name))}
    </div>
  );
};

// ─── Icon fill row (stars, hearts) ──────────────────────────────────────────

/** Row of icons filled left-to-right up to a fractional `value`. */
export const IconFillRow: React.FC<{
  icon: string;
  value: number;
  max: number;
  size: number;
  color: string;
  gap?: number;
  /** Per-icon scale (pop-in), index → 0..1+. */
  scaleOf?: (index: number) => number;
}> = ({ icon, value, max, size, color, gap = size * 0.14, scaleOf }) => (
  <div style={{ display: 'flex', gap }}>
    {Array.from({ length: max }, (_, i) => {
      const fill = clamp01(value - i);
      return (
        <div
          key={i}
          style={{ position: 'relative', width: size, height: size, transform: scaleOf ? `scale(${scaleOf(i)})` : undefined }}
        >
          <Icon name={icon} size={size} color={theme.colors.muted} style={{ position: 'absolute', left: 0, top: 0 }} />
          <div style={{ position: 'absolute', left: 0, top: 0, height: size, width: size * fill, overflow: 'hidden' }}>
            <Icon name={icon} size={size} color={color} fill={color} style={{ display: 'block', maxWidth: 'none' }} />
          </div>
        </div>
      );
    })}
  </div>
);
