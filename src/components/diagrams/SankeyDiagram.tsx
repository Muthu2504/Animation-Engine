import React from 'react';
import { theme } from '../../theme/theme';
import { easeAt, linearAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { clamp, colorOf, DiagramBox, lerp, mix, svgFill, titleText, useDiagram, withAlpha, type ActiveProps, type DiagramColor } from './shared';

export const manifest: ComponentManifest = {
  name: 'sankey-diagram',
  group: 'diagram',
  oneLine: 'Columns of nodes joined by bands whose thickness is the amount flowing between them',
  useWhen: 'showing where a quantity comes from and where it goes: energy sources → uses, visitors → outcomes, budget → spending',
  notIf: 'parts of one whole → pie or stacked bar; steps that only shrink → funnel; no quantities → flowchart',
  slots: [
    'nodes[{id, label, column (0–2), color?}]',
    'flows[{from, to, value}]',
    'unit?',
    'paths?[[node ids]] (what active indexes; default nodes)',
    'active?',
    'activeAt?[{index, at}]',
  ],
  stagings: ['build-up', 'focus-and-fade'],
  cost: 6,
  recall: true,
};

export interface SankeyNode {
  id: string;
  label: string;
  /** 0 = left column. 2–3 columns. */
  column: number;
  color?: DiagramColor;
}

export interface SankeyFlow {
  from: string;
  to: string;
  value: number;
}

export interface SankeyDiagramProps extends LifecycleProps, ActiveProps {
  nodes: SankeyNode[];
  flows: SankeyFlow[];
  width: number;
  height: number;
  /** Appended to node values, e.g. "TWh" or "%". */
  unit?: string;
  /** Room reserved left and right for the outer columns' labels. */
  labelWidth?: number;
  /**
   * Named routes through the diagram. When given, `active`/`activeAt` index
   * into these and light the flows along the route; otherwise they index
   * `nodes` and light every flow touching that node.
   */
  paths?: string[][];
  /** Frames each column of bands takes to draw. */
  flowDuration?: number;
}

const c = theme.colors;
const fmt = (v: number, unit?: string): string => `${Math.round(v * 10) / 10}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (unit ? (/^[%‰°]/.test(unit) ? unit : ` ${unit}`) : '');

export const SankeyDiagram: React.FC<SankeyDiagramProps> = ({
  nodes,
  flows,
  width,
  height,
  unit,
  labelWidth,
  paths,
  flowDuration = 24,
  ...rest
}) => {
  const { frame, exit, act, start } = useDiagram(rest);
  const uid = React.useId().replace(/:/g, '');
  if (nodes.length === 0) return null;

  const ncol = Math.max(...nodes.map((n) => n.column)) + 1;
  const byId = new Map(nodes.map((n, i) => [n.id, i]));
  const live = flows.filter((f) => byId.has(f.from) && byId.has(f.to) && f.value > 0);
  const inSum = nodes.map((n) => live.filter((f) => f.to === n.id).reduce((s, f) => s + f.value, 0));
  const outSum = nodes.map((n) => live.filter((f) => f.from === n.id).reduce((s, f) => s + f.value, 0));
  const value = nodes.map((_n, i) => Math.max(inSum[i], outSum[i]));

  const labelW = labelWidth ?? Math.min(theme.space(28), width * 0.17);
  const nodeW = theme.space(3);
  const colX = (k: number): number => (ncol === 1 ? width / 2 : labelW + (k * (width - 2 * labelW - nodeW)) / (ncol - 1));
  const columns = Array.from({ length: ncol }, (_, k) => nodes.map((n, i) => ({ n, i })).filter((v) => v.n.column === k));
  const gap = clamp(height * 0.06, theme.space(3), theme.space(6));
  const scale = Math.min(
    ...columns.filter((col) => col.length > 0).map((col) => (height - gap * (col.length - 1)) / Math.max(1e-6, col.reduce((s, v) => s + value[v.i], 0))),
  );

  // Node rectangles.
  const top: number[] = new Array(nodes.length).fill(0);
  const h: number[] = nodes.map((_n, i) => value[i] * scale);
  columns.forEach((col) => {
    const total = col.reduce((s, v) => s + h[v.i], 0) + gap * (col.length - 1);
    let y = (height - total) / 2;
    col.forEach((v) => {
      top[v.i] = y;
      y += h[v.i] + gap;
    });
  });
  const cy = (i: number): number => top[i] + h[i] / 2;

  // Band offsets: outgoing sorted by target position, incoming by source position.
  const sy = new Map<SankeyFlow, number>();
  const ty = new Map<SankeyFlow, number>();
  nodes.forEach((n, i) => {
    let o = top[i] + (h[i] - outSum[i] * scale) / 2;
    live
      .filter((f) => f.from === n.id)
      .sort((a, b) => cy(byId.get(a.to) ?? 0) - cy(byId.get(b.to) ?? 0))
      .forEach((f) => {
        sy.set(f, o);
        o += f.value * scale;
      });
    let p = top[i] + (h[i] - inSum[i] * scale) / 2;
    live
      .filter((f) => f.to === n.id)
      .sort((a, b) => cy(byId.get(a.from) ?? 0) - cy(byId.get(b.from) ?? 0))
      .forEach((f) => {
        ty.set(f, p);
        p += f.value * scale;
      });
  });

  // Timing: column k's nodes grow, then its outgoing bands draw left → right.
  const colNodeAt: number[] = [start];
  for (let k = 1; k < ncol; k++) colNodeAt.push(colNodeAt[k - 1] + 8 + flowDuration - 8);
  const nodeAt = (i: number): number => colNodeAt[nodes[i].column] + columns[nodes[i].column].findIndex((v) => v.i === i) * 2;
  const flowAt = (f: SankeyFlow): number => colNodeAt[nodes[byId.get(f.from) ?? 0].column] + 8;

  // Highlight sets.
  const flowsOf = (item: number): Set<SankeyFlow> => {
    const set = new Set<SankeyFlow>();
    if (paths) {
      const p = paths[item] ?? [];
      p.slice(1).forEach((id, k) => live.forEach((f) => f.from === p[k] && f.to === id && set.add(f)));
    } else {
      const id = nodes[item]?.id;
      live.forEach((f) => (f.from === id || f.to === id) && set.add(f));
    }
    return set;
  };
  const nodesOf = (item: number): Set<number> => {
    const set = new Set<number>();
    if (paths) (paths[item] ?? []).forEach((id) => byId.has(id) && set.add(byId.get(id) ?? 0));
    else if (item >= 0 && item < nodes.length) set.add(item);
    return set;
  };
  const items = [act.from, act.to].filter((v): v is number => v !== undefined && v >= 0);
  const flowW = (f: SankeyFlow): number => Math.min(1, items.reduce((s, it) => s + (flowsOf(it).has(f) ? act.weight(it) : 0), 0));
  const nodeW8 = (i: number): number => {
    let w = items.reduce((s, it) => s + (nodesOf(it).has(i) ? act.weight(it) : 0), 0);
    if (!paths) live.forEach((f) => (f.from === nodes[i].id || f.to === nodes[i].id) && (w = Math.max(w, flowW(f) * 0.6)));
    return Math.min(1, w);
  };
  const colorAt = (i: number): string => colorOf(nodes[i].color, i);

  return (
    <DiagramBox width={width} height={height} exit={exit}>
      <svg width={width} height={height} style={svgFill}>
        <defs>
          {live.map((f, k) => {
            const a = byId.get(f.from) ?? 0;
            const b = byId.get(f.to) ?? 0;
            const x0 = colX(nodes[a].column) + nodeW;
            const x1 = colX(nodes[b].column);
            const p = easeAt(frame, flowAt(f), flowDuration);
            return (
              <React.Fragment key={k}>
                <linearGradient id={`${uid}g${k}`} gradientUnits="userSpaceOnUse" x1={x0} x2={x1} y1={0} y2={0}>
                  <stop offset="0" stopColor={colorAt(a)} />
                  <stop offset="1" stopColor={colorAt(b)} />
                </linearGradient>
                <clipPath id={`${uid}c${k}`}>
                  <rect x={x0 - 1} y={0} width={Math.max(0, (x1 - x0 + 2) * p)} height={height} />
                </clipPath>
              </React.Fragment>
            );
          })}
        </defs>
        {live.map((f, k) => {
          const a = byId.get(f.from) ?? 0;
          const b = byId.get(f.to) ?? 0;
          const x0 = colX(nodes[a].column) + nodeW;
          const x1 = colX(nodes[b].column);
          const mx = (x0 + x1) / 2;
          const t = f.value * scale;
          const s0 = sy.get(f) ?? 0;
          const t0 = ty.get(f) ?? 0;
          const d = `M ${x0} ${s0} C ${mx} ${s0}, ${mx} ${t0}, ${x1} ${t0} L ${x1} ${t0 + t} C ${mx} ${t0 + t}, ${mx} ${s0 + t}, ${x0} ${s0 + t} Z`;
          const w = flowW(f);
          const opacity = lerp(0.42, 0.85, w) * (1 - 0.72 * act.any * (1 - w));
          return <path key={k} d={d} fill={`url(#${uid}g${k})`} opacity={opacity} clipPath={`url(#${uid}c${k})`} />;
        })}
        {nodes.map((n, i) => {
          const p = easeAt(frame, nodeAt(i), 12);
          const w = nodeW8(i);
          const hh = h[i] * p;
          return (
            <rect
              key={n.id}
              x={colX(n.column)}
              y={cy(i) - hh / 2}
              width={nodeW}
              height={Math.max(0, hh)}
              rx={Math.min(theme.radius / 2, hh / 2)}
              fill={mix(colorAt(i), c.onAccent, 0.15 * w)}
              opacity={linearAt(frame, nodeAt(i), 4) * (1 - 0.6 * act.any * (1 - w))}
            />
          );
        })}
      </svg>

      {nodes.map((n, i) => {
        const w = nodeW8(i);
        const k = n.column;
        const outer = k === 0 || k === ncol - 1;
        const leftSide = k === 0 && ncol > 1;
        const o = linearAt(frame, nodeAt(i) + 6, 8) * (1 - 0.6 * act.any * (1 - w));
        const pos: React.CSSProperties = leftSide
          ? { right: width - colX(k) + theme.space(1.5), textAlign: 'right', alignItems: 'flex-end' }
          : { left: colX(k) + nodeW + theme.space(1.5), alignItems: 'flex-start' };
        return (
          <div
            key={n.id}
            style={{
              position: 'absolute',
              top: cy(i),
              ...pos,
              maxWidth: outer ? labelW - theme.space(2) : undefined,
              transform: 'translateY(-50%)',
              display: 'flex',
              flexDirection: 'column',
              padding: outer ? 0 : `${theme.space(0.5)}px ${theme.space(1)}px`,
              borderRadius: theme.radius / 2,
              backgroundColor: outer ? 'transparent' : withAlpha(c.background, 0.82),
              opacity: o,
            }}
          >
            <div style={{ ...titleText, fontSize: theme.fontSizes.caption, color: mix(c.textMuted, c.text, w), whiteSpace: 'nowrap' }}>{n.label}</div>
            <div
              style={{
                fontFamily: theme.fonts.heading,
                fontSize: theme.fontSizes.label,
                fontWeight: theme.fontWeights.bold,
                lineHeight: theme.lineHeights.tight,
                color: mix(colorAt(i), c.text, 0.35 + 0.35 * w),
                fontVariantNumeric: 'tabular-nums',
                whiteSpace: 'nowrap',
              }}
            >
              {fmt(value[i], unit)}
            </div>
          </div>
        );
      })}
    </DiagramBox>
  );
};

export default SankeyDiagram;
