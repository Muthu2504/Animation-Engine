import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { entranceStyle, lifecycle, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { cardStyle, withAlpha } from './uiKit';

export const manifest: ComponentManifest = {
  name: 'loading',
  group: 'ui',
  oneLine: 'Spinner, bouncing dots or skeleton placeholders as a "thinking" visual',
  useWhen: 'something is processing, waiting, thinking or still loading',
  notIf: 'progress has a known amount → progress-bar; a status that then resolves → state-chip',
  slots: ['label?'],
  options: { variant: ['spinner', 'dots', 'skeleton', 'shimmer'], lines: ['2', '3', '4', '5'] },
  stagings: ['all-at-once', 'focus-and-fade'],
  cost: 1,
  recall: false,
};

export interface LoadingProps extends LifecycleProps {
  variant?: 'spinner' | 'dots' | 'skeleton' | 'shimmer';
  /** Text under (spinner, dots) or above (skeleton, shimmer) the visual. */
  label?: string;
  /** Spinner/dots size, or the width of the skeleton/shimmer block. */
  size?: number;
  /** Skeleton line count. */
  lines?: number;
  color?: string;
}

/** Fixed line widths so the skeleton looks like text without randomness. */
const LINE_WIDTHS = [0.92, 0.78, 0.86, 0.55, 0.7, 0.4];

const Label: React.FC<{ text: string; frame: number }> = ({ text, frame }) => {
  const dots = Math.floor(frame / 10) % 4;
  return (
    <div
      style={{
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.body,
        fontSize: theme.fontSizes.label,
        fontWeight: theme.fontWeights.medium,
        whiteSpace: 'nowrap',
      }}
    >
      {text}
      <span style={{ display: 'inline-block', width: '1.2em', textAlign: 'left' }}>{'.'.repeat(dots)}</span>
    </div>
  );
};

export const Loading: React.FC<LoadingProps> = ({
  variant = 'spinner',
  label,
  size,
  lines = 4,
  color = theme.colors.primary,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame }, 'snappy');
  const local = Math.max(0, frame - startFrame);
  const sw = theme.strokeWidth;
  const wrap: React.CSSProperties = {
    display: 'inline-flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: theme.space(3),
    ...entranceStyle('fade', enter, exit),
  };

  if (variant === 'spinner') {
    const s = size ?? 160;
    const thick = sw * 3;
    const r = (s - thick) / 2;
    const circ = 2 * Math.PI * r;
    // Arc length breathes between 15% and 70% while the ring turns.
    const arc = 0.425 + 0.275 * Math.sin(local / 9);
    return (
      <div style={wrap}>
        <svg width={s} height={s} style={{ transform: `rotate(${local * 9}deg)` }}>
          <circle cx={s / 2} cy={s / 2} r={r} fill="none" stroke={theme.colors.surfaceRaised} strokeWidth={thick} />
          <circle
            cx={s / 2}
            cy={s / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={thick}
            strokeLinecap={theme.lineCap}
            strokeDasharray={`${circ * arc} ${circ}`}
          />
        </svg>
        {label && <Label text={label} frame={local} />}
      </div>
    );
  }

  if (variant === 'dots') {
    const d = (size ?? 160) / 5;
    return (
      <div style={wrap}>
        <div style={{ display: 'flex', gap: d * 0.7, alignItems: 'center', height: d * 3 }}>
          {[0, 1, 2].map((i) => {
            const phase = (((local - i * 5) % 30) + 30) % 30;
            const hop = phase < 15 ? Math.sin((phase / 15) * Math.PI) : 0;
            return (
              <div
                key={i}
                style={{
                  width: d,
                  height: d,
                  borderRadius: '50%',
                  backgroundColor: color,
                  opacity: 0.45 + hop * 0.55,
                  transform: `translateY(${-hop * d * 0.9}px) scale(${1 + hop * 0.15})`,
                }}
              />
            );
          })}
        </div>
        {label && <Label text={label} frame={local} />}
      </div>
    );
  }

  const w = size ?? 560;
  const lineH = theme.space(2.5);
  const base = theme.colors.surfaceRaised;
  const block = (i: number): React.CSSProperties => ({
    backgroundColor: base,
    borderRadius: theme.radius / 2,
    // Skeleton lines breathe one after another.
    opacity: variant === 'skeleton' ? 0.55 + 0.45 * Math.sin(local / 7 - i * 0.7) ** 2 : 1,
  });
  const skeletonLines = Array.from({ length: lines }, (_, i) => (
    <div key={i} style={{ ...block(i), height: lineH, width: `${LINE_WIDTHS[i % LINE_WIDTHS.length] * 100}%` }} />
  ));

  if (variant === 'skeleton') {
    return (
      <div style={{ ...wrap, alignItems: 'stretch', width: w }}>
        {label && <Label text={label} frame={local} />}
        <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space(2.5) }}>{skeletonLines}</div>
      </div>
    );
  }

  // Shimmer: a placeholder card with a light band sweeping across.
  const sweep = ((local % 45) / 45) * 2 - 0.5;
  const avatar = theme.space(9);
  return (
    <div style={{ ...wrap, alignItems: 'stretch', width: w }}>
      {label && <Label text={label} frame={local} />}
      <div style={{ ...cardStyle, position: 'relative', overflow: 'hidden', padding: theme.space(3.5), display: 'flex', flexDirection: 'column', gap: theme.space(3) }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: theme.space(2.5) }}>
          <div style={{ ...block(0), width: avatar, height: avatar, borderRadius: '50%', flexShrink: 0 }} />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: theme.space(1.5) }}>
            <div style={{ ...block(0), height: lineH, width: '55%' }} />
            <div style={{ ...block(0), height: lineH * 0.8, width: '35%' }} />
          </div>
        </div>
        <div style={{ ...block(0), height: theme.space(16), borderRadius: theme.radius }} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space(2) }}>{skeletonLines}</div>
        <div
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: `${sweep * 100}%`,
            width: '45%',
            transform: 'skewX(-18deg)',
            background: `linear-gradient(90deg, ${withAlpha(theme.colors.text, 0)} 0%, ${withAlpha(theme.colors.text, 0.12)} 50%, ${withAlpha(theme.colors.text, 0)} 100%)`,
          }}
        />
      </div>
    </div>
  );
};

export default Loading;
