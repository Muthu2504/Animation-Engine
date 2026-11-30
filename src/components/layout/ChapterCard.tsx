import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { durations, easeAt, entranceStyle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { accentColor, withAlpha, type AccentName } from './helpers';

export const manifest: ComponentManifest = {
  name: 'chapter-card',
  group: 'layout',
  oneLine: 'Full-screen section break: big chapter number, title, and a thin "chapter k of n" rule',
  useWhen: 'the video moves to a new part and the viewer should feel the break',
  notIf: 'opening a normal scene → title-block; small persistent indicator → progress-tracker',
  slots: ['number', 'title', 'total?', 'kicker?', 'subtitle?'],
  options: {
    variant: ['number-left', 'centered', 'stripe'],
    color: ['primary', 'secondary', 'positive', 'negative', 'neutral'],
  },
  stagings: ['big-type', 'hero-fullbleed', 'all-at-once'],
  cost: 2,
  recall: false,
};

export type ChapterCardVariant = 'number-left' | 'centered' | 'stripe';

export interface ChapterCardProps extends LifecycleProps {
  /** Chapter number, 1-based. Shown zero-padded ("02"). */
  number: number;
  title: string;
  /** Total chapters — draws the progress rule when given. */
  total?: number;
  /** Small uppercase line, e.g. "Chapter" or "Part". */
  kicker?: string;
  subtitle?: string;
  variant?: ChapterCardVariant;
  color?: AccentName;
  /** Paint the canvas color behind the card (default). False = overlay on the scene. */
  backdrop?: boolean;
}

const C = theme.colors;
const BIG = theme.fontSizes.display * 2.6;
const STRIPE_H = theme.space(42);

const ProgressRule: React.FC<{ current: number; total: number; accent: string; width: number; frame: number; startFrame: number; onFill?: boolean }> = ({
  current,
  total,
  accent,
  width,
  frame,
  startFrame,
  onFill = false,
}) => {
  const gap = theme.space(1);
  const seg = (width - gap * (total - 1)) / total;
  return (
    <div style={{ display: 'flex', gap, width }}>
      {Array.from({ length: total }, (_, i) => {
        const appear = easeAt(frame, startFrame + i * 2, 10);
        const done = i < current - 1;
        const fill = done ? 1 : i === current - 1 ? easeAt(frame, startFrame + 10, durations.emphasis) : 0;
        return (
          <div
            key={i}
            style={{
              position: 'relative',
              width: seg,
              height: theme.strokeWidth,
              borderRadius: theme.radius,
              backgroundColor: onFill ? withAlpha(C.onAccent, 0.3) : C.border,
              transform: `scaleX(${appear})`,
              transformOrigin: 'left center',
              overflow: 'hidden',
            }}
          >
            <div style={{ position: 'absolute', inset: 0, width: `${fill * 100}%`, backgroundColor: onFill ? C.onAccent : accent }} />
          </div>
        );
      })}
    </div>
  );
};

export const ChapterCard: React.FC<ChapterCardProps> = ({
  number,
  title,
  total,
  kicker = 'Chapter',
  subtitle,
  variant = 'number-left',
  color = 'primary',
  backdrop = true,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const accent = accentColor(color);
  const label = String(number).padStart(2, '0');

  const x = exitFrame === undefined ? 0 : easeAt(frame, exitFrame, durations.exit);
  const numP = progressAt(frame, fps, startFrame, 'snappy');
  const ruleP = easeAt(frame, startFrame + 4, 14);
  const kickerP = progressAt(frame, fps, startFrame + 6);
  const titleP = progressAt(frame, fps, startFrame + 10);
  const subP = progressAt(frame, fps, startFrame + 15);
  const trackStart = startFrame + 16;

  const kickerStyle: React.CSSProperties = {
    fontFamily: theme.fonts.mono,
    fontSize: theme.fontSizes.label,
    fontWeight: theme.fontWeights.medium,
    letterSpacing: theme.letterSpacing.wide,
    textTransform: 'uppercase',
    color: accent,
  };
  const titleStyle: React.CSSProperties = {
    fontFamily: theme.fonts.heading,
    fontSize: theme.fontSizes.h1,
    fontWeight: theme.fontWeights.bold,
    lineHeight: theme.lineHeights.tight,
    letterSpacing: theme.letterSpacing.tight,
    color: C.text,
  };
  const subStyle: React.CSSProperties = {
    fontFamily: theme.fonts.body,
    fontSize: theme.fontSizes.body,
    lineHeight: theme.lineHeights.normal,
    color: C.textMuted,
  };
  const numberStyle: React.CSSProperties = {
    fontFamily: theme.fonts.heading,
    fontWeight: theme.fontWeights.bold,
    lineHeight: 0.9,
    letterSpacing: theme.letterSpacing.tight,
    fontVariantNumeric: 'tabular-nums',
  };
  const count = total ? `${number} of ${total}` : undefined;
  const base: React.CSSProperties = { backgroundColor: backdrop ? C.background : undefined, opacity: 1 - x };

  if (variant === 'centered') {
    const ruleW = theme.grid.spanWidth(4);
    return (
      <AbsoluteFill style={{ ...base, alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: theme.space(3), maxWidth: theme.grid.spanWidth(10) }}>
          <div style={{ ...kickerStyle, ...entranceStyle('rise', kickerP) }}>{kicker}</div>
          <div style={{ ...numberStyle, fontSize: theme.fontSizes.display * 1.8, color: accent, ...entranceStyle('pop', numP) }}>{label}</div>
          <div style={{ ...titleStyle, ...entranceStyle('rise', titleP) }}>{title}</div>
          {subtitle && <div style={{ ...subStyle, ...entranceStyle('rise', subP) }}>{subtitle}</div>}
          {total && (
            <div style={{ marginTop: theme.space(3), display: 'flex', flexDirection: 'column', alignItems: 'center', gap: theme.space(2) }}>
              <ProgressRule current={number} total={total} accent={accent} width={ruleW} frame={frame} startFrame={trackStart} />
              <div style={{ ...kickerStyle, fontSize: theme.fontSizes.caption, color: C.textMuted, opacity: subP }}>{count}</div>
            </div>
          )}
        </div>
      </AbsoluteFill>
    );
  }

  if (variant === 'stripe') {
    const wipe = easeAt(frame, startFrame, durations.enter);
    return (
      <AbsoluteFill style={{ ...base, justifyContent: 'center' }}>
        <div
          style={{
            position: 'relative',
            height: STRIPE_H,
            backgroundColor: accent,
            clipPath: `inset(0 ${(1 - wipe) * 100}% 0 0)`,
            display: 'flex',
            alignItems: 'center',
            gap: theme.space(7),
            padding: `0 ${theme.grid.marginX}px`,
            overflow: 'hidden',
          }}
        >
          {/* theme-lint-ok: decorative watermark number, not reading text */}
          <div style={{ ...numberStyle, fontSize: BIG, color: withAlpha(C.onAccent, 0.28), ...entranceStyle('slide-right', numP), marginTop: theme.space(2) }}>{label}</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space(2), minWidth: 0 }}>
            <div style={{ ...kickerStyle, color: withAlpha(C.onAccent, 0.85), ...entranceStyle('rise', kickerP) }}>
              {kicker}
              {count ? ` ${count}` : ''}
            </div>
            <div style={{ ...titleStyle, color: C.onAccent, ...entranceStyle('rise', titleP) }}>{title}</div>
            {total && (
              <div style={{ marginTop: theme.space(1) }}>
                <ProgressRule current={number} total={total} accent={accent} width={theme.grid.spanWidth(4)} frame={frame} startFrame={trackStart} onFill />
              </div>
            )}
          </div>
        </div>
        {subtitle && (
          <div style={{ position: 'absolute', left: theme.grid.marginX, top: `calc(50% + ${STRIPE_H / 2 + theme.space(4)}px)`, ...subStyle, ...entranceStyle('rise', subP) }}>
            {subtitle}
          </div>
        )}
      </AbsoluteFill>
    );
  }

  // number-left
  return (
    <AbsoluteFill style={{ ...base, flexDirection: 'row', alignItems: 'center', padding: `0 ${theme.grid.marginX}px`, gap: theme.space(7) }}>
      <div style={{ ...numberStyle, flexShrink: 0, fontSize: BIG, color: accent, ...entranceStyle('rise', numP) }}>{label}</div>
      <div
        style={{
          flexShrink: 0,
          width: theme.strokeWidth,
          height: theme.space(40),
          borderRadius: theme.radius,
          backgroundColor: C.border,
          transform: `scaleY(${ruleP})`,
        }}
      />
      <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space(3), minWidth: 0 }}>
        <div style={{ ...kickerStyle, ...entranceStyle('slide-left', kickerP) }}>
          {kicker}
          {count ? ` ${count}` : ''}
        </div>
        <div style={{ ...titleStyle, ...entranceStyle('slide-left', titleP) }}>{title}</div>
        {subtitle && <div style={{ ...subStyle, ...entranceStyle('slide-left', subP) }}>{subtitle}</div>}
        {total && (
          <div style={{ marginTop: theme.space(2) }}>
            <ProgressRule current={number} total={total} accent={accent} width={theme.grid.spanWidth(5)} frame={frame} startFrame={trackStart} />
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

export default ChapterCard;
