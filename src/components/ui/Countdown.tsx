import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { entranceStyle, lifecycle, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { clamp01, easeOut, mixHex, tabularNums } from './uiKit';

export const manifest: ComponentManifest = {
  name: 'countdown',
  group: 'ui',
  oneLine: 'A 3-2-1 or mm:ss timer counting down with a sweeping ring, flip digits or a draining bar',
  useWhen: 'a deadline, time running out, "you have 10 seconds", a launch count, a pause-and-think moment',
  notIf: 'a number counting UP to a stat → stat-counter; progress toward a goal → progress-bar',
  slots: ['from (seconds)', 'label?', 'endLabel? (shown at zero, e.g. "Go!")'],
  options: { variant: ['ring', 'flip-digits', 'bar'], format: ['seconds', 'mm:ss'], sweep: ['per-tick', 'total'] },
  stagings: ['all-at-once', 'focus-and-fade', 'big-type'],
  cost: 1,
  recall: false,
};

export interface CountdownProps extends LifecycleProps {
  /** Seconds to count down from. */
  from: number;
  variant?: 'ring' | 'flip-digits' | 'bar';
  format?: 'seconds' | 'mm:ss';
  /** Frames per counted second. Default = fps (real time); lower runs faster. */
  tickFrames?: number;
  /** Ring: refill and sweep every tick (3-2-1 style) or sweep once over the whole count. */
  sweep?: 'per-tick' | 'total';
  label?: string;
  /** Text shown in place of the number at zero (ring). */
  endLabel?: string;
  /** Ring diameter, or bar / digit-row width. */
  size?: number;
}

/** Counting starts this many frames after startFrame (after the entrance). */
const COUNT_DELAY = 12;

/** Frames from startFrame until the countdown reaches zero. */
export const countdownFrames = (from: number, tickFrames: number): number => COUNT_DELAY + from * tickFrames;

const formatTime = (seconds: number, format: 'seconds' | 'mm:ss'): string => {
  if (format === 'seconds') return String(seconds);
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export const Countdown: React.FC<CountdownProps> = ({
  from,
  variant = 'ring',
  format = 'seconds',
  tickFrames,
  sweep,
  label,
  endLabel,
  size,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame }, 'snappy');
  const tick = tickFrames ?? fps;
  const local = Math.max(0, frame - startFrame - COUNT_DELAY);
  const elapsedTicks = Math.min(from, Math.floor(local / tick));
  const remaining = from - elapsedTicks;
  const done = remaining === 0;
  /** 0→1 within the current tick. */
  const t = done ? 1 : (local % tick) / tick;
  /** Frames since the displayed value last changed. */
  const sinceChange = done ? local - from * tick : local % tick;
  const total = clamp01(local / (from * tick));
  const urgent = !done && remaining <= 3 && from > 3;
  const color = done ? theme.colors.positive : urgent ? theme.colors.secondary : theme.colors.primary;
  const sw = theme.strokeWidth;

  const labelNode = label && (
    <div style={{ color: theme.colors.textMuted, fontFamily: theme.fonts.body, fontSize: theme.fontSizes.label, fontWeight: theme.fontWeights.medium, textAlign: 'center' }}>
      {label}
    </div>
  );
  const wrap: React.CSSProperties = {
    display: 'inline-flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: theme.space(3),
    ...entranceStyle('pop', enter, exit),
  };

  if (variant === 'ring') {
    const s = size ?? 320;
    const mode = sweep ?? (from <= 5 ? 'per-tick' : 'total');
    const thick = sw * 4;
    const r = (s - thick) / 2;
    const circ = 2 * Math.PI * r;
    const left = done ? 0 : mode === 'per-tick' ? 1 - t : 1 - total;
    const beat = elapsedTicks > 0 || done ? 1 - easeOut(sinceChange / 9) : 0;
    const text = done && endLabel ? endLabel : formatTime(remaining, format);
    const numberSize = text.length > 3 ? theme.fontSizes.h1 : theme.fontSizes.display;
    return (
      <div style={wrap}>
        <div style={{ position: 'relative', width: s, height: s }}>
          <svg width={s} height={s} style={{ transform: 'rotate(-90deg)', display: 'block' }}>
            <circle cx={s / 2} cy={s / 2} r={r} fill="none" stroke={theme.colors.surfaceRaised} strokeWidth={thick} />
            <circle
              cx={s / 2}
              cy={s / 2}
              r={r}
              fill="none"
              stroke={color}
              strokeWidth={thick}
              strokeLinecap={theme.lineCap}
              strokeDasharray={`${circ * left} ${circ}`}
              opacity={left > 0.002 ? 1 : 0}
            />
          </svg>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              ...tabularNums,
              color: done ? color : theme.colors.text,
              fontFamily: theme.fonts.heading,
              fontSize: numberSize * Math.min(1, s / 320),
              fontWeight: theme.fontWeights.bold,
              letterSpacing: theme.letterSpacing.tight,
              lineHeight: 1,
              transform: `scale(${1 + beat * 0.28})`,
            }}
          >
            {text}
          </div>
        </div>
        {labelNode}
      </div>
    );
  }

  if (variant === 'bar') {
    const w = size ?? 640;
    const h = theme.space(3);
    const leftFrac = 1 - total;
    return (
      <div style={{ ...wrap, alignItems: 'stretch', width: w, gap: theme.space(2) }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: theme.space(3) }}>
          <div style={{ flex: 1, minWidth: 0, color: theme.colors.text, fontFamily: theme.fonts.body, fontSize: theme.fontSizes.label, fontWeight: theme.fontWeights.medium }}>
            {label}
          </div>
          <div style={{ ...tabularNums, flexShrink: 0, whiteSpace: 'nowrap', color, fontFamily: theme.fonts.mono, fontSize: theme.fontSizes.h3, fontWeight: theme.fontWeights.bold, lineHeight: 1 }}>
            {done && endLabel ? endLabel : formatTime(remaining, format)}
          </div>
        </div>
        <div style={{ height: h, borderRadius: h / 2, backgroundColor: theme.colors.surfaceRaised, overflow: 'hidden' }}>
          <div style={{ width: `${leftFrac * 100}%`, height: '100%', borderRadius: h / 2, backgroundColor: color }} />
        </div>
      </div>
    );
  }

  // ── Flip digits ──────────────────────────────────────────────────────
  const text = formatTime(remaining, format === 'seconds' ? 'seconds' : 'mm:ss').padStart(format === 'seconds' ? 2 : 5, '0');
  const prevText = formatTime(Math.min(from, remaining + 1), format === 'seconds' ? 'seconds' : 'mm:ss').padStart(text.length, '0');
  const digitCount = text.replace(':', '').length;
  const w = size ?? (format === 'seconds' ? 320 : 640);
  const gap = theme.space(1.5);
  const colonW = text.includes(':') ? theme.space(5) : 0;
  const cardW = (w - colonW - gap * (text.length - 1)) / digitCount;
  const cardH = cardW * 1.36;
  const flipP = elapsedTicks > 0 ? easeOut(sinceChange / 10) : 1;
  return (
    <div style={wrap}>
      <div style={{ display: 'flex', gap, alignItems: 'center', perspective: w * 2 }}>
        {text.split('').map((ch, i) => {
          if (ch === ':') {
            return (
              <div key={i} style={{ width: colonW, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: cardH * 0.18 }}>
                {[0, 1].map((d) => (
                  <div key={d} style={{ width: sw * 2.5, height: sw * 2.5, borderRadius: '50%', backgroundColor: theme.colors.textMuted }} />
                ))}
              </div>
            );
          }
          const changed = prevText[i] !== ch;
          const p = changed ? flipP : 1;
          return (
            <div
              key={i}
              style={{
                position: 'relative',
                width: cardW,
                height: cardH,
                borderRadius: theme.radius,
                backgroundColor: theme.colors.surface,
                boxShadow: theme.shadows.card,
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transform: `rotateX(${(1 - p) * -80}deg)`,
                transformOrigin: '50% 50%',
              }}
            >
              <div
                style={{
                  ...tabularNums,
                  color: mixHex(color, theme.colors.text, urgent || done ? 0 : 1),
                  fontFamily: theme.fonts.heading,
                  fontSize: cardH * 0.62,
                  fontWeight: theme.fontWeights.bold,
                  lineHeight: 1,
                  opacity: 0.3 + 0.7 * p,
                }}
              >
                {ch}
              </div>
              <div style={{ position: 'absolute', left: 0, right: 0, top: '50%', height: sw / 2, marginTop: -sw / 4, backgroundColor: theme.colors.background }} />
              <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: '50%', backgroundColor: theme.colors.text, opacity: 0.04 }} />
            </div>
          );
        })}
      </div>
      {labelNode}
    </div>
  );
};

export default Countdown;
