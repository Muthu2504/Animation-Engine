import React from 'react';
import { interpolateColors, useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, entranceStyle, lifecycle, progressAt, staggerStart, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { DEFAULT_HEIGHT, DEFAULT_WIDTH, exitStyle } from './textKit';

export const manifest: ComponentManifest = {
  name: 'key-points',
  group: 'text',
  oneLine: '2–5 short points as bullets, numbers or a checklist',
  useWhen: 'a summary, a list of reasons, steps to remember, or requirements to tick off',
  notIf: 'ordered process with arrows → a flow/steps component; two sides → pros-cons; one idea → big-statement',
  slots: ['items[{text, detail?}] (2–5)', 'title?'],
  options: {
    variant: ['bullets', 'numbered', 'checklist'],
    reveal: ['one-by-one', 'all'],
  },
  stagings: ['build-up', 'all-at-once', 'focus-and-fade'],
  cost: '1 per point (+1 title)',
  recall: true,
};

export interface KeyPoint {
  text: string;
  detail?: string;
}

export interface KeyPointsProps extends LifecycleProps {
  items: (string | KeyPoint)[];
  title?: string;
  variant?: 'bullets' | 'numbered' | 'checklist';
  reveal?: 'one-by-one' | 'all';
  /** Frames between points when revealing one by one. */
  staggerFrames?: number;
  /** Vertical placement inside the box. */
  valign?: 'center' | 'top';
  width?: number;
  height?: number;
}

const MARKER = 56;
/** Frames after a checklist row lands before its tick draws. */
const TICK_DELAY = 10;
const TICK_FRAMES = 10;

const Marker: React.FC<{
  variant: NonNullable<KeyPointsProps['variant']>;
  index: number;
  frame: number;
  fps: number;
  start: number;
}> = ({ variant, index, frame, fps, start }) => {
  if (variant === 'bullets') {
    const p = progressAt(frame, fps, start + 4, 'bouncy');
    return (
      <div style={{ width: MARKER, height: MARKER, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div
          style={{
            width: theme.space(2.5),
            height: theme.space(2.5),
            borderRadius: '50%',
            backgroundColor: theme.colors.primary,
            transform: `scale(${p})`,
          }}
        />
      </div>
    );
  }
  if (variant === 'numbered') {
    const p = progressAt(frame, fps, start + 2, 'bouncy');
    return (
      <div
        style={{
          width: MARKER,
          height: MARKER,
          flexShrink: 0,
          borderRadius: '50%',
          backgroundColor: theme.colors.primary,
          color: theme.colors.onAccent,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: theme.fonts.heading,
          fontSize: theme.fontSizes.label,
          fontWeight: theme.fontWeights.bold,
          fontVariantNumeric: 'tabular-nums',
          transform: `scale(${p})`,
        }}
      >
        {index + 1}
      </div>
    );
  }
  // checklist
  const tick = easeAt(frame, start + TICK_DELAY, TICK_FRAMES);
  const fill = easeAt(frame, start + TICK_DELAY, 6);
  const pop = tick > 0 && tick < 1 ? 1 + Math.sin(tick * Math.PI) * 0.12 : 1;
  const checkLen = 40;
  return (
    <div
      style={{
        width: MARKER,
        height: MARKER,
        flexShrink: 0,
        boxSizing: 'border-box',
        borderRadius: theme.radius,
        border: `${theme.strokeWidth}px solid ${interpolateColors(fill, [0, 1], [theme.colors.muted, theme.colors.positive])}`,
        backgroundColor: fill > 0 ? theme.colors.positive : 'transparent',
        opacity: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transform: `scale(${pop})`,
      }}
    >
      <svg width={32} height={32} viewBox="0 0 32 32" style={{ opacity: fill }}>
        <path
          d="M6 17 L13 24 L26 9"
          fill="none"
          stroke={theme.colors.onAccent}
          strokeWidth={theme.strokeWidth}
          strokeLinecap={theme.lineCap}
          strokeLinejoin={theme.lineJoin}
          strokeDasharray={checkLen}
          strokeDashoffset={checkLen * (1 - tick)}
        />
      </svg>
    </div>
  );
};

export const KeyPoints: React.FC<KeyPointsProps> = ({
  items,
  title,
  variant = 'bullets',
  reveal = 'one-by-one',
  staggerFrames = 12,
  valign = 'center',
  width = DEFAULT_WIDTH,
  height = DEFAULT_HEIGHT,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });

  const points: KeyPoint[] = items.slice(0, 5).map((it) => (typeof it === 'string' ? { text: it } : it));
  const titleP = progressAt(frame, fps, startFrame);
  const firstItem = startFrame + (title ? 10 : 0);
  const stagger = reveal === 'one-by-one' ? staggerFrames : 3;
  const textSize = points.length <= 3 ? theme.fontSizes.h3 : theme.fontSizes.body;

  return (
    <div
      style={{
        width,
        height,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: valign === 'top' ? 'flex-start' : 'center',
        gap: theme.space(4),
        ...exitStyle(exit),
      }}
    >
      {title && (
        <div
          style={{
            fontFamily: theme.fonts.heading,
            fontSize: theme.fontSizes.h2,
            fontWeight: theme.fontWeights.bold,
            lineHeight: theme.lineHeights.tight,
            letterSpacing: theme.letterSpacing.tight,
            color: theme.colors.text,
            opacity: titleP,
            transform: `translateY(${(1 - titleP) * 20}px)`,
            marginBottom: theme.space(1),
          }}
        >
          {title}
        </div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space(2.5) }}>
        {points.map((pt, i) => {
          const s = staggerStart(firstItem, i, stagger);
          // checklist ticks happen in sequence, so the next row waits for the tick
          const rowStart = variant === 'checklist' && reveal === 'one-by-one' ? firstItem + i * Math.max(stagger, TICK_DELAY + 6) : s;
          const p = progressAt(frame, fps, rowStart);
          return (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: theme.space(4),
                padding: `${theme.space(2.5)}px ${theme.space(4)}px`,
                backgroundColor: theme.colors.surface,
                borderRadius: theme.radius,
                boxShadow: theme.shadows.card,
                ...entranceStyle('slide-right', p),
              }}
            >
              <Marker variant={variant} index={i} frame={frame} fps={fps} start={rowStart} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space(0.5) }}>
                <span
                  style={{
                    fontFamily: theme.fonts.body,
                    fontSize: textSize,
                    fontWeight: theme.fontWeights.semibold,
                    lineHeight: theme.lineHeights.snug,
                    color: theme.colors.text,
                  }}
                >
                  {pt.text}
                </span>
                {pt.detail && (
                  <span
                    style={{
                      fontFamily: theme.fonts.body,
                      fontSize: theme.fontSizes.label,
                      lineHeight: theme.lineHeights.normal,
                      color: theme.colors.textMuted,
                    }}
                  >
                    {pt.detail}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default KeyPoints;
