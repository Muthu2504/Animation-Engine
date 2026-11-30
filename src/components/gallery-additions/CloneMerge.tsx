import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { mix, titleText, withAlpha } from '../diagrams/shared';
import { IconDisc, tileBox } from './nodeKit';
import { accentColor, lerp, type AccentColor, type Point } from '../focus/util';

export const manifest: ComponentManifest = {
  name: 'clone-merge',
  group: 'focus',
  oneLine: 'Copies of a chip fly out of one spot to several (clone), or several chips fly into one and join (merge)',
  useWhen: 'one thing is copied, forked or sent to many places; or many things are combined, collected or merged into one',
  notIf: 'one item moving to one place → packet-send; items trading places → swap; a layout that changes → carry',
  slots: ['from[{x,y}]', 'to[{x,y}]', 'label', 'icon?'],
  options: { color: ['primary', 'secondary', 'positive', 'negative', 'text'] },
  stagings: ['build-up'],
  cost: 1,
  recall: false,
};

export interface CloneMergeProps extends LifecycleProps {
  /** Where the chips start. One point + several `to` = clone. */
  from: Point[];
  /** Where the chips end. Several `from` + one point = merge. */
  to: Point[];
  label: string;
  icon?: string;
  color?: AccentColor;
  /** Frames between one chip leaving and the next. */
  stagger?: number;
  /** Frames one chip takes to fly. */
  travel?: number;
  /** Chip width in px. */
  chipWidth?: number;
}

export const CloneMerge: React.FC<CloneMergeProps> = ({ from, to, label, icon, color = 'primary', stagger = 6, travel = 28, chipWidth = 220, startFrame = 0, exitFrame }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  if (frame < startFrame || from.length === 0 || to.length === 0) return null;
  const tone = accentColor(color);
  const merge = to.length === 1 && from.length > 1;
  const n = merge ? from.length : to.length;
  const chipH = theme.space(8);
  const lastEnd = startFrame + 10 + (n - 1) * stagger + travel;
  const joined = merge ? progressAt(frame, fps, lastEnd - 2, 'bouncy') : 0;

  const chip = (x: number, y: number, key: string, o = 1, scale = 1, glow = 0): React.ReactNode => (
    <div
      key={key}
      style={{
        ...tileBox(glow * 0.45, { tone, accent: tone, radius: chipH / 2 }),
        color: theme.colors.text,
        position: 'absolute',
        left: x - chipWidth / 2,
        top: y - chipH / 2,
        width: chipWidth,
        height: chipH,
        display: 'flex',
        alignItems: 'center',
        gap: theme.space(1.5),
        padding: `0 ${theme.space(3)}px 0 ${theme.space(1)}px`,
        opacity: o * (1 - exit),
        transform: `${tileBox(glow * 0.45).transform} scale(${scale})`,
      }}
    >
      <IconDisc icon={icon ?? 'file'} size={chipH - theme.space(2)} tone={tone} />
      <div style={{ ...titleText, color: 'inherit', fontSize: theme.fontSizes.label, whiteSpace: 'nowrap' }}>{label}</div>
    </div>
  );

  const trails: React.ReactNode[] = [];
  const pairs = merge ? from.map((p) => [p, to[0]] as const) : to.map((p) => [from[0], p] as const);
  pairs.forEach(([a, b], i) => {
    const my = (a.y + b.y) / 2;
    const dpath = `M ${a.x} ${a.y} C ${a.x} ${my}, ${b.x} ${my}, ${b.x} ${b.y}`;
    const e = easeAt(frame, startFrame + i * stagger, 20);
    trails.push(<path key={i} d={dpath} fill="none" stroke={withAlpha(mix(tone, theme.colors.tertiary, i / Math.max(1, pairs.length)), 0.55)} strokeWidth={theme.strokeWidth} strokeLinecap="round" strokeDasharray={`${theme.space(1.25)} ${theme.space(1.5)}`} opacity={e * (1 - easeAt(frame, lastEnd + 4, 24))} />);
  });
  const rings: React.ReactNode[] = [];
  const landings = merge ? [{ p: to[0], at: lastEnd }] : to.map((p, i) => ({ p, at: startFrame + 10 + i * stagger + travel }));
  landings.forEach((l, i) => {
    const k = (frame - l.at) / 22;
    if (k > 0 && k < 1) rings.push(<circle key={i} cx={l.p.x} cy={l.p.y} r={chipH * 0.6 + theme.space(7) * k} fill="none" stroke={tone} strokeWidth={theme.strokeWidth} opacity={0.65 * (1 - k)} />);
  });

  const els: React.ReactNode[] = [];
  if (!merge) {
    // clone: the source chip rests; copies peel off it
    const src = from[0];
    els.push(chip(src.x, src.y, 'src', easeAt(frame, startFrame, 10)));
    to.forEach((dst, i) => {
      const at = startFrame + 10 + i * stagger;
      const e = easeAt(frame, at, travel);
      if (e <= 0) return;
      const lift = Math.sin(e * Math.PI) * theme.space(4);
      els.push(chip(lerp(src.x, dst.x, e), lerp(src.y, dst.y, e) - lift, `c${i}`, Math.min(1, e * 6), 0.9 + 0.1 * e, Math.sin(Math.min(1, e) * Math.PI)));
    });
  } else {
    // merge: chips fly in and the result pops
    const dst = to[0];
    from.forEach((src, i) => {
      const at = startFrame + 10 + i * stagger;
      const appear = easeAt(frame, startFrame, 10);
      const e = easeAt(frame, at, travel);
      const gone = e >= 1;
      if (gone) return;
      const lift = Math.sin(e * Math.PI) * theme.space(4);
      els.push(chip(lerp(src.x, dst.x, e), lerp(src.y, dst.y, e) - lift, `m${i}`, appear * (1 - e * 0.3), 1 - 0.1 * e, Math.sin(e * Math.PI)));
    });
    if (joined > 0) els.push(chip(dst.x, dst.y, 'result', Math.min(1, joined * 2), 0.9 + 0.1 * joined, Math.max(0, 1 - (frame - lastEnd) / 18)));
  }
  return (
    <>
      <svg width={1} height={1} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', opacity: 1 - exit, pointerEvents: 'none' }}>
        {trails}
        {rings}
      </svg>
      {els}
    </>
  );
};

export default CloneMerge;
