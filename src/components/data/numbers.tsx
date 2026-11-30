/**
 * Shared number helpers for the data group: formatting, count-up timing and a
 * width-stable counting number. Not a component (no manifest).
 */
import React from 'react';
import { theme } from '../../theme/theme';
import { liveArray } from '../../theme/live';
import { linearAt } from '../../motion/motion';

/** Fixed count-up length (frames). Part of the protected entrance region. */
export const COUNT_FRAMES = 42;

/** Decimal places present in `n` (max 2). */
export const decimalsOf = (n: number): number => {
  const s = String(n);
  const dot = s.indexOf('.');
  return dot === -1 ? 0 : Math.min(s.length - dot - 1, 2);
};

const MINUS = '−';

/** Thousands separators, fixed decimals, a real minus sign; `signed` adds "+". */
export const formatNumber = (v: number, decimals: number, signed = false): string => {
  const abs = Math.abs(v).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  const isZero = Number(abs.replace(/,/g, '')) === 0;
  if (v < 0 && !isZero) return `${MINUS}${abs}`;
  return signed && !isZero ? `+${abs}` : abs;
};

/** Ease-out cubic 0→1 over a fixed window — counts decelerate into the value. */
export const countProgress = (frame: number, startFrame: number, duration: number = COUNT_FRAMES): number => {
  const t = linearAt(frame, startFrame, duration);
  return 1 - Math.pow(1 - t, 3);
};

/** Inverse of `countProgress`: the linear time fraction at which eased progress reaches `p`. */
export const countTimeOf = (p: number): number => 1 - Math.cbrt(1 - Math.min(1, Math.max(0, p)));

/** Theme hex color + alpha (0–1) → #RRGGBBAA. */
export const withAlpha = (hex: string, alpha: number): string => {
  const a = Math.round(Math.min(1, Math.max(0, alpha)) * 255)
    .toString(16)
    .padStart(2, '0');
  return `${hex}${a}`;
};

export const tabularNums: React.CSSProperties = { fontVariantNumeric: 'tabular-nums' };

/**
 * A number that counts toward `value` without its box changing width: the final
 * value is laid out invisibly underneath, and the counting text is right-aligned
 * over it so digits roll in from the left like an odometer.
 */
export const StableNumber: React.FC<{
  value: number;
  /** 0→1 count progress. */
  progress: number;
  decimals: number;
  signed?: boolean;
  /** Start of the count (default 0). */
  from?: number;
  style?: React.CSSProperties;
}> = ({ value, progress, decimals, signed = false, from = 0, style }) => {
  const current = from + (value - from) * progress;
  return (
    <span style={{ display: 'inline-grid', ...tabularNums, ...style }}>
      <span style={{ gridArea: '1 / 1', visibility: 'hidden' }}>{formatNumber(value, decimals, signed)}</span>
      <span style={{ gridArea: '1 / 1', justifySelf: 'end' }}>{formatNumber(current, decimals, signed)}</span>
    </span>
  );
};

/** Default categorical palette for series/slices, emphasis first. */
export const seriesPalette: readonly string[] = liveArray(() => [
  theme.colors.primary,
  theme.colors.secondary,
  theme.colors.textMuted,
  theme.colors.muted,
  withAlpha(theme.colors.textMuted, 0.45),
  theme.colors.border,
]);
