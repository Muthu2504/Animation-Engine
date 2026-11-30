/**
 * Path helpers for the newer diagrams (gantt, swimlane, roadmap, decision tree):
 * rounded elbow polylines, walking along a polyline, the travelling token and
 * text ink on colored fills. Not a component.
 */
import React from 'react';
import { theme } from '../../theme/theme';
import { withAlpha } from './shared';

export type Pt = [number, number];

const c = theme.colors;

export const polyLength = (pts: Pt[]): number =>
  pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);

/** Point at fraction t (0–1) of a polyline's length. */
export const pointAlong = (pts: Pt[], t: number): Pt => {
  if (pts.length === 1) return pts[0];
  let remaining = polyLength(pts) * Math.min(1, Math.max(0, t));
  for (let i = 1; i < pts.length; i++) {
    const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (remaining <= seg || i === pts.length - 1) {
      const k = seg === 0 ? 0 : Math.min(1, remaining / seg);
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k];
    }
    remaining -= seg;
  }
  return pts[pts.length - 1];
};

/** Drop consecutive duplicate / collinear points so elbows round cleanly. */
export const simplify = (pts: Pt[]): Pt[] => {
  const out: Pt[] = [];
  pts.forEach((p) => {
    const last = out[out.length - 1];
    if (last && Math.abs(last[0] - p[0]) < 0.5 && Math.abs(last[1] - p[1]) < 0.5) return;
    if (out.length >= 2) {
      const a = out[out.length - 2];
      const b = out[out.length - 1];
      const cross = (b[0] - a[0]) * (p[1] - b[1]) - (b[1] - a[1]) * (p[0] - b[0]);
      const dot = (b[0] - a[0]) * (p[0] - b[0]) + (b[1] - a[1]) * (p[1] - b[1]);
      if (Math.abs(cross) < 0.5 && dot >= 0) out[out.length - 1] = p;
      else out.push(p);
      return;
    }
    out.push(p);
  });
  return out;
};

/** Path through points with rounded elbows, ending `trim` px short of the last point. */
export const roundedPath = (input: Pt[], trim = 0, corner: number = theme.radius * 1.5): string => {
  const out: Pt[] = input.map((p) => [p[0], p[1]]);
  const last = out.length - 1;
  if (last < 1) return '';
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
    const r = Math.min(corner, inLen / 2, outLen / 2);
    const a: Pt = [x - ((x - out[i - 1][0]) / inLen) * r, y - ((y - out[i - 1][1]) / inLen) * r];
    const b: Pt = [x + ((out[i + 1][0] - x) / outLen) * r, y + ((out[i + 1][1] - y) / outLen) * r];
    d += ` L ${a[0]} ${a[1]} Q ${x} ${y} ${b[0]} ${b[1]}`;
  }
  return d;
};

/** Direction (radians) of a polyline's last segment. */
export const endAngle = (pts: Pt[]): number => {
  const a = pts[pts.length - 2];
  const b = pts[pts.length - 1];
  return Math.atan2(b[1] - a[1], b[0] - a[0]);
};

/** The coral travelling token used by flowchart-style walks. */
export const Token: React.FC<{ x: number; y: number; opacity?: number; scale?: number }> = ({ x, y, opacity = 1, scale = 1 }) => (
  <g opacity={opacity}>
    <circle cx={x} cy={y} r={theme.space(2.5) * scale} fill={withAlpha(c.secondary, 0.3)} />
    <circle cx={x} cy={y} r={theme.space(1.25) * scale} fill={c.secondary} stroke={c.onAccent} strokeWidth={theme.strokeWidth / 2} />
  </g>
);

const luminance = (hex: string): number => {
  const [r, g, b] = [1, 3, 5].map((o) => {
    const v = parseInt(hex.slice(o, o + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Readable text color on a #RRGGBB fill. */
export const inkOn = (fill: string): string => (luminance(fill) > 0.3 ? c.ink : c.onAccent);

/** Rough rendered width of a string at `size` px. */
export const textWidth = (s: string, size: number): number => s.length * size * 0.56;
