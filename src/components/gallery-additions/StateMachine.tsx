import React from 'react';
import { theme } from '../../theme/theme';
import { linearAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon } from '../shared/Icon';
import { arrowHead, DiagramBox, draw, mix, popAt, svgFill, titleText, useDiagram, withAlpha, type ActiveProps } from '../diagrams/shared';
import { edgePill, PathDot, tileBox, toneOf, withWalk } from './nodeKit';

export const manifest: ComponentManifest = {
  name: 'state-machine',
  group: 'diagram',
  oneLine: '2–8 states as icon pills and the events that move between them; the focus walks the machine and dots ride the transitions',
  useWhen: 'something that is always in one state and changes on events: a connection, an order, a login session, a traffic light',
  notIf: 'steps that run once in order → process-steps; a loop with no events → cycle-diagram; a yes/no question tree → decision-tree',
  slots: ['states[{id?, label, icon?, initial?, final?}] (2–8)', 'transitions[{from, to, label}] (ids)', 'active?', 'activeAt?[{index, at}]'],
  options: { layout: ['across', 'down'] },
  stagings: ['build-up', 'focus-and-fade'],
  cost: '1 per state (+1 per transition)',
  recall: true,
};

export interface MachineState {
  /** Used by `transitions`. Defaults to the label. */
  id?: string;
  label: string;
  icon?: string;
  /** Marks the starting state with an entry dot. */
  initial?: boolean;
  /** Draws a double border: the machine can stop here. */
  final?: boolean;
}

export interface MachineTransition {
  from: string;
  to: string;
  /** The event that causes it, e.g. "pay". */
  label: string;
}

export interface StateMachineProps extends LifecycleProps, ActiveProps {
  states: MachineState[];
  transitions: MachineTransition[];
  /** across: states on a line, return transitions arc above it. down: states stacked, return transitions arc to the right. */
  layout?: 'across' | 'down';
  width: number;
  height: number;
  /** Frames between one state (or transition) and the next. */
  stagger?: number;
}

const c = theme.colors;
type Pt = [number, number];

interface Edge {
  d: string;
  tip: Pt;
  angle: number;
  label: Pt;
  anchor: 'center-above' | 'center-below' | 'right';
  from: number;
  to: number;
  text: string;
}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

export const StateMachine: React.FC<StateMachineProps> = ({ states, transitions, layout = 'across', width, height, stagger = 7, ...rest }) => {
  const nS = Math.min(states.length, 8);
  const { frame, fps, exit, act, start } = useDiagram(withWalk(rest, nS, 4 + nS * stagger + 24, 28));
  const ss = states.slice(0, 8);
  const n = ss.length;
  if (n < 2) return null;
  const ids = ss.map((s) => s.id ?? s.label);
  const across = layout === 'across';
  const gap = theme.space(1.5);

  const dense = across && n > 4;
  const nodeH = across ? theme.space(dense ? 9 : 11) : Math.min(theme.space(11), (height / n) * 0.62);
  const nodeW = across ? Math.min((width / n) * (dense ? 0.7 : 0.8), theme.space(36)) : Math.min(width * 0.46, theme.space(36));
  const cx = (i: number): number => (across ? (width / n) * (i + 0.5) : width * 0.36);
  const cy = (i: number): number => (across ? height * 0.58 : (height / n) * (i + 0.5));

  const edges: Edge[] = [];
  transitions.forEach((t) => {
    const a = ids.indexOf(t.from);
    const b = ids.indexOf(t.to);
    if (a < 0 || b < 0) return;
    const [ax, ay, bx, by] = [cx(a), cy(a), cx(b), cy(b)];
    const text = t.label;
    if (across) {
      if (a === b) {
        const Y = ay - nodeH / 2;
        const H = theme.space(7);
        const x0 = ax - nodeW * 0.18;
        const x1 = ax + nodeW * 0.18;
        edges.push({ d: `M ${x0} ${Y} Q ${ax} ${Y - 2 * H} ${x1} ${Y - gap}`, tip: [x1, Y - gap], angle: Math.atan2(Y - gap - (Y - 2 * H), x1 - ax), label: [ax, Y - H - theme.space(1)], anchor: 'center-above', from: a, to: b, text });
      } else if (b === a + 1) {
        const sx = ax + nodeW / 2 + gap;
        const ex = bx - nodeW / 2 - gap;
        edges.push({ d: `M ${sx} ${ay} L ${ex - theme.strokeWidth * 2.8} ${by}`, tip: [ex, by], angle: 0, label: [(sx + ex) / 2, ay - theme.space(2)], anchor: 'center-above', from: a, to: b, text });
      } else {
        const up = b < a;
        const span = Math.abs(bx - ax);
        const H = clamp(span * 0.32, theme.space(8), theme.space(20));
        const Y = up ? ay - nodeH / 2 : ay + nodeH / 2;
        const Ye = up ? by - nodeH / 2 - gap : by + nodeH / 2 + gap;
        const mx = (ax + bx) / 2;
        const cyc = up ? Y - 2 * H : Y + 2 * H;
        edges.push({ d: `M ${ax} ${Y} Q ${mx} ${cyc} ${bx} ${Ye}`, tip: [bx, Ye], angle: Math.atan2(Ye - cyc, bx - mx), label: [mx, up ? Y - H - theme.space(1) : Y + H + theme.space(1)], anchor: up ? 'center-above' : 'center-below', from: a, to: b, text });
      }
    } else if (a === b) {
      const X = ax + nodeW / 2;
      const H = theme.space(7);
      edges.push({ d: `M ${X} ${ay - nodeH * 0.18} Q ${X + 2 * H} ${ay} ${X + gap} ${ay + nodeH * 0.18}`, tip: [X + gap, ay + nodeH * 0.18], angle: Math.atan2(nodeH * 0.18, -2 * H + gap), label: [X + H + theme.space(1.5), ay], anchor: 'right', from: a, to: b, text });
    } else if (b === a + 1) {
      const sy = ay + nodeH / 2 + gap;
      const ey = by - nodeH / 2 - gap;
      edges.push({ d: `M ${ax} ${sy} L ${ax} ${ey - theme.strokeWidth * 2.8}`, tip: [ax, ey], angle: Math.PI / 2, label: [ax + theme.space(2), (sy + ey) / 2], anchor: 'right', from: a, to: b, text });
    } else {
      const span = Math.abs(by - ay);
      const H = clamp(span * 0.3, theme.space(8), theme.space(20));
      const X = ax + nodeW / 2;
      const my = (ay + by) / 2;
      edges.push({ d: `M ${X} ${ay} Q ${X + 2 * H} ${my} ${X + gap} ${by}`, tip: [X + gap, by], angle: Math.atan2(by - my, -2 * H + gap), label: [X + H + theme.space(1.5), my], anchor: 'right', from: a, to: b, text });
    }
  });

  const stateAt = (i: number): number => start + 4 + i * stagger;
  const transAt = (k: number): number => start + 4 + n * stagger + 8 + k * stagger;
  const headLen = theme.strokeWidth * 4.5;
  const initial = ss.findIndex((s) => s.initial);
  const badge = nodeH * 0.66;

  return (
    <DiagramBox width={width} height={height} exit={exit}>
      <svg width={width} height={height} style={svgFill}>
        {initial >= 0 &&
          (() => {
            const p = linearAt(frame, stateAt(initial), 10);
            const x = cx(initial);
            const y = cy(initial);
            const [dx, dy] = across ? [1, 0] : [0, 1];
            const sx = x - dx * (nodeW / 2 + theme.space(9));
            const sy = y - dy * (nodeH / 2 + theme.space(7));
            const ex = x - dx * (nodeW / 2 + gap);
            const ey = y - dy * (nodeH / 2 + gap);
            return (
              <g opacity={p}>
                <circle cx={sx} cy={sy} r={theme.space(2)} fill={c.primary} />
                <circle cx={sx} cy={sy} r={theme.space(3.5)} fill="none" stroke={withAlpha(c.primary, 0.3)} strokeWidth={theme.strokeWidth} />
                <path d={`M ${sx + dx * theme.space(3.5)} ${sy + dy * theme.space(3.5)} L ${ex - dx * headLen * 0.7} ${ey - dy * headLen * 0.7}`} stroke={c.primary} strokeWidth={theme.strokeWidth} strokeLinecap={theme.lineCap} fill="none" />
                <polygon points={arrowHead(ex, ey, Math.atan2(dy, dx), headLen)} fill={c.primary} />
              </g>
            );
          })()}
        {edges.map((e, k) => {
          const p = linearAt(frame, transAt(k), 12);
          const w = Math.min(1, act.weight(e.from));
          const color = mix(withAlpha(toneOf(e.from), 0.55), c.primary, w);
          return (
            <g key={k} opacity={0.75 + 0.25 * Math.max(w, 1 - act.any)}>
              <path d={e.d} fill="none" stroke={color} strokeWidth={theme.strokeWidth * (1 + 0.4 * w)} strokeLinecap={theme.lineCap} {...draw(p)} />
              <polygon points={arrowHead(e.tip[0], e.tip[1], e.angle, headLen)} fill={withAlpha(w > 0.5 ? c.primary : toneOf(e.from), 0.9)} opacity={linearAt(frame, transAt(k) + 9, 3)} />
            </g>
          );
        })}
      </svg>

      {edges.map((e, k) => {
        const run = frame - (transAt(k) + 14);
        if (run <= 0) return null;
        const w = act.weight(e.from);
        const t = (((run / (w > 0.5 ? 34 : 70)) % 1) + 1) % 1;
        return <PathDot key={`dot${k}`} d={e.d} t={t} tone={w > 0.5 ? c.primary : toneOf(e.from)} size={theme.space(w > 0.5 ? 1.75 : 1.25)} opacity={Math.min(1, t * 8, (1 - t) * 8) * (0.55 + 0.45 * Math.max(w, 1 - act.any))} />;
      })}

      {ss.map((s, i) => {
        const pop = popAt(frame, fps, stateAt(i));
        const w = act.weight(i);
        const tone = toneOf(i);
        const on = theme.onFill(c.primary);
        return (
          <div
            key={i}
            style={{
              ...tileBox(w, { tone, radius: nodeH / 2 }),
              position: 'absolute',
              left: cx(i) - nodeW / 2,
              top: cy(i) - nodeH / 2,
              width: nodeW,
              height: nodeH,
              display: 'flex',
              alignItems: 'center',
              gap: theme.space(1.5),
              padding: `0 ${theme.space(2.5)}px 0 ${(nodeH - badge) / 2}px`,
              ...(s.final ? { boxShadow: `${theme.shadows.card}, 0 0 0 ${theme.space(0.75)}px ${c.background}, 0 0 0 ${theme.space(1.1)}px ${mix(tone, c.primary, w)}, 0 ${theme.space(1.5) * w}px ${theme.space(3) * w}px ${withAlpha(c.primary, 0.35 * w)}` } : {}),
              opacity: pop.opacity * act.dim(i),
              transform: `${tileBox(w).transform} scale(${pop.scale})`,
            }}
          >
            <div
              style={{
                flexShrink: 0,
                width: badge,
                height: badge,
                borderRadius: '50%',
                backgroundColor: mix(tone, c.surface, w * 0.92),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name={s.icon ?? (s.initial ? 'play' : s.final ? 'flag' : 'circle-dot')} size={badge * 0.56} color={mix(theme.onFill(tone), c.primary, w)} />
            </div>
            <span style={{ ...titleText, color: mix(c.text, on, w), fontSize: dense ? 22 : theme.fontSizes.label, fontWeight: theme.fontWeights.bold, lineHeight: theme.lineHeights.tight, whiteSpace: 'nowrap' }}>{s.label}</span>
          </div>
        );
      })}

      {edges.map((e, k) => {
        const pop = popAt(frame, fps, transAt(k) + 4);
        const w = act.weight(e.from);
        const tx = e.anchor === 'right' ? '0%' : '-50%';
        const ty = e.anchor === 'center-above' ? '-100%' : e.anchor === 'center-below' ? '0%' : '-50%';
        return (
          <div
            key={k}
            style={{
              ...edgePill(toneOf(e.from), w),
              position: 'absolute',
              left: e.label[0],
              top: e.label[1],
              opacity: pop.opacity * (1 - 0.35 * act.any * (1 - w)),
              transform: `translate(${tx}, ${ty}) scale(${pop.scale})`,
            }}
          >
            {e.text}
          </div>
        );
      })}
    </DiagramBox>
  );
};

export default StateMachine;
