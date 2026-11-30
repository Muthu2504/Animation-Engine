import React from 'react';
import { theme } from '../../theme/theme';
import { linearAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { edgePill, IconDisc, PathDot, tileBox, toneOf, withWalk } from './nodeKit';
import { arrowHead, DiagramBox, draw, mix, popAt, withAlpha, svgFill, titleText, useDiagram, type ActiveProps } from '../diagrams/shared';

export const manifest: ComponentManifest = {
  name: 'architecture-diagram',
  group: 'diagram',
  oneLine: '2–4 zones (users, app, data) each holding components, with arrows for the links between them',
  useWhen: 'how a system is put together: which parts live where and what talks to what (up to 10 components)',
  notIf: 'only stacked layers with no links → layer-stack; a sequence of messages → sequence-diagram; steps in time → process-steps',
  slots: ['zones[{label, items[{id?, label, icon?}]}] (2–4)', 'links[{from, to, label?}] (ids)', 'active?', 'activeAt?[{index, at}]'],
  options: { layout: ['tiers', 'layers'] },
  stagings: ['build-up', 'focus-and-fade'],
  cost: '1 per component (+1 per link)',
  recall: true,
};

export interface ArchItem {
  /** Used by `links`. Defaults to the label. */
  id?: string;
  label: string;
  icon?: string;
}

export interface ArchZone {
  label: string;
  items: ArchItem[];
}

export interface ArchLink {
  from: string;
  to: string;
  label?: string;
}

export interface ArchitectureDiagramProps extends LifecycleProps, ActiveProps {
  zones: ArchZone[];
  links?: ArchLink[];
  /** tiers: zones side by side, left to right. layers: zones as rows, top to bottom. */
  layout?: 'tiers' | 'layers';
  width: number;
  height: number;
  /** Frames between one component and the next. */
  stagger?: number;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const c = theme.colors;

const clipTo = (b: Box, dx: number, dy: number): [number, number] => {
  const k = Math.min(dx === 0 ? Infinity : b.w / 2 / Math.abs(dx), dy === 0 ? Infinity : b.h / 2 / Math.abs(dy));
  return [b.x + dx * k, b.y + dy * k];
};

export const ArchitectureDiagram: React.FC<ArchitectureDiagramProps> = ({ zones, links = [], layout = 'tiers', width, height, stagger = 7, ...rest }) => {
  const nAll = zones.slice(0, 4).reduce((s, zn) => s + zn.items.length, 0);
  const { frame, fps, exit, act, start } = useDiagram(withWalk(rest, nAll, 12 + zones.slice(0, 4).length * 5 + nAll * stagger + links.length * stagger + 20, 24));
  const zs = zones.slice(0, 4);
  const z = zs.length;
  if (z === 0) return null;

  const gap = theme.space(4);
  const labelH = theme.space(6);
  const nodeH = theme.space(12);
  const zoneBoxes: Box[] = [];
  const nodeBoxes = new Map<string, Box>();
  const order: { item: ArchItem; zone: number; flat: number; id: string }[] = [];
  let flat = 0;

  zs.forEach((zone, zi) => {
    const m = zone.items.length;
    let zb: Box;
    if (layout === 'tiers') {
      const zw = (width - gap * (z - 1)) / z;
      zb = { x: zi * (zw + gap), y: 0, w: zw, h: height };
    } else {
      const zh = (height - gap * (z - 1)) / z;
      zb = { x: 0, y: zi * (zh + gap), w: width, h: zh };
    }
    zoneBoxes.push(zb);
    zone.items.forEach((item, ii) => {
      let b: Box;
      if (layout === 'tiers') {
        const bodyH = zb.h - labelH - theme.space(3);
        const pitch = Math.min(bodyH / Math.max(m, 1), nodeH + theme.space(7));
        const y0 = zb.y + labelH + theme.space(1) + (bodyH - pitch * m) / 2;
        b = { x: zb.x + zb.w / 2, y: y0 + pitch * (ii + 0.5), w: Math.min(zb.w * 0.84, theme.space(38)), h: nodeH };
      } else {
        const bodyW = zb.w - theme.space(6);
        const nw = Math.min((bodyW / Math.max(m, 1)) * 0.82, theme.space(34));
        const pitch = Math.min(bodyW / Math.max(m, 1), nw + theme.space(6));
        const x0 = zb.x + zb.w / 2 - (pitch * (m - 1)) / 2;
        b = { x: x0 + pitch * ii, y: zb.y + labelH + (zb.h - labelH) / 2, w: nw, h: nodeH };
      }
      const id = item.id ?? item.label;
      nodeBoxes.set(id, b);
      order.push({ item, zone: zi, flat: flat++, id });
    });
  });

  const zoneAt = (zi: number): number => start + 2 + zi * 5;
  const nodeAt = (k: number): number => start + 12 + z * 5 + k * stagger;
  const linksAt = start + 12 + z * 5 + order.length * stagger + 6;
  const headLen = theme.strokeWidth * 4;
  const nodeIndex = new Map(order.map((o) => [o.id, o.flat]));
  const zoneOfId = new Map(order.map((o) => [o.id, o.zone]));

  // Each link is straight unless that would cross another component; then it bows round it.
  const hits = (p0: [number, number], p1: [number, number], o: Box): boolean => {
    const pad = theme.space(1);
    let t0 = 0;
    let t1 = 1;
    const d = [p1[0] - p0[0], p1[1] - p0[1]];
    const lo = [o.x - o.w / 2 - pad, o.y - o.h / 2 - pad];
    const hi = [o.x + o.w / 2 + pad, o.y + o.h / 2 + pad];
    for (let k = 0; k < 2; k++) {
      if (Math.abs(d[k]) < 1e-6) {
        if (p0[k] < lo[k] || p0[k] > hi[k]) return false;
      } else {
        const ta = (lo[k] - p0[k]) / d[k];
        const tb = (hi[k] - p0[k]) / d[k];
        t0 = Math.max(t0, Math.min(ta, tb));
        t1 = Math.min(t1, Math.max(ta, tb));
        if (t0 > t1) return false;
      }
    }
    return true;
  };
  const geo = links.flatMap((l) => {
    const a = nodeBoxes.get(l.from);
    const b = nodeBoxes.get(l.to);
    if (!a || !b) return [];
    const gapPx = theme.space(1.5);
    const blockers = [...nodeBoxes.values()].filter((o) => o !== a && o !== b);
    const blocked = blockers.find((o) => hits([a.x, a.y], [b.x, b.y], o));
    let ctl: [number, number] | undefined;
    if (blocked) {
      const dx0 = b.x - a.x;
      const dy0 = b.y - a.y;
      const l0 = Math.hypot(dx0, dy0) || 1;
      const sign = Math.abs(dy0 / l0) > 0.5 ? 1 : -1;
      const nx = (-dy0 / l0) * sign;
      const ny = (dx0 / l0) * sign;
      const bulge = blocked.w * 0.5 + theme.space(5);
      const flip = nx < 0 || (nx === 0 && ny < 0) ? -1 : 1;
      ctl = [(a.x + b.x) / 2 + nx * flip * bulge * 2, (a.y + b.y) / 2 + ny * flip * bulge * 2];
    }
    const tx0 = ctl ? ctl[0] : b.x;
    const ty0 = ctl ? ctl[1] : b.y;
    const sdx = tx0 - a.x;
    const sdy = ty0 - a.y;
    const sl = Math.hypot(sdx, sdy) || 1;
    const [sx0, sy0] = clipTo(a, sdx / sl, sdy / sl);
    const ex0 = ctl ? ctl[0] : a.x;
    const ey0 = ctl ? ctl[1] : a.y;
    const edx = ex0 - b.x;
    const edy = ey0 - b.y;
    const el = Math.hypot(edx, edy) || 1;
    const [tx1, ty1] = clipTo(b, edx / el, edy / el);
    const ux = sdx / sl;
    const uy = sdy / sl;
    const vx = -edx / el;
    const vy = -edy / el;
    const sx = sx0 + ux * gapPx;
    const sy = sy0 + uy * gapPx;
    const tx = tx1 - vx * gapPx;
    const ty = ty1 - vy * gapPx;
    const headLen2 = theme.strokeWidth * 4;
    const d = ctl
      ? `M ${sx} ${sy} Q ${ctl[0]} ${ctl[1]} ${tx - vx * headLen2 * 0.7} ${ty - vy * headLen2 * 0.7}`
      : `M ${sx} ${sy} L ${tx - vx * headLen2 * 0.7} ${ty - vy * headLen2 * 0.7}`;
    const mid: [number, number] = ctl ? [(sx + 2 * ctl[0] + tx) / 4, (sy + 2 * ctl[1] + ty) / 4] : [(sx + tx) / 2, (sy + ty) / 2];
    return [{ from: l.from, to: l.to, label: l.label, d, tip: [tx, ty] as [number, number], angle: Math.atan2(vy, vx), mid }];
  });

  return (
    <DiagramBox width={width} height={height} exit={exit}>
      <svg width={width} height={height} style={svgFill}>
        {zoneBoxes.map((b, zi) => {
          const p = linearAt(frame, zoneAt(zi), 12);
          return <rect key={zi} x={b.x} y={b.y} width={b.w} height={b.h} rx={theme.radius} fill={withAlpha(toneOf(zi), 0.045)} stroke={withAlpha(toneOf(zi), 0.4)} strokeWidth={theme.strokeWidth / 2} strokeDasharray={`${theme.strokeWidth * 2} ${theme.strokeWidth * 2}`} opacity={p} />;
        })}
        {geo.map((g, i) => {
          const at = linksAt + i * stagger;
          const p = linearAt(frame, at, 10);
          const w = Math.min(1, act.weight(nodeIndex.get(g.from) ?? -1) + act.weight(nodeIndex.get(g.to) ?? -1));
          const color = mix(toneOf(zoneOfId.get(g.from) ?? 0), c.primary, w);
          return (
            <g key={i} opacity={0.75 + 0.25 * Math.max(w, 1 - act.any)}>
              <path d={g.d} fill="none" stroke={color} strokeWidth={theme.strokeWidth * (1.2 + 0.4 * w)} strokeLinecap={theme.lineCap} {...draw(p)} />
              <polygon points={arrowHead(g.tip[0], g.tip[1], g.angle, headLen)} fill={color} opacity={linearAt(frame, at + 8, 3)} />
            </g>
          );
        })}
      </svg>

      {geo.map((g, i) => {
        const run = frame - (linksAt + i * stagger + 14);
        if (run <= 0) return null;
        const w = Math.min(1, act.weight(nodeIndex.get(g.from) ?? -1) + act.weight(nodeIndex.get(g.to) ?? -1));
        const t = (((run / (w > 0.5 ? 34 : 64) + i * 0.21) % 1) + 1) % 1;
        return <PathDot key={`dot${i}`} d={g.d} t={t} tone={w > 0.5 ? c.primary : toneOf(zoneOfId.get(g.from) ?? 0)} size={theme.space(1.5)} opacity={Math.min(1, t * 8, (1 - t) * 8)} />;
      })}

      {zs.map((zone, zi) => {
        const b = zoneBoxes[zi];
        const p = linearAt(frame, zoneAt(zi), 12);
        return (
          <div
            key={zi}
            style={{
              ...titleText,
              position: 'absolute',
              left: b.x + theme.space(3),
              top: b.y + theme.space(2),
              color: toneOf(zi),
              fontSize: theme.fontSizes.caption,
              fontWeight: theme.fontWeights.bold,
              letterSpacing: theme.letterSpacing.wide,
              textTransform: 'uppercase',
              opacity: p,
            }}
          >
            {zone.label}
          </div>
        );
      })}

      {order.map(({ item, flat: k, id, zone }) => {
        const b = nodeBoxes.get(id)!;
        const pop = popAt(frame, fps, nodeAt(k));
        const w = act.weight(k);
        return (
          <div
            key={id}
            style={{
              ...tileBox(w, { tone: toneOf(zone) }),
              position: 'absolute',
              left: b.x - b.w / 2,
              top: b.y - b.h / 2,
              width: b.w,
              height: b.h,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-start',
              gap: theme.space(2),
              padding: `0 ${theme.space(2.5)}px 0 ${theme.space(1.5)}px`,
              opacity: pop.opacity * act.dim(k),
              transform: `${tileBox(w).transform} scale(${pop.scale})`,
            }}
          >
            <IconDisc icon={item.icon} size={nodeH * 0.66} tone={w > 0.01 ? c.surface : toneOf(zone)} solid={w < 0.5} style={w >= 0.5 ? { backgroundColor: 'rgba(255,255,255,0.22)', boxShadow: 'none' } : undefined} />
            <span style={{ ...titleText, fontSize: theme.fontSizes.label, fontWeight: theme.fontWeights.bold, color: 'inherit', lineHeight: theme.lineHeights.tight }}>{item.label}</span>
          </div>
        );
      })}

      {geo.map((g, i) => {
        if (!g.label) return null;
        const pop = popAt(frame, fps, linksAt + i * stagger + 4);
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: g.mid[0],
              top: g.mid[1],
              ...edgePill(toneOf(0), 0),
              opacity: pop.opacity,
              transform: `translate(-50%, -50%) scale(${pop.scale})`,
            }}
          >
            {g.label}
          </div>
        );
      })}
    </DiagramBox>
  );
};

export default ArchitectureDiagram;
