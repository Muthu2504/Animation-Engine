import React from 'react';
import { theme } from '../../theme/theme';
import { linearAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon, type IconName } from '../shared/Icon';
import { arrowHead, DiagramBox, draw, mix, popAt, riseAt, svgFill, titleText, useDiagram, withAlpha } from '../diagrams/shared';
import { toneOf } from './nodeKit';

export const manifest: ComponentManifest = {
  name: 'flow-shape',
  group: 'diagram',
  oneLine: 'Round icon nodes flowing into one glowing centre, out of one, or through one process; dots travel along the links',
  useWhen: 'sources feed one result (converge), one source produces several outputs (diverge), or inputs are transformed into outputs (a reaction, a machine, a recipe)',
  notIf: 'ordered steps → process-steps; a branching graph with decisions → flowchart; one idea with unordered parts → hub-spoke; money or quantities flowing → sankey-diagram',
  slots: ['inputs[{label, icon?}] (0–5)', 'hub{label, icon?}', 'outputs[{label, icon?}] (0–5)'],
  options: { layout: ['across', 'down', 'around', 'equation'] },
  stagings: ['build-up'],
  cost: '1 per node',
  recall: true,
};

export interface FlowShapeNode {
  label: string;
  icon?: IconName;
}

export interface FlowShapeProps extends LifecycleProps {
  /** Things that go in. Leave empty for a one-to-many diagram. */
  inputs?: FlowShapeNode[];
  /** The single node in the middle: the result (many to one), the source (one to many) or the process. */
  hub: FlowShapeNode;
  /** Things that come out. Leave empty for a many-to-one diagram. */
  outputs?: FlowShapeNode[];
  /**
   * across: inputs left, hub in the middle, outputs right. down: the same, top to bottom.
   * around: the others sit in a ring round the hub. equation: one line, in + in → process → out + out.
   */
  layout?: 'across' | 'down' | 'around' | 'equation';
  width: number;
  height: number;
  /** Frames between one node and the next. */
  stagger?: number;
}

type Pt = [number, number];
interface Disc {
  x: number;
  y: number;
  r: number;
}

const c = theme.colors;

const bez = (p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt => {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ];
};

export const FlowShape: React.FC<FlowShapeProps> = ({ inputs = [], hub, outputs = [], layout = 'across', width, height, stagger = 10, ...rest }) => {
  const { frame, fps, exit, start } = useDiagram(rest);
  const nIn = Math.min(inputs.length, 5);
  const nOut = Math.min(outputs.length, 5);
  const ins = inputs.slice(0, nIn);
  const outs = outputs.slice(0, nOut);

  const tIn = (i: number): number => start + 4 + i * stagger;
  const tHub = nIn ? tIn(nIn - 1) + 16 : start + 4;
  const tOut = (j: number): number => tHub + 18 + j * stagger;

  const labelH = theme.space(6);
  const equation = layout === 'equation';
  const maxCount = Math.max(nIn, nOut, 1);

  // Disc size follows the room: bigger when there are few nodes.
  let D: number;
  let inD: Disc[] = [];
  let outD: Disc[] = [];
  let hubD: Disc;

  if (equation) {
    const items = nIn + nOut + 1;
    const glyphs = Math.max(nIn - 1, 0) + Math.max(nOut - 1, 0) + (nIn ? 1 : 0) + (nOut ? 1 : 0);
    D = Math.min(theme.space(13), width / (items * 1.25 + glyphs * 0.55 + 0.8));
    const hubR = (D * 1.35) / 2;
    const glyphW = D * 0.62;
    const widths: number[] = [];
    ins.forEach((_, i) => {
      if (i > 0) widths.push(glyphW);
      widths.push(D);
    });
    if (nIn) widths.push(glyphW);
    widths.push(hubR * 2);
    if (nOut) widths.push(glyphW);
    outs.forEach((_, j) => {
      if (j > 0) widths.push(glyphW);
      widths.push(D);
    });
    const gap = theme.space(1.5);
    const total = widths.reduce((s, w) => s + w, 0) + gap * (widths.length - 1);
    let x = (width - total) / 2;
    const cy = height / 2 - labelH / 2;
    const place: { x: number; w: number }[] = widths.map((w) => {
      const p = { x: x + w / 2, w };
      x += w + gap;
      return p;
    });
    let k = 0;
    ins.forEach((_, i) => {
      if (i > 0) k++;
      inD.push({ x: place[k].x, y: cy, r: D / 2 });
      k++;
    });
    if (nIn) k++;
    hubD = { x: place[k].x, y: cy, r: hubR };
    k++;
    if (nOut) k++;
    outs.forEach((_, j) => {
      if (j > 0) k++;
      outD.push({ x: place[k].x, y: cy, r: D / 2 });
      k++;
    });
  } else if (layout === 'around') {
    const all = nIn + nOut;
    D = Math.min(theme.space(12), height * 0.2);
    const rx = width / 2 - D - theme.space(6);
    const ry = height / 2 - D / 2 - labelH - theme.space(1);
    const spots: Disc[] = Array.from({ length: all }, (_, k) => {
      const a = -Math.PI / 2 + ((k + 0.5) / Math.max(all, 1)) * Math.PI * 2;
      return { x: width / 2 + Math.cos(a) * rx, y: height / 2 - labelH / 2 + Math.sin(a) * ry, r: D / 2 };
    });
    inD = spots.slice(0, nIn);
    outD = spots.slice(nIn);
    hubD = { x: width / 2, y: height / 2 - labelH / 2, r: D * 0.78 };
  } else if (layout === 'down') {
    const rows = [nIn > 0, true, nOut > 0].filter(Boolean).length;
    const rowH = height / rows;
    D = Math.min(theme.space(12), rowH * 0.42, (width / Math.max(nIn, nOut, 1)) * 0.6);
    let r = 0;
    const row = (list: number, rad: number): Disc[] => {
      const y = (r++ + 0.5) * rowH - labelH / 2;
      const pitch = Math.min(width / Math.max(list, 1), D + theme.space(14));
      return Array.from({ length: list }, (_, k) => ({ x: width / 2 + (k - (list - 1) / 2) * pitch, y, r: rad }));
    };
    inD = nIn ? row(nIn, D / 2) : [];
    hubD = row(1, (D * 1.35) / 2)[0];
    outD = nOut ? row(nOut, D / 2) : [];
  } else {
    const cols = [nIn > 0, true, nOut > 0].filter(Boolean).length;
    const colW = width / cols;
    D = Math.min(theme.space(13), (height / maxCount - labelH) * 0.86, colW * 0.5);
    let ci = 0;
    const col = (list: number, rad: number): Disc[] => {
      const x = (ci++ + 0.5) * colW;
      const pitch = Math.min(height / Math.max(list, 1), D + labelH + theme.space(3));
      return Array.from({ length: list }, (_, k) => ({ x, y: height / 2 - labelH / 2 + (k - (list - 1) / 2) * pitch, r: rad }));
    };
    inD = nIn ? col(nIn, D / 2) : [];
    hubD = col(1, (D * 1.35) / 2)[0];
    outD = nOut ? col(nOut, D / 2) : [];
  }

  const pulse = 1 + 0.04 * Math.sin(((frame - tHub) / 36) * Math.PI * 2);

  // A link between two discs: an S-curve with level (or upright) ends, trimmed to the discs.
  interface Link {
    p0: Pt;
    p1: Pt;
    p2: Pt;
    p3: Pt;
    tip: Pt;
    angle: number;
    tone: string;
    at: number;
  }
  const link = (a: Disc, b: Disc, tone: string, at: number, aLabel: boolean, spread = 0, _hubIsA = false): Link => {
    const gap = theme.space(1.5);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const horizontal = layout === 'across' || equation;
    const vertical = layout === 'down';
    let p0: Pt;
    let p3: Pt;
    let p1: Pt;
    let p2: Pt;
    if (horizontal) {
      const dir = dx >= 0 ? 1 : -1;
      const off = (d: Disc): number => (d.r > D / 2 + 1 ? spread * d.r * 0.7 : 0);
      const ay = a.y + off(a);
      const by = b.y + off(b);
      const edge = (d: Disc, yy: number): number => Math.sqrt(Math.max(d.r * d.r - (yy - d.y) * (yy - d.y), 0));
      p0 = [a.x + dir * (edge(a, ay) + gap), ay];
      p3 = [b.x - dir * (edge(b, by) + gap), by];
      const m = Math.abs(p3[0] - p0[0]) * 0.5;
      p1 = [p0[0] + dir * m, p0[1]];
      p2 = [p3[0] - dir * m, p3[1]];
    } else if (vertical) {
      const dir = dy >= 0 ? 1 : -1;
      const offx = (d: Disc): number => (d.r > D / 2 + 1 ? spread * d.r * 0.7 : 0);
      const ax = a.x + offx(a);
      const bx = b.x + offx(b);
      const edgeY = (d: Disc, xx: number): number => Math.sqrt(Math.max(d.r * d.r - (xx - d.x) * (xx - d.x), 0));
      p0 = [ax, a.y + dir * (edgeY(a, ax) + gap + (aLabel ? labelH : 0))];
      p3 = [bx, b.y - dir * (edgeY(b, bx) + gap)];
      const m = Math.abs(p3[1] - p0[1]) * 0.5;
      p1 = [p0[0], p0[1] + dir * m];
      p2 = [p3[0], p3[1] - dir * m];
    } else {
      const len = Math.hypot(dx, dy) || 1;
      p0 = [a.x + (dx / len) * (a.r + gap), a.y + (dy / len) * (a.r + gap)];
      p3 = [b.x - (dx / len) * (b.r + gap), b.y - (dy / len) * (b.r + gap)];
      p1 = [p0[0] + (p3[0] - p0[0]) / 3, p0[1] + (p3[1] - p0[1]) / 3];
      p2 = [p0[0] + ((p3[0] - p0[0]) * 2) / 3, p0[1] + ((p3[1] - p0[1]) * 2) / 3];
    }
    const head = theme.strokeWidth * 4.5;
    const ang = Math.atan2(p3[1] - p2[1], p3[0] - p2[0]);
    const end: Pt = [p3[0] - Math.cos(ang) * head * 0.7, p3[1] - Math.sin(ang) * head * 0.7];
    return { p0, p1, p2: [p2[0], p2[1]], p3: end, tip: p3, angle: ang, tone, at };
  };

  const links: Link[] = [];
  if (!equation) {
    ins.forEach((_, i) => links.push(link(inD[i], hubD, toneOf(i), tIn(i) + 8, layout === 'down', nIn > 1 ? (i / (nIn - 1)) * 2 - 1 : 0)));
    outs.forEach((_, j) => links.push(link(hubD, outD[j], toneOf(nIn + j), tHub + 8 + j * stagger, layout === 'down', nOut > 1 ? (j / (nOut - 1)) * 2 - 1 : 0, true)));
  }

  const headLen = theme.strokeWidth * 4.5;
  const hubGradient = `linear-gradient(135deg, ${c.primary}, ${mix(c.primary, c.tertiary, 0.55)})`;

  const disc = (n: FlowShapeNode, d: Disc, at: number, tone: string, key: string, big = false): React.ReactNode => {
    const pop = popAt(frame, fps, at);
    const r = riseAt(frame, fps, at + 4);
    const above = layout === 'around' && !big && d.y < hubD.y - d.r * 0.5;
    const halo = big ? theme.space(2.5) * (0.6 + 0.4 * Math.sin(((frame - at) / 36) * Math.PI * 2)) : 0;
    return (
      <React.Fragment key={key}>
        <div
          style={{
            position: 'absolute',
            left: d.x - d.r,
            top: d.y - d.r,
            width: d.r * 2,
            height: d.r * 2,
            boxSizing: 'border-box',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: big ? undefined : mix(c.surface, tone, 0.12),
            backgroundImage: big ? hubGradient : undefined,
            border: big ? 'none' : `${theme.strokeWidth}px solid ${tone}`,
            boxShadow: big
              ? `${theme.shadows.raised}, 0 0 0 ${theme.space(1.5) + halo}px ${withAlpha(c.primary, 0.18)}, 0 0 0 ${theme.space(3.5) + halo * 2}px ${withAlpha(c.primary, 0.08)}`
              : theme.shadows.card,
            opacity: pop.opacity,
            transform: `scale(${pop.scale * (big ? pulse : 1)})`,
          }}
        >
          {n.icon && <Icon name={n.icon} size={d.r * (big ? 0.95 : 0.9)} color={big ? c.onAccent : tone} />}
        </div>
        <div
          style={{
            ...titleText,
            position: 'absolute',
            left: d.x,
            ...(above ? { top: d.y - d.r - theme.space(1.25) } : { top: d.y + d.r + theme.space(big ? 3 : 1.25) }),
            width: Math.max(d.r * 3.2, theme.space(20)),
            transform: `translate(-50%, ${above ? '-100%' : '0'}) translateY(${r.shift * 8}px)`,
            textAlign: 'center',
            fontSize: big ? theme.fontSizes.body : theme.fontSizes.label,
            fontWeight: big ? theme.fontWeights.bold : theme.fontWeights.semibold,
            lineHeight: theme.lineHeights.tight,
            textWrap: 'balance',
            opacity: r.opacity,
          }}
        >
          {n.label}
        </div>
      </React.Fragment>
    );
  };

  const glyph = (text: string, x: number, y: number, size: number, at: number, key: string): React.ReactNode => {
    const pop = popAt(frame, fps, at);
    return (
      <div
        key={key}
        style={{
          position: 'absolute',
          left: x - size / 2,
          top: y - size / 2,
          width: size,
          height: size,
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: c.surfaceRaised,
          border: `${theme.strokeWidth / 2}px solid ${c.border}`,
          color: c.textMuted,
          fontFamily: theme.fonts.heading,
          fontSize: size * 0.62,
          fontWeight: theme.fontWeights.bold,
          lineHeight: 1,
          opacity: pop.opacity,
          transform: `scale(${pop.scale})`,
        }}
      >
        {text}
      </div>
    );
  };

  if (equation) {
    const nodes: React.ReactNode[] = [];
    const gs = D * 0.5;
    let at = start + 4;
    const step = Math.max(stagger / 2, 4);
    ins.forEach((n, i) => {
      if (i > 0) nodes.push(glyph('+', (inD[i - 1].x + inD[i].x) / 2, inD[i].y, gs, at, `p${i}`));
      nodes.push(disc(n, inD[i], at, toneOf(i), `in${i}`));
      at += step;
    });
    if (nIn) {
      nodes.push(glyph('→', (inD[nIn - 1].x + hubD.x) / 2, hubD.y, gs, at, 'a1'));
      at += step;
    }
    nodes.push(disc(hub, hubD, at, c.primary, 'hub', true));
    at += step;
    if (nOut) {
      nodes.push(glyph('→', (hubD.x + outD[0].x) / 2, hubD.y, gs, at, 'a2'));
      at += step;
    }
    outs.forEach((n, j) => {
      if (j > 0) nodes.push(glyph('+', (outD[j - 1].x + outD[j].x) / 2, outD[j].y, gs, at, `q${j}`));
      nodes.push(disc(n, outD[j], at, toneOf(nIn + j), `out${j}`));
      at += step;
    });
    return (
      <DiagramBox width={width} height={height} exit={exit}>
        {nodes}
      </DiagramBox>
    );
  }

  return (
    <DiagramBox width={width} height={height} exit={exit}>
      <svg width={width} height={height} style={svgFill}>
        {links.map((l, i) => {
          const p = linearAt(frame, l.at, 14);
          const d = `M ${l.p0[0]} ${l.p0[1]} C ${l.p1[0]} ${l.p1[1]} ${l.p2[0]} ${l.p2[1]} ${l.p3[0]} ${l.p3[1]}`;
          const flowing = frame - (l.at + 16);
          const dots: React.ReactNode[] = [];
          if (flowing > 0) {
            const period = 54;
            for (let k = 0; k < 3; k++) {
              const u = ((flowing / period + k / 3 + i * 0.13) % 1 + 1) % 1;
              const pt = bez(l.p0, l.p1, l.p2, l.p3, u);
              const o = Math.min(1, u * 7, (1 - u) * 7);
              dots.push(<circle key={`h${k}`} cx={pt[0]} cy={pt[1]} r={theme.space(1.5)} fill={l.tone} opacity={0.22 * o} />);
              dots.push(<circle key={`d${k}`} cx={pt[0]} cy={pt[1]} r={theme.space(0.75)} fill={l.tone} opacity={o} />);
            }
          }
          return (
            <g key={i}>
              <path d={d} fill="none" stroke={withAlpha(l.tone, 0.55)} strokeWidth={theme.strokeWidth * 1.1} strokeLinecap={theme.lineCap} {...draw(p)} />
              <polygon points={arrowHead(l.tip[0], l.tip[1], l.angle, headLen)} fill={withAlpha(l.tone, 0.85)} opacity={linearAt(frame, l.at + 10, 3)} />
              {dots}
            </g>
          );
        })}
      </svg>
      {ins.map((n, i) => disc(n, inD[i], tIn(i), toneOf(i), `in${i}`))}
      {disc(hub, hubD, tHub, c.primary, 'hub', true)}
      {outs.map((n, j) => disc(n, outD[j], tOut(j), toneOf(nIn + j), `out${j}`))}
    </DiagramBox>
  );
};

export default FlowShape;
