import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon } from '../shared/Icon';
import { mix, withAlpha } from '../diagrams/shared';
import { IconDisc, edgePill } from './nodeKit';
import { accentColor, clamp01, type AccentColor, type Point } from '../focus/util';

export const manifest: ComponentManifest = {
  name: 'packet-send',
  group: 'focus',
  oneLine: 'A glowing packet disc rides a glowing track from A to B: it arrives with a ripple, bursts halfway, waits, or streams',
  useWhen: 'a message, request, file or signal moves between two things; also when it is lost (fail), held up (wait) or constant (stream)',
  notIf: 'plain arrow with no travelling thing → connector; steady flow drawn as a band → flow-line; a path through a chart → flowchart token',
  slots: ['from{x,y}', 'to{x,y}', 'label?', 'icon?'],
  options: { mode: ['send', 'fail', 'wait', 'stream'], tone: ['primary', 'secondary', 'positive', 'negative', 'text'] },
  stagings: ['build-up', 'focus-and-fade'],
  cost: 1,
  recall: false,
};

export interface PacketSendProps extends LifecycleProps {
  from: Point;
  to: Point;
  /** send: arrives. fail: bursts halfway and turns red. wait: pauses halfway, then goes on. stream: steady traffic. */
  mode?: 'send' | 'fail' | 'wait' | 'stream';
  /** Short text on the line, e.g. "POST /login". */
  label?: string;
  /** Icon on the packet. Default: mail (clock while waiting, x when lost). */
  icon?: string;
  color?: AccentColor;
  /** Sideways bow of the line in px (0 = straight). */
  bend?: number;
}

let uid = 0;

export const PacketSend: React.FC<PacketSendProps> = ({ from, to, mode = 'send', label, icon = 'mail', color = 'primary', bend = 0, startFrame = 0, exitFrame }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const gid = React.useMemo(() => `ps-${uid++}`, []);
  const local = frame - startFrame;
  if (local < 0) return null;
  const c = theme.colors;
  const tone = accentColor(color);
  const bad = c.negative;

  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const ctl = { x: (from.x + to.x) / 2 + (-dy / len) * bend * 2, y: (from.y + to.y) / 2 + (dx / len) * bend * 2 };
  const at = (t: number): Point => {
    const u = 1 - t;
    return { x: u * u * from.x + 2 * u * t * ctl.x + t * t * to.x, y: u * u * from.y + 2 * u * t * ctl.y + t * t * to.y };
  };
  const d = `M ${from.x} ${from.y} Q ${ctl.x} ${ctl.y} ${to.x} ${to.y}`;
  const draw = easeAt(frame, startFrame, 18);
  const go = startFrame + 14;
  const size = theme.space(8);

  let t = 0;
  let failed = 0;
  let waiting = 0;
  let shakeX = 0;
  if (mode === 'send') t = easeAt(frame, go, 42);
  if (mode === 'fail') {
    t = 0.55 * easeAt(frame, go, 30);
    failed = progressAt(frame, fps, go + 30, 'bouncy');
    shakeX = frame > go + 30 ? Math.sin((frame - go - 30) * 1.9) * theme.space(0.75) * Math.max(0, 1 - (frame - go - 30) / 24) : 0;
  }
  if (mode === 'wait') {
    const hold = 40;
    t = frame < go + 26 ? 0.5 * easeAt(frame, go, 26) : 0.5 + 0.5 * easeAt(frame, go + 26 + hold, 30);
    waiting = clamp01((frame - go - 24) / 4) * (1 - clamp01((frame - go - 26 - hold) / 5));
  }
  const head = at(t);
  const arrive = mode === 'send' ? go + 42 : mode === 'wait' ? go + 26 + 40 + 30 : 0;
  const ripple = arrive ? clamp01((frame - arrive) / 22) : 0;
  const packetTone = failed > 0.05 ? bad : tone;
  const tone2 = mix(tone, c.tertiary, 0.45);
  const done = (mode === 'send' || mode === 'wait') && frame > arrive + 6;
  const iconName = failed > 0.05 ? 'x' : waiting > 0.05 ? 'clock' : icon;

  const mid = at(0.25);
  const trail: React.ReactNode[] = [];
  if (mode !== 'stream' && t > 0.02 && !done) {
    for (let k = 1; k <= 4; k++) {
      const p = at(Math.max(0, t - k * 0.035));
      trail.push(<circle key={k} cx={p.x} cy={p.y} r={size * 0.32 * (1 - k * 0.15)} fill={packetTone} opacity={(0.34 - k * 0.07) * (failed > 0.05 ? 0 : 1)} />);
    }
  }
  const shards: React.ReactNode[] = [];
  if (mode === 'fail' && failed > 0.02) {
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + 0.3;
      const rr = size * (0.55 + 0.9 * clamp01((frame - go - 30) / 18));
      shards.push(<circle key={k} cx={head.x + Math.cos(a) * rr} cy={head.y + Math.sin(a) * rr} r={size * 0.07} fill={bad} opacity={Math.max(0, 1 - (frame - go - 30) / 26)} />);
    }
  }

  const streamDots: React.ReactNode[] = [];
  if (mode === 'stream') {
    const n = 5;
    const period = 40;
    for (let k = 0; k < n; k++) {
      if (local < 14) continue;
      const u = ((((local - 14) / period + k / n) % 1) + 1) % 1;
      const p = at(u);
      const o = Math.min(clamp01(u * 8), clamp01((1 - u) * 8));
      streamDots.push(
        <g key={k} opacity={o}>
          <circle cx={p.x} cy={p.y} r={size * 0.34} fill={tone} opacity={0.2} />
          <circle cx={p.x} cy={p.y} r={size * 0.17} fill={`url(#${gid}-g)`} />
        </g>,
      );
    }
  }

  return (
    <>
      <svg width={1} height={1} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', opacity: 1 - exit, pointerEvents: 'none' }}>
        <defs>
          <linearGradient id={`${gid}-g`} gradientUnits="userSpaceOnUse" x1={from.x} y1={from.y} x2={to.x} y2={to.y}>
            <stop offset="0" stopColor={tone} />
            <stop offset="1" stopColor={tone2} />
          </linearGradient>
        </defs>
        <path d={d} fill="none" stroke={withAlpha(tone, 0.16)} strokeWidth={theme.space(2.5)} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} />
        <path d={d} fill="none" stroke={`url(#${gid}-g)`} strokeWidth={theme.strokeWidth} strokeLinecap="round" strokeDasharray={`${theme.space(1.25)} ${theme.space(1.5)}`} opacity={0.75 * draw} />
        {[from, to].map((p, i) => (
          <g key={i} opacity={draw}>
            <circle cx={p.x} cy={p.y} r={theme.space(2)} fill={withAlpha(tone, 0.14)} />
            <circle cx={p.x} cy={p.y} r={theme.space(1)} fill={i === 0 ? tone : tone2} stroke={c.surface} strokeWidth={theme.strokeWidth / 2} />
          </g>
        ))}
        {ripple > 0 && ripple < 1 && (
          <>
            <circle cx={to.x} cy={to.y} r={theme.space(2) + theme.space(8) * ripple} fill="none" stroke={tone} strokeWidth={theme.strokeWidth} opacity={0.7 * (1 - ripple)} />
            <circle cx={to.x} cy={to.y} r={theme.space(2) + theme.space(4.5) * ripple} fill={tone} opacity={0.22 * (1 - ripple)} />
          </>
        )}
        {trail}
        {shards}
        {streamDots}
      </svg>
      {mode !== 'stream' && t > 0 && !done && (
        <div
          style={{
            position: 'absolute',
            left: head.x + shakeX - size / 2,
            top: head.y - size / 2,
            opacity: 1 - exit,
            transform: `scale(${failed > 0.05 ? 1 + 0.08 * Math.sin(failed * Math.PI) : 1})`,
            filter: `drop-shadow(0 0 ${theme.space(2)}px ${withAlpha(packetTone, 0.55)})`,
            pointerEvents: 'none',
          }}
        >
          <IconDisc strong icon={iconName} size={size} tone={packetTone} />
        </div>
      )}
      {label && (
        <div
          style={{
            ...edgePill(failed > 0.05 ? bad : tone, 0),
            position: 'absolute',
            left: mid.x,
            top: mid.y - theme.space(5),
            transform: 'translate(-50%, -100%)',
            fontSize: theme.fontSizes.label,
            opacity: easeAt(frame, startFrame + 8, 12) * (1 - exit),
          }}
        >
          {label}
        </div>
      )}
      {mode === 'wait' && waiting > 0.01 && (
        <div style={{ ...edgePill(tone, 0), position: 'absolute', left: head.x, top: head.y - size * 0.9, transform: 'translate(-50%, -100%)', opacity: waiting * (1 - exit), display: 'flex', gap: theme.space(0.75), padding: `${theme.space(1)}px ${theme.space(1.75)}px` }}>
          {[0, 1, 2].map((k) => (
            <span key={k} style={{ width: theme.space(1), height: theme.space(1), borderRadius: '50%', backgroundColor: tone, transform: `translateY(${-Math.abs(Math.sin((frame - go) * 0.18 - k * 0.7)) * theme.space(0.9)}px)` }} />
          ))}
        </div>
      )}
      {mode === 'fail' && failed > 0.05 && (
        <div style={{ ...edgePill(bad, 0), position: 'absolute', left: head.x, top: head.y + size * 0.7, transform: `translate(-50%, 0) scale(${failed})`, opacity: failed * (1 - exit), display: 'flex', alignItems: 'center', gap: theme.space(0.75) }}>
          <Icon name="wifi-off" size={theme.fontSizes.caption} color={bad} />
          Lost
        </div>
      )}
    </>
  );
};

export default PacketSend;
