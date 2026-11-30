import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, lifecycle, linearAt, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon } from '../shared/Icon';
import { accentColor, withAlpha, type AccentName } from './helpers';

export const manifest: ComponentManifest = {
  name: 'icon-morph',
  group: 'visual',
  oneLine: 'One icon swaps into the next with a flash ring: seed → sprout → tree',
  useWhen: 'showing change or growth of one thing over time: stages, before → after, upgrade, transformation',
  notIf: 'the stages should stay visible side by side → use a relation/steps component; no change → icon-badge',
  slots: ['steps[2–5]: {icon, at, label?}'],
  options: {
    shape: ['circle', 'rounded', 'none'],
    color: ['primary', 'secondary'],
    dots: ['true', 'false'],
  },
  stagings: ['all-at-once', 'focus-and-fade', 'zoom-into'],
  cost: 2,
  recall: true,
};

export interface IconMorphStep {
  icon: string;
  /** Absolute frame this icon swaps in. The first step appears at `startFrame`. */
  at?: number;
  label?: string;
}

export type IconMorphShape = 'circle' | 'rounded' | 'none';

export interface IconMorphProps extends LifecycleProps {
  steps: IconMorphStep[];
  shape?: IconMorphShape;
  color?: AccentName;
  /** Size of the badge in px. */
  size?: number;
  /** Small step dots under the label. */
  dots?: boolean;
}

/** Fixed frames: old icon leaves / flash ring expands. */
const SWAP_OUT = 8;
const FLASH = 16;

export const IconMorph: React.FC<IconMorphProps> = ({
  steps,
  shape = 'circle',
  color = 'primary',
  size = 200,
  dots = true,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const accent = accentColor(color);
  const c = theme.colors;

  // Swap frames: first at startFrame, the rest at `at` (kept in order).
  const times: number[] = [];
  steps.forEach((s, i) => {
    const prev = times[i - 1];
    const fallback = prev === undefined ? startFrame : prev + 30;
    times.push(i === 0 ? startFrame : Math.max(s.at ?? fallback, (prev ?? startFrame) + 1));
  });

  let current = 0;
  times.forEach((t, i) => {
    if (frame >= t) current = i;
  });

  const pop = progressAt(frame, fps, startFrame, 'bouncy');
  const iconSize = Math.round(shape === 'none' ? size * 0.72 : size * 0.5);
  const borderRadius = shape === 'circle' ? '50%' : shape === 'rounded' ? theme.radius * 2.5 : 0;
  const hasLabels = steps.some((s) => s.label);

  // A little "kick" of the badge on every swap.
  const swapAt = times[current] ?? startFrame;
  const kick = current > 0 ? 1 - easeAt(frame, swapAt, 12) : 0;
  const flash = current > 0 ? linearAt(frame, swapAt, FLASH) : 1;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: theme.space(3),
        opacity: 1 - exit,
        transform: `translateY(${exit * 12}px) scale(${1 - exit * 0.05})`,
      }}
    >
      <div
        style={{
          position: 'relative',
          width: size,
          height: size,
          opacity: Math.min(1, pop * 2.5),
          transform: `scale(${Math.max(0, pop) * (1 + kick * 0.08)})`,
        }}
      >
        {shape !== 'none' && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              boxSizing: 'border-box',
              borderRadius,
              background: `linear-gradient(145deg, ${withAlpha(accent, 0.32)}, ${withAlpha(accent, 0.14)})`,
              border: `${theme.strokeWidth / 2}px solid ${withAlpha(accent, 0.45 + kick * 0.5)}`,
              boxShadow: `${theme.shadows.card}, 0 0 ${size * 0.4}px ${withAlpha(accent, 0.25 + kick * 0.35)}`,
            }}
          />
        )}
        {/* flash ring */}
        {flash < 1 && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              boxSizing: 'border-box',
              borderRadius: shape === 'rounded' ? borderRadius : '50%',
              border: `${theme.strokeWidth}px solid ${c.text}`,
              opacity: (1 - flash) * 0.9,
              transform: `scale(${(shape === 'none' ? 0.6 : 1) + flash * 0.55})`,
            }}
          />
        )}
        {steps.map((s, i) => {
          const t = times[i] ?? startFrame;
          const next = times[i + 1];
          if (frame < t) return null;
          const inP = progressAt(frame, fps, t, 'bouncy');
          const outP = next === undefined ? 0 : easeAt(frame, next, SWAP_OUT);
          if (outP >= 1) return null;
          return (
            <div
              key={`${s.icon}-${i}`}
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: Math.min(1, inP * 2.5) * (1 - outP),
                transform: `scale(${(0.35 + 0.65 * inP) * (1 + outP * 0.5)}) rotate(${(1 - inP) * -24 + outP * 20}deg)`,
              }}
            >
              <Icon name={s.icon} size={iconSize} color={shape === 'none' ? accent : c.text} />
            </div>
          );
        })}
      </div>

      {hasLabels && (
        <div style={{ position: 'relative', height: theme.fontSizes.label * theme.lineHeights.snug, width: size * 2 }}>
          {steps.map((s, i) => {
            const t = times[i] ?? startFrame;
            const next = times[i + 1];
            const inP = progressAt(frame, fps, t + 4, 'smooth');
            const outP = next === undefined ? 0 : easeAt(frame, next, SWAP_OUT);
            if (!s.label || frame < t || outP >= 1) return null;
            return (
              <div
                key={`${s.label}-${i}`}
                style={{
                  position: 'absolute',
                  inset: 0,
                  fontFamily: theme.fonts.heading,
                  fontSize: theme.fontSizes.label,
                  lineHeight: theme.lineHeights.snug,
                  fontWeight: theme.fontWeights.semibold,
                  color: c.text,
                  textAlign: 'center',
                  whiteSpace: 'nowrap',
                  opacity: inP * (1 - outP),
                  transform: `translateY(${(1 - inP) * 14 - outP * 14}px)`,
                }}
              >
                {s.label}
              </div>
            );
          })}
        </div>
      )}

      {dots && steps.length > 1 && (
        <div style={{ display: 'flex', gap: theme.space(1), opacity: Math.min(1, pop * 2) }}>
          {steps.map((s, i) => {
            const on = progressAt(frame, fps, times[i] ?? startFrame, 'snappy');
            const active = i === current;
            return (
              <div
                key={`${s.icon}-dot-${i}`}
                style={{
                  width: active ? theme.space(3) : theme.space(1),
                  height: theme.space(1),
                  borderRadius: theme.space(1),
                  background: frame >= (times[i] ?? 0) ? accent : c.muted,
                  opacity: 0.45 + 0.55 * on,
                }}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};

export default IconMorph;
