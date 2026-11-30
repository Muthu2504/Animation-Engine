import React from 'react';
import { theme } from '../../theme/theme';
import { easeAt, linearAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { activeState, arrowHead, diagramColors, DiagramBox, draw, mix, popAt, svgFill, titleText, useDiagram, withAlpha, type ActiveProps } from './shared';
import { autoLayout } from './flowLayout';

export const manifest: ComponentManifest = {
  name: 'flowchart',
  group: 'diagram',
  oneLine: 'Start/process/decision boxes on a grid joined by labelled arrows; a token can walk a path',
  useWhen: 'logic with branches: yes/no decisions, what happens if…, an algorithm or rule',
  notIf: 'no branching → process-steps; a loop with no decisions → cycle-diagram',
  slots: [
    'nodes[{id, kind, label, row, col}]',
    'edges[{from, to, label?, tone?}]',
    'path?[node ids the token visits]',
    'active? (node index)',
    'activeAt?[{index, at}]',
  ],
  options: { auto: ['across', 'down'], kind: ['start', 'end', 'process', 'decision'], tone: ['yes', 'no', 'neutral'], route: ['h-v', 'v-h'] },
  stagings: ['build-up', 'focus-and-fade'],
  cost: 6,
  recall: true,
};

export type FlowNodeKind = 'start' | 'end' | 'process' | 'decision';

export interface FlowNode {
  id: string;
  kind: FlowNodeKind;
  label: string;
  /** Grid cell, 0-based. */
  row: number;
  col: number;
}

export interface FlowEdge {
  from: string;
  to: string;
  label?: string;
  tone?: 'yes' | 'no' | 'neutral';
  /** Elbow order when the nodes share neither row nor column. Default: decisions leave sideways (h-v), others v-h. */
  route?: 'h-v' | 'v-h';
}

/** A node whose grid cell may be left out when the chart is placed automatically (`auto`). */
export type AutoFlowNode = Omit<FlowNode, 'row' | 'col'> & { row?: number; col?: number };

export interface FlowchartProps extends LifecycleProps, ActiveProps {
  nodes: AutoFlowNode[];
  /** Place the nodes automatically (layers left to right, or top to bottom) instead of using each node's row and col. */
  auto?: 'across' | 'down';
  /** Drawn in this order. */
  edges: FlowEdge[];
  width: number;
  height: number;
  /** Node ids a token travels through, lighting each node as it arrives. */
  path?: string[];
  /** Frame the token sets off. Default: just after the chart has built. */
  tokenAt?: number;
  /** Frames between one edge starting to draw and the next. */
  stagger?: number;
}

type Pt = [number, number];

const c = theme.colors;
const EDGE_DRAW = 10;
const TOKEN_TRAVEL = 18;
const TOKEN_PAUSE = 8;

const polyLength = (pts: Pt[]): number => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);

const pointAlong = (pts: Pt[], t: number): Pt => {
  let remaining = polyLength(pts) * Math.min(1, Math.max(0, t));
  for (let i = 1; i < pts.length; i++) {
    const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (remaining <= seg || i === pts.length - 1) {
      const k = seg === 0 ? 0 : Math.min(1, remaining / seg);
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k];
    }
    remaining -= seg;
  }
  return pts[0];
};

/** Path through points with rounded elbows, ending `trim` px short of the last point. */
const roundedPath = (pts: Pt[], trim: number): string => {
  const out: Pt[] = pts.map((p) => [p[0], p[1]]);
  const last = out.length - 1;
  const lx = out[last][0] - out[last - 1][0];
  const ly = out[last][1] - out[last - 1][1];
  const ll = Math.hypot(lx, ly) || 1;
  out[last] = [out[last][0] - (lx / ll) * trim, out[last][1] - (ly / ll) * trim];
  let d = `M ${out[0][0]} ${out[0][1]}`;
  for (let i = 1; i < out.length; i++) {
    if (i === last) {
      d += ` L ${out[i][0]} ${out[i][1]}`;
      break;
    }
    const [x, y] = out[i];
    const inLen = Math.hypot(x - out[i - 1][0], y - out[i - 1][1]) || 1;
    const outLen = Math.hypot(out[i + 1][0] - x, out[i + 1][1] - y) || 1;
    const r = Math.min(theme.radius * 1.5, inLen / 2, outLen / 2);
    const a: Pt = [x - ((x - out[i - 1][0]) / inLen) * r, y - ((y - out[i - 1][1]) / inLen) * r];
    const b: Pt = [x + ((out[i + 1][0] - x) / outLen) * r, y + ((out[i + 1][1] - y) / outLen) * r];
    d += ` L ${a[0]} ${a[1]} Q ${x} ${y} ${b[0]} ${b[1]}`;
  }
  return d;
};

export const Flowchart: React.FC<FlowchartProps> = ({ nodes: given, edges, width, height, path, tokenAt, stagger = 8, auto, ...rest }) => {
  const { frame, fps, exit, act: propAct, start } = useDiagram(rest);
  const placed = auto ? autoLayout(given, edges, auto) : undefined;
  const nodes: FlowNode[] = given.map((nd) => ({ ...nd, row: placed?.get(nd.id)?.row ?? nd.row ?? 0, col: placed?.get(nd.id)?.col ?? nd.col ?? 0 }));
  if (nodes.length === 0) return null;

  const cols = Math.max(...nodes.map((nd) => nd.col)) + 1;
  const rows = Math.max(...nodes.map((nd) => nd.row)) + 1;
  const cellW = width / cols;
  const cellH = height / rows;
  const byId = new Map(nodes.map((nd, i) => [nd.id, { nd, i }]));
  const center = (nd: FlowNode): Pt => [(nd.col + 0.5) * cellW, (nd.row + 0.5) * cellH];
  const size = (nd: FlowNode): Pt =>
    nd.kind === 'decision'
      ? [Math.min(cellW * 0.82, theme.space(40)), Math.min(cellH * 0.72, theme.space(20))]
      : [Math.min(cellW * 0.74, theme.space(38)), Math.min(cellH * 0.5, theme.space(11))];

  const route = (e: FlowEdge): Pt[] | undefined => {
    const a = byId.get(e.from)?.nd;
    const b = byId.get(e.to)?.nd;
    if (!a || !b) return undefined;
    const [ax, ay] = center(a);
    const [bx, by] = center(b);
    const [aw, ah] = size(a);
    const [bw, bh] = size(b);
    const sx = Math.sign(bx - ax);
    const sy = Math.sign(by - ay);
    if (a.col === b.col) return [[ax, ay + (sy * ah) / 2], [bx, by - (sy * bh) / 2]];
    if (a.row === b.row) return [[ax + (sx * aw) / 2, ay], [bx - (sx * bw) / 2, by]];
    const mode = e.route ?? (a.kind === 'decision' ? 'h-v' : 'v-h');
    return mode === 'h-v'
      ? [[ax + (sx * aw) / 2, ay], [bx, ay], [bx, by - (sy * bh) / 2]]
      : [[ax, ay + (sy * ah) / 2], [ax, by], [bx - (sx * bw) / 2, by]];
  };
  const routes = edges.map(route);

  // Build order: edges draw in order; a node pops when the first edge reaches it.
  const nodeTime = new Map<string, number>();
  const targets = new Set(edges.map((e) => e.to));
  nodes.forEach((nd) => {
    if (!targets.has(nd.id)) nodeTime.set(nd.id, start);
  });
  let prev = start - stagger + 6;
  const edgeTime = edges.map((e) => {
    const t = Math.max(prev + stagger, (nodeTime.get(e.from) ?? prev + stagger) + 6);
    if (!nodeTime.has(e.from)) nodeTime.set(e.from, t - 6);
    nodeTime.set(e.to, Math.min(nodeTime.get(e.to) ?? Infinity, t + EDGE_DRAW - 2));
    prev = t;
    return t;
  });
  const buildEnd = Math.max(start, ...edgeTime.map((t) => t + EDGE_DRAW), ...nodes.map((nd) => nodeTime.get(nd.id) ?? start));

  // Token walk.
  const walk = (path ?? []).map((id) => byId.get(id)).filter((v): v is { nd: FlowNode; i: number } => v !== undefined);
  const tokenStart = tokenAt ?? buildEnd + 12;
  const hop = TOKEN_TRAVEL + TOKEN_PAUSE;
  const departAt = (k: number): number => tokenStart + TOKEN_PAUSE + k * hop;
  const act =
    walk.length > 0
      ? activeState(frame, { activeAt: walk.map((v, k) => ({ index: v.i, at: k === 0 ? tokenStart : departAt(k - 1) + TOKEN_TRAVEL - 3 })) })
      : propAct;

  let token: { pt: Pt; opacity: number } | undefined;
  if (walk.length > 1 && frame >= departAt(0)) {
    const k = Math.min(walk.length - 2, Math.floor((frame - departAt(0)) / hop));
    const local = frame - departAt(k);
    if (local >= 0 && local <= TOKEN_TRAVEL) {
      const ei = edges.findIndex((e) => e.from === walk[k].nd.id && e.to === walk[k + 1].nd.id);
      const pts = (ei >= 0 ? routes[ei] : undefined) ?? [center(walk[k].nd), center(walk[k + 1].nd)];
      token = {
        pt: pointAlong(pts, easeAt(frame, departAt(k), TOKEN_TRAVEL)),
        opacity: Math.min(1, local / 3, (TOKEN_TRAVEL - local) / 3 + 0.2),
      };
    }
  }

  const headLen = theme.strokeWidth * 4;
  const toneColor = (tone: FlowEdge['tone']): string => (tone === 'yes' ? c.positive : tone === 'no' ? c.negative : c.textMuted);
  const small = Math.min(...nodes.map((nd) => size(nd)[0])) < theme.space(26);
  const fontSize = small ? theme.fontSizes.caption : theme.fontSizes.label;

  return (
    <DiagramBox width={width} height={height} exit={exit}>
      <svg width={width} height={height} style={svgFill}>
        {edges.map((e, i) => {
          const pts = routes[i];
          if (!pts) return null;
          const p = linearAt(frame, edgeTime[i], EDGE_DRAW);
          const last = pts[pts.length - 1];
          const before = pts[pts.length - 2];
          const angle = Math.atan2(last[1] - before[1], last[0] - before[0]);
          const tip: Pt = [last[0] - Math.cos(angle) * theme.strokeWidth, last[1] - Math.sin(angle) * theme.strokeWidth];
          const w = Math.min(act.weight(byId.get(e.from)?.i ?? -1) + act.weight(byId.get(e.to)?.i ?? -1), 1);
          const color = mix(c.muted, c.primary, w * 0.6);
          return (
            <g key={i} opacity={0.55 + 0.45 * (1 - act.any * (1 - w))}>
              <path d={roundedPath(pts, headLen * 0.7 + theme.strokeWidth)} fill="none" stroke={color} strokeWidth={theme.strokeWidth} strokeLinecap={theme.lineCap} {...draw(p)} />
              <polygon points={arrowHead(tip[0], tip[1], angle, headLen)} fill={color} opacity={linearAt(frame, edgeTime[i] + EDGE_DRAW - 3, 3)} />
            </g>
          );
        })}
        {nodes.map((nd, i) => {
          const pop = popAt(frame, fps, nodeTime.get(nd.id) ?? start);
          const w = act.weight(i);
          const [x, y] = center(nd);
          const [nw, nh] = size(nd);
          const stroke = nd.kind === 'decision' ? diagramColors.violet : nd.kind === 'process' ? c.muted : c.textMuted;
          const common = {
            fill: mix(nd.kind === 'process' ? c.surface : c.surfaceRaised, c.primary, w),
            stroke: mix(stroke, c.primary, w),
            strokeWidth: theme.strokeWidth,
            strokeLinejoin: theme.lineJoin,
          };
          return (
            <g key={nd.id} opacity={pop.opacity * act.dim(i)} transform={`translate(${x} ${y}) scale(${pop.scale})`}>
              {nd.kind === 'decision' ? (
                <polygon points={`0,${-nh / 2} ${nw / 2},0 0,${nh / 2} ${-nw / 2},0`} {...common} />
              ) : (
                <rect x={-nw / 2} y={-nh / 2} width={nw} height={nh} rx={nd.kind === 'process' ? theme.radius : nh / 2} {...common} />
              )}
            </g>
          );
        })}
      </svg>

      {nodes.map((nd, i) => {
        const pop = popAt(frame, fps, nodeTime.get(nd.id) ?? start);
        const w = act.weight(i);
        const [x, y] = center(nd);
        const [nw, nh] = size(nd);
        const textW = nd.kind === 'decision' ? nw * 0.62 : nw - theme.space(3);
        return (
          <div
            key={nd.id}
            style={{
              ...titleText,
              position: 'absolute',
              left: x - textW / 2,
              top: y - nh / 2,
              width: textW,
              height: nh,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              fontSize,
              lineHeight: theme.lineHeights.tight,
              color: mix(c.text, c.onAccent, w),
              opacity: pop.opacity * act.dim(i),
              transform: `scale(${pop.scale})`,
            }}
          >
            {nd.label}
          </div>
        );
      })}

      {edges.map((e, i) => {
        const pts = routes[i];
        if (!pts || !e.label) return null;
        // Auto-placed charts: branches leave one decision on the same first leg, so labels sit on the second leg instead.
        const li = auto && pts.length >= 3 ? 1 : 0;
        const [lx, ly] = [(pts[li][0] + pts[li + 1][0]) / 2, (pts[li][1] + pts[li + 1][1]) / 2];
        // Vertical leg: sit beside the line so the label never hides a short arrow.
        const vertical = Math.abs(pts[li + 1][0] - pts[li][0]) < 1;
        const pop = popAt(frame, fps, edgeTime[i] + 3);
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: vertical ? lx + theme.space(1) : lx,
              top: ly,
              padding: `0 ${theme.space(1)}px`,
              backgroundColor: vertical ? 'transparent' : c.background,
              borderRadius: theme.radius / 2,
              color: toneColor(e.tone),
              fontSize: theme.fontSizes.caption,
              fontWeight: theme.fontWeights.semibold,
              lineHeight: theme.lineHeights.snug,
              whiteSpace: 'nowrap',
              opacity: pop.opacity,
              transform: `translate(${vertical ? 0 : -50}%, -50%) scale(${pop.scale})`,
              transformOrigin: vertical ? 'left center' : 'center',
            }}
          >
            {e.label}
          </div>
        );
      })}

      {/* Token rides above the edge labels. */}
      {token && (
        <svg width={width} height={height} style={svgFill}>
          <g opacity={token.opacity}>
            <circle cx={token.pt[0]} cy={token.pt[1]} r={theme.space(2.5)} fill={withAlpha(c.secondary, 0.3)} />
            <circle cx={token.pt[0]} cy={token.pt[1]} r={theme.space(1.25)} fill={c.secondary} stroke={c.onAccent} strokeWidth={theme.strokeWidth / 2} />
          </g>
        </svg>
      )}
    </DiagramBox>
  );
};

export default Flowchart;
