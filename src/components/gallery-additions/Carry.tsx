import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme, type GridRect } from '../../theme/theme';
import { easeAt, lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { mix, titleText, withAlpha } from '../diagrams/shared';
import { IconDisc, tileBox, toneOf } from './nodeKit';
import { lerp } from '../focus/util';

export const manifest: ComponentManifest = {
  name: 'carry',
  group: 'focus',
  oneLine: 'The same elements stay on screen and glide from one layout into the next scene\'s layout',
  useWhen: 'the next scene reuses the same items in a new arrangement (row → grid, list → cards): keep them, move them',
  notIf: 'elements are replaced rather than moved → scene-transition; one element moves to one spot → packet-send; zooming into one → zoom-into',
  slots: ['items[{label, icon?, from{x,y,width,height}, to{x,y,width,height}}]', 'at'],
  options: {},
  stagings: ['build-up'],
  cost: 1,
  recall: false,
};

export interface CarryItem {
  label: string;
  icon?: string;
  /** Where it sits in the first layout. */
  from: GridRect;
  /** Where it sits in the next layout. */
  to: GridRect;
}

export interface CarryProps extends LifecycleProps {
  items: CarryItem[];
  /** Frame the move starts. Before it, items rest in `from`. */
  at: number;
  /** Frames between one item starting and the next. */
  stagger?: number;
}

export const Carry: React.FC<CarryProps> = ({ items, at, stagger = 3, startFrame = 0, exitFrame }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  if (frame < startFrame) return null;
  const c = theme.colors;
  const cen = (r: GridRect) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });
  const rectAt = (it: CarryItem, e: number): GridRect => ({ x: lerp(it.from.x, it.to.x, e), y: lerp(it.from.y, it.to.y, e), width: lerp(it.from.width, it.to.width, e), height: lerp(it.from.height, it.to.height, e) });
  const ghost = easeAt(frame, at - 24, 16);
  return (
    <>
      <svg width={1} height={1} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', opacity: 1 - exit, pointerEvents: 'none' }}>
        {items.map((it, i) => {
          const tone = toneOf(i);
          const a = cen(it.from);
          const b = cen(it.to);
          const my = (a.y + b.y) / 2;
          const settled = easeAt(frame, at + i * stagger + 26, 16);
          return (
            <g key={i} opacity={ghost * (1 - settled)}>
              <rect x={it.to.x} y={it.to.y} width={it.to.width} height={it.to.height} rx={theme.radius} fill={withAlpha(tone, 0.06)} stroke={withAlpha(tone, 0.6)} strokeWidth={theme.strokeWidth} strokeDasharray={`${theme.space(1.5)} ${theme.space(1.25)}`} />
              <path d={`M ${a.x} ${a.y} C ${a.x} ${my}, ${b.x} ${my}, ${b.x} ${b.y}`} fill="none" stroke={withAlpha(tone, 0.5)} strokeWidth={theme.strokeWidth} strokeLinecap="round" strokeDasharray={`${theme.space(1)} ${theme.space(1.5)}`} />
            </g>
          );
        })}
      </svg>
      {items.map((it, i) => {
        const tone = toneOf(i);
        const enter = progressAt(frame, fps, startFrame + i * 4, 'snappy');
        const e = progressAt(frame, fps, at + i * stagger, 'snappy');
        const r = rectAt(it, e);
        const mid = Math.sin(Math.min(1, Math.max(0, e)) * Math.PI);
        const solid = mid > 0.45;
        const tall = r.height >= r.width * 0.78;
        const big = r.width > theme.space(34);
        const disc = Math.min(tall ? r.width * 0.42 : r.height * 0.5, theme.space(big ? 12 : 7));
        const ghosts = [0.12, 0.24].map((d) => ({ rr: rectAt(it, Math.max(0, e - d)), d }));
        return (
          <React.Fragment key={i}>
            {mid > 0.08 && ghosts.map((g) => (
              <div key={g.d} style={{ position: 'absolute', left: g.rr.x, top: g.rr.y, width: g.rr.width, height: g.rr.height, borderRadius: theme.radius, backgroundImage: `linear-gradient(165deg, ${withAlpha(tone, 0.3)}, ${withAlpha(mix(tone, c.tertiary, 0.4), 0.1)})`, opacity: mid * (0.55 - g.d) * (1 - exit), filter: `blur(${theme.space(0.5)}px)` }} />
            ))}
            <div
              style={{
                ...tileBox(mid, { tone, accent: tone, radius: theme.radius * 1.25 }),
                position: 'absolute',
                left: r.x,
                top: r.y,
                width: r.width,
                height: r.height,
                overflow: 'hidden',
                display: 'flex',
                flexDirection: tall ? 'column' : 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: theme.space(tall ? 2 : 2.5),
                padding: theme.space(2),
                color: solid ? theme.onFill(tone) : c.text,
                opacity: Math.min(1, enter * 2) * (1 - exit),
                transform: `${tileBox(mid).transform} scale(${(0.9 + 0.1 * enter) * (1 + 0.03 * mid)})`,
              }}
            >
              <div style={{ position: 'absolute', right: -r.width * 0.12, top: -r.height * 0.3, width: r.width * 0.7, height: r.width * 0.7, borderRadius: '50%', background: `radial-gradient(circle, ${withAlpha(tone, solid ? 0.28 : 0.16)}, ${withAlpha(tone, 0)} 70%)` }} />
              <div style={{ position: 'absolute', left: theme.space(1.75), top: theme.space(1.25), ...titleText, color: solid ? 'rgba(255,255,255,0.75)' : withAlpha(tone, 0.8), fontSize: theme.fontSizes.caption, fontWeight: theme.fontWeights.bold, letterSpacing: theme.letterSpacing.wide }}>{String(i + 1).padStart(2, '0')}</div>
              {it.icon && <IconDisc icon={it.icon} size={disc} tone={tone} style={solid ? { backgroundColor: 'rgba(255,255,255,0.24)', backgroundImage: 'none', boxShadow: `0 0 0 ${disc * 0.1}px rgba(255,255,255,0.2)` } : undefined} />}
              <div style={{ position: 'relative', ...titleText, color: 'inherit', fontSize: big ? theme.fontSizes.h3 : theme.fontSizes.label, fontWeight: theme.fontWeights.bold, whiteSpace: 'nowrap' }}>{it.label}</div>
            </div>
          </React.Fragment>
        );
      })}
    </>
  );
};

export default Carry;
