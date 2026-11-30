import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { entranceStyle, lifecycle, linearAt, progressAt, staggerStart, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon } from '../shared/Icon';
import { clamp01, easeOut, mixHex, tabularNums, withAlpha } from './uiKit';

export const manifest: ComponentManifest = {
  name: 'progress-bar',
  group: 'ui',
  oneLine: 'Labelled bars, rings or step dots filling up to a value',
  useWhen: 'progress toward a goal, completion %, skill levels, or "step 2 of 4"',
  notIf: 'comparing category sizes → bar-chart; one share of a whole → donut-ring',
  slots: ['items[{label, value, max?, color?}] (1–5)', 'current? (steps: how many steps are done)'],
  options: { variant: ['bar', 'segmented', 'circular', 'steps'], value: ['percent', 'value-of-max', 'hidden'] },
  stagings: ['all-at-once', 'build-up'],
  cost: '1 per bar',
  recall: true,
};

export interface ProgressItem {
  label: string;
  /** Value to fill to. Ignored by the `steps` variant. */
  value?: number;
  max?: number;
  color?: string;
}

export interface ProgressBarProps extends LifecycleProps {
  items: ProgressItem[];
  variant?: 'bar' | 'segmented' | 'circular' | 'steps';
  width: number;
  /** How the number is written. */
  valueFormat?: 'percent' | 'value-of-max' | 'hidden';
  /** Segments per bar (segmented). */
  segments?: number;
  /** Completed steps (steps variant); the next one is shown as active. */
  current?: number;
}

/** Fixed fill length (frames). */
const FILL_FRAMES = 36;
const STEP_FRAMES = 16;

const formatValue = (v: number, max: number, format: 'percent' | 'value-of-max' | 'hidden'): string => {
  if (format === 'percent') return `${Math.round((v / max) * 100)}%`;
  return `${Math.round(v)} / ${max}`;
};

export const ProgressBar: React.FC<ProgressBarProps> = ({
  items,
  variant = 'bar',
  width,
  valueFormat = 'percent',
  segments = 10,
  current = 0,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const sw = theme.strokeWidth;

  const labelStyle: React.CSSProperties = {
    color: theme.colors.text,
    fontFamily: theme.fonts.body,
    fontSize: theme.fontSizes.label,
    fontWeight: theme.fontWeights.medium,
    lineHeight: theme.lineHeights.snug,
  };
  const valueStyle: React.CSSProperties = {
    ...tabularNums,
    fontFamily: theme.fonts.heading,
    fontSize: theme.fontSizes.label,
    fontWeight: theme.fontWeights.bold,
    lineHeight: theme.lineHeights.snug,
  };

  // ── Steps ────────────────────────────────────────────────────────────
  if (variant === 'steps') {
    const dot = theme.space(8);
    const done = Math.min(items.length, Math.max(0, current));
    return (
      <div style={{ width, display: 'flex', opacity: 1 - exit }}>
        {items.map((s, i) => {
          const enter = progressAt(frame, fps, staggerStart(startFrame, i, 4), 'snappy');
          const doneAt = startFrame + 16 + i * STEP_FRAMES;
          const isDone = i < done;
          const doneP = isDone ? progressAt(frame, fps, doneAt, 'bouncy') : 0;
          const lineP = isDone ? linearAt(frame, doneAt + 2, STEP_FRAMES - 2) : 0;
          // The step after the last completed one is "active".
          const activeAt = startFrame + 16 + done * STEP_FRAMES;
          const active = i === done ? progressAt(frame, fps, activeAt, 'snappy') : 0;
          const color = s.color ?? theme.colors.primary;
          const fill = mixHex(theme.colors.surface, color, clamp01(doneP));
          const ring = mixHex(theme.colors.border, color, Math.max(clamp01(doneP), active));
          const pulse = active > 0 ? 0.5 + 0.5 * Math.sin((frame - activeAt) / 5) : 0;
          return (
            <div
              key={i}
              style={{
                flex: 1,
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: theme.space(2),
                ...entranceStyle('fade', enter),
              }}
            >
              {i < items.length - 1 && (
                <div
                  style={{
                    position: 'absolute',
                    left: `calc(50% + ${dot / 2 + theme.space(1)}px)`,
                    width: `calc(100% - ${dot + theme.space(2)}px)`,
                    top: dot / 2 - sw / 2,
                    height: sw,
                    borderRadius: sw / 2,
                    backgroundColor: theme.colors.border,
                  }}
                >
                  <div style={{ width: `${lineP * 100}%`, height: '100%', borderRadius: sw / 2, backgroundColor: color }} />
                </div>
              )}
              <div
                style={{
                  width: dot,
                  height: dot,
                  borderRadius: '50%',
                  boxSizing: 'border-box',
                  backgroundColor: fill,
                  border: `${sw}px solid ${ring}`,
                  boxShadow: `0 0 0 ${active * (sw + pulse * sw)}px ${withAlpha(color, 0.25)}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transform: `scale(${1 + (doneP > 0 ? (doneP - 1) * 0.6 : 0)})`,
                  color: active > 0.5 ? color : theme.colors.textMuted,
                  fontFamily: theme.fonts.heading,
                  fontSize: theme.fontSizes.label,
                  fontWeight: theme.fontWeights.bold,
                }}
              >
                {doneP > 0.3 ? <Icon name="check" size={dot * 0.5} color={theme.colors.onAccent} /> : i + 1}
              </div>
              <div
                style={{
                  ...labelStyle,
                  textAlign: 'center',
                  padding: `0 ${theme.space(1)}px`,
                  color: isDone || active > 0.5 ? theme.colors.text : theme.colors.textMuted,
                  fontWeight: active > 0.5 ? theme.fontWeights.bold : theme.fontWeights.medium,
                }}
              >
                {s.label}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // ── Circular ─────────────────────────────────────────────────────────
  if (variant === 'circular') {
    const gap = theme.space(5);
    const size = Math.min(240, (width - gap * (items.length - 1)) / items.length);
    const thick = sw * 3.5;
    const r = (size - thick) / 2;
    const circ = 2 * Math.PI * r;
    return (
      <div style={{ width, display: 'flex', justifyContent: 'center', gap, opacity: 1 - exit }}>
        {items.map((it, i) => {
          const at = staggerStart(startFrame, i, 6);
          const enter = progressAt(frame, fps, at, 'snappy');
          const max = it.max ?? 100;
          const p = easeOut(linearAt(frame, at + 6, FILL_FRAMES));
          const v = (it.value ?? 0) * p;
          const color = it.color ?? theme.colors.primary;
          return (
            <div
              key={i}
              style={{ width: size, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: theme.space(2), ...entranceStyle('pop', enter) }}
            >
              <div style={{ position: 'relative', width: size, height: size }}>
                <svg width={size} height={size} style={{ transform: 'rotate(-90deg)', display: 'block' }}>
                  <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={theme.colors.surfaceRaised} strokeWidth={thick} />
                  <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={r}
                    fill="none"
                    stroke={color}
                    strokeWidth={thick}
                    strokeLinecap={theme.lineCap}
                    strokeDasharray={`${circ * clamp01(v / max)} ${circ}`}
                    opacity={v > 0 ? 1 : 0}
                  />
                </svg>
                {valueFormat !== 'hidden' && (
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: theme.colors.text,
                      ...valueStyle,
                      fontSize: size >= 200 ? theme.fontSizes.h3 : theme.fontSizes.body,
                    }}
                  >
                    {formatValue(v, max, valueFormat)}
                  </div>
                )}
              </div>
              <div style={{ ...labelStyle, textAlign: 'center', color: theme.colors.textMuted }}>{it.label}</div>
            </div>
          );
        })}
      </div>
    );
  }

  // ── Bar / segmented ──────────────────────────────────────────────────
  const barH = theme.space(3);
  return (
    <div style={{ width, display: 'flex', flexDirection: 'column', gap: theme.space(4), opacity: 1 - exit }}>
      {items.map((it, i) => {
        const at = staggerStart(startFrame, i, 6);
        const enter = progressAt(frame, fps, at, 'snappy');
        const max = it.max ?? 100;
        const p = easeOut(linearAt(frame, at + 6, FILL_FRAMES));
        const v = (it.value ?? 0) * p;
        const frac = clamp01(v / max);
        const color = it.color ?? theme.colors.primary;
        return (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: theme.space(1.5), ...entranceStyle('rise', enter) }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: theme.space(2) }}>
              <div style={labelStyle}>{it.label}</div>
              {valueFormat !== 'hidden' && <div style={{ ...valueStyle, color }}>{formatValue(v, max, valueFormat)}</div>}
            </div>
            {variant === 'bar' ? (
              <div style={{ height: barH, borderRadius: barH / 2, backgroundColor: theme.colors.surfaceRaised, overflow: 'hidden' }}>
                <div style={{ width: `${frac * 100}%`, height: '100%', borderRadius: barH / 2, backgroundColor: color }} />
              </div>
            ) : (
              <div style={{ display: 'flex', gap: theme.space(1) }}>
                {Array.from({ length: segments }, (_, s) => {
                  const segFill = clamp01(frac * segments - s);
                  return (
                    <div
                      key={s}
                      style={{
                        flex: 1,
                        height: barH,
                        borderRadius: theme.radius / 3,
                        backgroundColor: theme.colors.surfaceRaised,
                        overflow: 'hidden',
                      }}
                    >
                      <div style={{ width: `${segFill * 100}%`, height: '100%', backgroundColor: color }} />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default ProgressBar;
