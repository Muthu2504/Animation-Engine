import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { liveObject } from '../../theme/live';
import { entranceStyle, lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon } from '../shared/Icon';
import { clamp01, mixHex, withAlpha } from './uiKit';

export const manifest: ComponentManifest = {
  name: 'state-chip',
  group: 'ui',
  oneLine: 'A status pill or on/off toggle that changes state at set moments',
  useWhen: 'explaining states: idle → loading → success/error, on vs off, enabled vs disabled',
  notIf: 'progress toward a number → progress-bar; a pop-up message → notification',
  slots: ['states[{at, state, label?}] (1–4)', 'caption?'],
  options: {
    variant: ['pill', 'toggle'],
    state: ['idle', 'loading', 'success', 'error', 'warning', 'on', 'off'],
    size: ['md', 'lg'],
  },
  stagings: ['all-at-once', 'build-up', 'focus-and-fade'],
  cost: 1,
  recall: true,
};

export type ChipState = 'idle' | 'loading' | 'success' | 'error' | 'warning' | 'on' | 'off';

export interface ChipStep {
  /** Frames after startFrame when this state begins. The first step is the initial state. */
  at: number;
  state: ChipState;
  label?: string;
}

export interface StateChipProps extends LifecycleProps {
  states: ChipStep[];
  variant?: 'pill' | 'toggle';
  size?: 'md' | 'lg';
  /** Small muted line under the chip. */
  caption?: string;
}

const stateColor: Record<ChipState, string> = liveObject(() => ({
  idle: theme.colors.textMuted,
  loading: theme.colors.primary,
  success: theme.colors.positive,
  error: theme.colors.negative,
  warning: theme.colors.secondary,
  on: theme.colors.primary,
  off: theme.colors.muted,
}));

const stateIcon: Record<ChipState, string> = {
  idle: 'circle-dashed',
  loading: 'loader-circle',
  success: 'check',
  error: 'x',
  warning: 'triangle-alert',
  on: 'check',
  off: 'minus',
};

const defaultLabel: Record<ChipState, string> = {
  idle: 'Idle',
  loading: 'Loading',
  success: 'Success',
  error: 'Error',
  warning: 'Warning',
  on: 'On',
  off: 'Off',
};

const isOn = (s: ChipState): number => (s === 'off' || s === 'idle' || s === 'error' ? 0 : 1);

export const StateChip: React.FC<StateChipProps> = ({ states, variant = 'pill', size = 'md', caption, startFrame = 0, exitFrame }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const enter = progressAt(frame, fps, startFrame, 'snappy');
  if (states.length === 0) return null;

  // Current step = last one whose time has come.
  let k = 0;
  states.forEach((s, i) => {
    if (i > 0 && frame >= startFrame + s.at) k = i;
  });
  const cur = states[k];
  const prev = k > 0 ? states[k - 1] : cur;
  const raw = k > 0 ? progressAt(frame, fps, startFrame + cur.at, 'snappy') : 1;
  const t = clamp01(raw);
  // Squash-and-settle pulse on every change.
  const pulse = k > 0 ? Math.sin(Math.min(1, (frame - startFrame - cur.at) / 10) * Math.PI) : 0;

  const color = mixHex(stateColor[prev.state], stateColor[cur.state], t);
  const big = size === 'lg';
  const fontSize = big ? theme.fontSizes.body : theme.fontSizes.label;
  const sw = theme.strokeWidth;
  const labelOf = (s: ChipStep): string => s.label ?? defaultLabel[s.state];

  /** Labels stacked in one grid cell so the chip is as wide as its longest label. */
  const labels = (
    <span style={{ display: 'inline-grid', justifyItems: variant === 'toggle' ? 'start' : 'center' }}>
      {states.map((s, i) => {
        // Roll: the old label leaves upward before the new one rises in, so they never overlap.
        const visible = i === k ? (k > 0 ? clamp01((t - 0.35) / 0.65) : 1) : i === k - 1 ? clamp01(1 - t * 2.2) : 0;
        const dir = i === k ? 1 - t : i === k - 1 ? -t : 0;
        return (
          <span key={i} style={{ gridArea: '1 / 1', opacity: visible, transform: `translateY(${dir * fontSize * 0.6}px)`, whiteSpace: 'nowrap' }}>
            {labelOf(s)}
          </span>
        );
      })}
    </span>
  );

  const captionNode = caption && (
    <div style={{ color: theme.colors.textMuted, fontFamily: theme.fonts.body, fontSize: theme.fontSizes.caption, textAlign: 'center' }}>
      {caption}
    </div>
  );

  if (variant === 'toggle') {
    const h = big ? theme.space(9) : theme.space(7);
    const w = h * 1.9;
    const knob = h - sw * 3;
    const on = isOn(prev.state) + (isOn(cur.state) - isOn(prev.state)) * raw;
    const stretch = pulse * knob * 0.3;
    const travel = w - sw * 3 - knob;
    const left = sw * 1.5 + clamp01(on) * travel - (isOn(cur.state) ? stretch : 0);
    const track = mixHex(theme.colors.muted, stateColor[isOn(cur.state) || isOn(prev.state) ? (isOn(cur.state) ? cur.state : prev.state) : 'off'], clamp01(on));
    return (
      <div style={{ display: 'inline-flex', flexDirection: 'column', gap: theme.space(1.5), alignItems: 'flex-start', ...entranceStyle('pop', enter, exit) }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: theme.space(2.5) }}>
          <div
            style={{
              position: 'relative',
              width: w,
              height: h,
              flexShrink: 0,
              borderRadius: h / 2,
              backgroundColor: track,
              boxShadow: `0 0 0 ${pulse * sw * 1.5}px ${withAlpha(track, 0.3)}`,
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: sw * 1.5,
                left,
                width: knob + stretch,
                height: knob,
                borderRadius: knob / 2,
                backgroundColor: theme.colors.text,
                boxShadow: theme.shadows.card,
              }}
            />
          </div>
          <div
            style={{
              color: mixHex(theme.colors.textMuted, theme.colors.text, clamp01(on)),
              fontFamily: theme.fonts.heading,
              fontSize,
              fontWeight: theme.fontWeights.semibold,
              lineHeight: theme.lineHeights.snug,
            }}
          >
            {labels}
          </div>
        </div>
        {captionNode}
      </div>
    );
  }

  const iconSize = fontSize * 1.05;
  const spin = cur.state === 'loading' || prev.state === 'loading' ? (frame - startFrame) * 14 : 0;
  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', gap: theme.space(1.5), alignItems: 'center', ...entranceStyle('pop', enter, exit) }}>
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: fontSize * 0.45,
          padding: `${fontSize * 0.42}px ${fontSize * 0.95}px ${fontSize * 0.42}px ${fontSize * 0.75}px`,
          borderRadius: fontSize * 1.4,
          backgroundColor: mixHex(theme.colors.surface, color, 0.2),
          border: `${sw}px solid ${color}`,
          boxShadow: `0 0 0 ${pulse * sw * 2}px ${withAlpha(color, 0.25)}`,
          color: mixHex(color, theme.colors.text, 0.35),
          fontFamily: theme.fonts.heading,
          fontSize,
          fontWeight: theme.fontWeights.semibold,
          lineHeight: theme.lineHeights.snug,
          transform: `scale(${1 + pulse * 0.07}, ${1 - pulse * 0.05})`,
        }}
      >
        <span style={{ position: 'relative', width: iconSize, height: iconSize, display: 'inline-block' }}>
          {k > 0 && t < 1 && (
            <span style={{ position: 'absolute', inset: 0, transform: `scale(${1 - t})`, opacity: 1 - t }}>
              <Icon name={stateIcon[prev.state]} size={iconSize} color={color} style={{ display: 'block', transform: prev.state === 'loading' ? `rotate(${spin}deg)` : undefined }} />
            </span>
          )}
          <span style={{ position: 'absolute', inset: 0, transform: `scale(${k > 0 ? raw : 1})` }}>
            <Icon name={stateIcon[cur.state]} size={iconSize} color={color} style={{ display: 'block', transform: cur.state === 'loading' ? `rotate(${spin}deg)` : undefined }} />
          </span>
        </span>
        {labels}
      </div>
      {captionNode}
    </div>
  );
};

export default StateChip;
