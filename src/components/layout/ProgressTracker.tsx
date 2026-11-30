import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { durations, easeAt, entranceStyle, progressAt, staggerStart, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon } from '../shared/Icon';
import { accentColor, clamp01, withAlpha, type AccentName } from './helpers';

export const manifest: ComponentManifest = {
  name: 'progress-tracker',
  group: 'layout',
  oneLine: 'Where-are-we indicator: segments or dots for each part, the current one filling in',
  useWhen: 'a multi-part explanation needs a small persistent marker of which part is on screen',
  notIf: 'a full-screen break between parts → chapter-card; steps ARE the content → a process / timeline diagram',
  slots: ['steps[]', 'current'],
  options: {
    variant: ['segments', 'dots', 'steps-text'],
    color: ['primary', 'secondary', 'positive', 'negative', 'neutral'],
  },
  stagings: ['all-at-once', 'build-up', 'carousel'],
  cost: 1,
  recall: true,
};

export type ProgressTrackerVariant = 'segments' | 'dots' | 'steps-text';

export interface ProgressTrackerProps extends LifecycleProps {
  /** Short label per part. */
  steps: string[];
  /** Index of the current part, 0-based. */
  current: number;
  /** How far through the current part (0–1). The fill animates up to this. */
  currentProgress?: number;
  variant?: ProgressTrackerVariant;
  color?: AccentName;
  width?: number;
}

const C = theme.colors;
const SEG_H = theme.space(1.5);
const DOT = theme.space(3.5);
const FILL_FRAMES = 24;
/** Frames per pulse of the ring around the current dot. */
const PULSE_LOOP = 45;

export const ProgressTracker: React.FC<ProgressTrackerProps> = ({
  steps,
  current,
  currentProgress = 1,
  variant = 'segments',
  color = 'primary',
  width,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const accent = accentColor(color);
  const n = steps.length;
  const cur = Math.max(0, Math.min(n - 1, current));
  const x = exitFrame === undefined ? 0 : easeAt(frame, exitFrame, durations.exit);
  const fillStart = staggerStart(startFrame, cur, 3) + 8;
  const fill = easeAt(frame, fillStart, FILL_FRAMES) * clamp01(currentProgress);

  const labelStyle = (i: number): React.CSSProperties => ({
    fontFamily: theme.fonts.body,
    fontSize: theme.fontSizes.caption,
    fontWeight: i === cur ? theme.fontWeights.semibold : theme.fontWeights.medium,
    lineHeight: theme.lineHeights.snug,
    color: i === cur ? C.text : i < cur ? C.textMuted : withAlpha(C.textMuted, 0.9),
  });

  if (variant === 'steps-text') {
    const w = width ?? theme.grid.spanWidth(4);
    const enter = progressAt(frame, fps, startFrame);
    const total = easeAt(frame, startFrame + 6, FILL_FRAMES) * ((cur + clamp01(currentProgress)) / n);
    return (
      <div style={{ width: w, display: 'flex', flexDirection: 'column', gap: theme.space(1.5), ...entranceStyle('rise', enter, x) }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: theme.space(2) }}>
          <div style={{ fontFamily: theme.fonts.mono, fontSize: theme.fontSizes.h3, fontWeight: theme.fontWeights.bold, color: accent, lineHeight: 1 }}>
            {String(cur + 1).padStart(2, '0')}
            <span style={{ fontSize: theme.fontSizes.label, fontWeight: theme.fontWeights.medium, color: C.textMuted }}> / {String(n).padStart(2, '0')}</span>
          </div>
          <div style={{ fontFamily: theme.fonts.body, fontSize: theme.fontSizes.label, fontWeight: theme.fontWeights.semibold, color: C.text, whiteSpace: 'nowrap' }}>
            {steps[cur]}
          </div>
        </div>
        <div style={{ position: 'relative', height: theme.strokeWidth, borderRadius: theme.radius, backgroundColor: C.border, overflow: 'hidden' }}>
          <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${total * 100}%`, borderRadius: theme.radius, backgroundColor: accent }} />
        </div>
      </div>
    );
  }

  const w = width ?? theme.grid.spanWidth(10);

  if (variant === 'dots') {
    const col = w / n;
    const inset = DOT / 2 + theme.space(1);
    const pulse = ((frame - fillStart) % PULSE_LOOP) / PULSE_LOOP;
    const settled = frame >= fillStart + FILL_FRAMES;
    return (
      <div style={{ position: 'relative', width: w, opacity: 1 - x }}>
        {steps.slice(0, -1).map((_, i) => {
          const draw = easeAt(frame, staggerStart(startFrame, i, 3) + 4, 12);
          const reached = i < cur - 1 ? 1 : i === cur - 1 ? easeAt(frame, fillStart - 4, 14) : 0;
          return (
            <div
              key={`line-${i}`}
              style={{
                position: 'absolute',
                left: (i + 0.5) * col + inset,
                top: DOT / 2 - theme.strokeWidth / 2,
                width: col - inset * 2,
                height: theme.strokeWidth,
                borderRadius: theme.radius,
                backgroundColor: C.border,
                transform: `scaleX(${draw})`,
                transformOrigin: 'left center',
                overflow: 'hidden',
              }}
            >
              <div style={{ position: 'absolute', inset: 0, width: `${reached * 100}%`, backgroundColor: accent }} />
            </div>
          );
        })}
        <div style={{ display: 'flex' }}>
          {steps.map((label, i) => {
            const p = progressAt(frame, fps, staggerStart(startFrame, i, 3), 'snappy');
            const done = i < cur;
            const active = i === cur;
            const on = done ? 1 : active ? easeAt(frame, fillStart, 10) : 0;
            return (
              <div key={i} style={{ width: col, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: theme.space(1.5), ...entranceStyle('pop', p) }}>
                <div style={{ position: 'relative', width: DOT, height: DOT }}>
                  {active && settled && (
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        borderRadius: DOT,
                        border: `${theme.strokeWidth / 2}px solid ${accent}`,
                        transform: `scale(${1 + pulse * 1.1})`,
                        opacity: (1 - pulse) * 0.7,
                      }}
                    />
                  )}
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      borderRadius: DOT,
                      boxSizing: 'border-box',
                      border: `${theme.strokeWidth}px solid ${on > 0 ? accent : C.muted}`,
                      backgroundColor: on > 0 ? withAlpha(accent, on * (done ? 0.25 : 1)) : C.background,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transform: `scale(${1 + (active ? 0.2 * on : 0)})`,
                    }}
                  >
                    {done && <Icon name="check" size={DOT * 0.55} color={accent} />}
                  </div>
                </div>
                <div style={{ ...labelStyle(i), textAlign: 'center', maxWidth: col - theme.space(2) }}>{label}</div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // segments
  return (
    <div style={{ width: w, display: 'flex', gap: theme.space(1.5), opacity: 1 - x }}>
      {steps.map((label, i) => {
        const p = progressAt(frame, fps, staggerStart(startFrame, i, 3));
        const amount = i < cur ? 1 : i === cur ? fill : 0;
        return (
          <div key={i} style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: theme.space(1.5), ...entranceStyle('rise', p) }}>
            <div style={{ position: 'relative', height: SEG_H, borderRadius: theme.radius, backgroundColor: C.border, overflow: 'hidden' }}>
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  bottom: 0,
                  width: `${amount * 100}%`,
                  borderRadius: theme.radius,
                  backgroundColor: i < cur ? withAlpha(accent, 0.5) : accent,
                }}
              />
            </div>
            <div style={labelStyle(i)}>{label}</div>
          </div>
        );
      })}
    </div>
  );
};

export default ProgressTracker;
