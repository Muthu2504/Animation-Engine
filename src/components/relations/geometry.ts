/**
 * Path geometry shared by the relation components.
 *
 * Every path is a dense polyline of sampled points. That keeps everything
 * deterministic and DOM-free: we know the exact length (for draw-on), can find
 * the point + tangent at any distance (for packets, labels and arrowheads) and
 * can perturb it with seeded noise (for the sketchy style).
 */
import { theme } from '../../theme/theme';

export interface Pt {
  x: number;
  y: number;
}

export type ConnectorShape =
  | 'straight'
  | 'curve'
  | 'elbow'
  | 's-curve'
  | 'arc-over'
  | 'loop'
  | 'spiral-in'
  | 'zigzag'
  | 'wavy'
  | 'step';
/** Axis order of an elbow path: hvh = horizontal-vertical-horizontal (Z), hv = L-shape. */
export type ElbowRoute = 'hvh' | 'vhv' | 'hv' | 'vh';

// ─── Tones ──────────────────────────────────────────────────────────────────

export type Tone = 'primary' | 'secondary' | 'positive' | 'negative' | 'neutral' | 'muted';

export const toneColor = (tone: Tone): string => {
  switch (tone) {
    case 'primary':
      return theme.colors.primary;
    case 'secondary':
      return theme.colors.secondary;
    case 'positive':
      return theme.colors.positive;
    case 'negative':
      return theme.colors.negative;
    case 'neutral':
      return theme.colors.textMuted;
    case 'muted':
      return theme.colors.muted;
  }
};

/** '#RRGGBB' + alpha → 'rgba(r,g,b,a)'. Used for tints/glows derived from theme colors. */
export const withAlpha = (hex: string, alpha: number): string => {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
};

// ─── Easing ─────────────────────────────────────────────────────────────────

/** Strong ease-out (cubic). Lines that "shoot out" and settle. */
export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

export const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));

// ─── Basic vector helpers ───────────────────────────────────────────────────

const lerp = (a: Pt, b: Pt, t: number): Pt => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const dist = (a: Pt, b: Pt): number => Math.hypot(b.x - a.x, b.y - a.y);

export const quadPoints = (p0: Pt, c: Pt, p1: Pt, n: number): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = lerp(p0, c, t);
    const b = lerp(c, p1, t);
    out.push(lerp(a, b, t));
  }
  return out;
};

/** Subdivide straight segments so every segment is ≤ `step` px (needed for sketchy noise). */
export const densify = (pts: Pt[], step = 8): Pt[] => {
  if (pts.length < 2) return pts.slice();
  const out: Pt[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const n = Math.max(1, Math.ceil(dist(a, b) / step));
    for (let k = 1; k <= n; k++) out.push(lerp(a, b, k / n));
  }
  return out;
};

/** Polyline through `corners` with each interior corner rounded by radius `r`. */
export const roundedPolyline = (corners: Pt[], r: number): Pt[] => {
  if (corners.length < 3) return densify(corners);
  const out: Pt[] = [corners[0]];
  for (let i = 1; i < corners.length - 1; i++) {
    const prev = corners[i - 1];
    const c = corners[i];
    const next = corners[i + 1];
    const dIn = dist(prev, c);
    const dOut = dist(c, next);
    const rr = Math.min(r, dIn / 2, dOut / 2);
    if (rr < 0.5) {
      out.push(c);
      continue;
    }
    const a = lerp(c, prev, rr / dIn);
    const b = lerp(c, next, rr / dOut);
    out.push(a);
    out.push(...quadPoints(a, c, b, 10).slice(1));
  }
  out.push(corners[corners.length - 1]);
  return densify(out);
};

// ─── Connector shapes ───────────────────────────────────────────────────────

export interface ShapeOptions {
  /** Curve: sideways bulge as a fraction of the distance (signed). Arc-over: arc height as a fraction (signed, + = up). */
  bend?: number;
  /** Elbow / s-curve / step: axis order. */
  route?: ElbowRoute;
  /** Elbow / step: corner radius. */
  cornerRadius?: number;
  /** Zigzag / wavy: sideways swing in px. */
  amplitude?: number;
  /** Zigzag / wavy: length of one full wave in px. */
  wavelength?: number;
  /** Spiral-in: number of turns before reaching the centre. */
  turns?: number;
  /** Step: number of stairs. */
  steps?: number;
  /** Loop: how far the self-loop sticks out, in px. */
  loopSize?: number;
}

export const cubicPoints = (p0: Pt, c1: Pt, c2: Pt, p1: Pt, n: number): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = lerp(p0, c1, t);
    const b = lerp(c1, c2, t);
    const c = lerp(c2, p1, t);
    out.push(lerp(lerp(a, b, t), lerp(b, c, t), t));
  }
  return out;
};

const smoothstep = (t: number): number => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

export const shapePoints = (from: Pt, to: Pt, shape: ConnectorShape, opts: ShapeOptions = {}): Pt[] => {
  const { bend, route, cornerRadius } = opts;
  const len = dist(from, to);
  const ux = len ? (to.x - from.x) / len : 1;
  const uy = len ? (to.y - from.y) / len : 0;
  // Normal that prefers screen-up, so "over" always means above the chord.
  let upx = uy;
  let upy = -ux;
  if (upy > 1e-6) {
    upx = -upx;
    upy = -upy;
  }
  const along = (s: number, off = 0): Pt => ({
    x: from.x + ux * s - uy * off,
    y: from.y + uy * s + ux * off,
  });
  const horizontal = route ? route === 'hvh' || route === 'hv' : Math.abs(to.x - from.x) >= Math.abs(to.y - from.y);

  switch (shape) {
    case 'straight':
      return densify([from, to]);
    case 'curve': {
      const b = bend ?? 0.22;
      const mid = lerp(from, to, 0.5);
      // Perpendicular (rotate direction 90° counter-clockwise in screen space).
      const c = { x: mid.x - uy * b * len * 2, y: mid.y + ux * b * len * 2 };
      return quadPoints(from, c, to, 72);
    }
    case 's-curve': {
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const c1 = horizontal ? { x: from.x + dx * 0.55, y: from.y } : { x: from.x, y: from.y + dy * 0.55 };
      const c2 = horizontal ? { x: to.x - dx * 0.55, y: to.y } : { x: to.x, y: to.y - dy * 0.55 };
      return cubicPoints(from, c1, c2, to, 80);
    }
    case 'arc-over': {
      const b = bend ?? 0.5;
      const h = Math.sign(b || 1) * Math.max(theme.space(8), Math.abs(b) * len) * (4 / 3);
      const c1 = { x: from.x + upx * h + ux * len * 0.08, y: from.y + upy * h + uy * len * 0.08 };
      const c2 = { x: to.x + upx * h - ux * len * 0.08, y: to.y + upy * h - uy * len * 0.08 };
      return cubicPoints(from, c1, c2, to, 90);
    }
    case 'loop': {
      const size = (opts.loopSize ?? Math.max(theme.space(13), len * 1.4)) * (4 / 3);
      const c1 = { x: from.x + upx * size - ux * size * 0.7, y: from.y + upy * size - uy * size * 0.7 };
      const c2 = { x: to.x + upx * size + ux * size * 0.7, y: to.y + upy * size + uy * size * 0.7 };
      return cubicPoints(from, c1, c2, to, 100);
    }
    case 'spiral-in': {
      const turns = opts.turns ?? 1.5;
      const a0 = Math.atan2(from.y - to.y, from.x - to.x);
      const n = Math.max(60, Math.round(turns * 110));
      const out: Pt[] = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const r = len * (1 - t);
        const a = a0 + Math.PI * 2 * turns * t;
        out.push({ x: to.x + Math.cos(a) * r, y: to.y + Math.sin(a) * r });
      }
      return out;
    }
    case 'zigzag': {
      const amp = opts.amplitude ?? theme.space(1.75);
      const wave = opts.wavelength ?? theme.space(4.5);
      const lead = Math.min(theme.space(3.5), len * 0.2);
      const m = Math.max(2, Math.round((len - lead * 2) / (wave / 2)));
      const seg = (len - lead * 2) / m;
      const corners: Pt[] = [from, along(lead)];
      for (let k = 0; k < m; k++) corners.push(along(lead + (k + 0.5) * seg, k % 2 === 0 ? -amp : amp));
      corners.push(along(len - lead), to);
      return roundedPolyline(corners, 3);
    }
    case 'wavy': {
      const amp = opts.amplitude ?? theme.space(1.5);
      const wave = opts.wavelength ?? theme.space(7);
      const lead = Math.min(theme.space(3), len * 0.15);
      const span = Math.max(1, len - lead * 2);
      const waves = Math.max(1, Math.round(span / wave));
      const n = Math.max(2, Math.ceil(len / 3));
      const out: Pt[] = [];
      for (let i = 0; i <= n; i++) {
        const s = (len * i) / n;
        const t = (s - lead) / span;
        const env = smoothstep((s - lead * 0.4) / theme.space(3)) * smoothstep((len - lead * 0.4 - s) / theme.space(3));
        out.push(along(s, t >= 0 && t <= 1 ? -amp * Math.sin(Math.PI * 2 * waves * t) * env : 0));
      }
      return out;
    }
    case 'step': {
      const n = Math.max(1, Math.round(opts.steps ?? 3));
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const corners: Pt[] = [from];
      // n risers, n + 1 treads; the first and last tread are half length so it starts and ends "flat".
      for (let k = 0; k < n; k++) {
        const run = (k + 0.5) / n;
        if (horizontal) {
          corners.push({ x: from.x + dx * run, y: from.y + (dy * k) / n });
          corners.push({ x: from.x + dx * run, y: from.y + (dy * (k + 1)) / n });
        } else {
          corners.push({ x: from.x + (dx * k) / n, y: from.y + dy * run });
          corners.push({ x: from.x + (dx * (k + 1)) / n, y: from.y + dy * run });
        }
      }
      corners.push(to);
      return roundedPolyline(corners, cornerRadius ?? theme.radius / 2);
    }
    case 'elbow':
    default: {
      let corners: Pt[];
      switch (route ?? 'hvh') {
        case 'hv':
          corners = [from, { x: to.x, y: from.y }, to];
          break;
        case 'vh':
          corners = [from, { x: from.x, y: to.y }, to];
          break;
        case 'vhv': {
          const my = (from.y + to.y) / 2;
          corners = [from, { x: from.x, y: my }, { x: to.x, y: my }, to];
          break;
        }
        case 'hvh':
        default: {
          const mx = (from.x + to.x) / 2;
          corners = [from, { x: mx, y: from.y }, { x: mx, y: to.y }, to];
          break;
        }
      }
      return roundedPolyline(corners, cornerRadius ?? theme.radius * 2);
    }
  }
};

// ─── Seeded noise (sketchy style) ───────────────────────────────────────────

/** Deterministic hash → [0, 1). Same inputs always give the same output. */
export const hash01 = (n: number, seed: number): number => {
  const s = Math.sin(n * 127.1 + seed * 311.7 + 74.7) * 43758.5453123;
  return s - Math.floor(s);
};

/** Smooth 1-D value noise in [-1, 1]. */
export const valueNoise = (x: number, seed: number): number => {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  const a = hash01(i, seed) * 2 - 1;
  const b = hash01(i + 1, seed) * 2 - 1;
  return a + (b - a) * u;
};

/**
 * Wobble a polyline sideways like a hand-drawn stroke. Ends stay pinned so
 * arrowheads and targets still line up exactly.
 */
export const sketchify = (pts: Pt[], seed = 1, amplitude = 3.5, wavelength = 70): Pt[] => {
  const d = densify(pts, 6);
  const cum = cumulative(d);
  const total = cum[cum.length - 1] || 1;
  return d.map((p, i) => {
    const a = d[Math.max(0, i - 1)];
    const b = d[Math.min(d.length - 1, i + 1)];
    const len = dist(a, b) || 1;
    const nx = -(b.y - a.y) / len;
    const ny = (b.x - a.x) / len;
    const s = cum[i];
    const taper = Math.sin(Math.PI * Math.min(1, s / total));
    const n =
      valueNoise(s / wavelength, seed) * 0.75 + valueNoise(s / (wavelength * 0.35), seed + 17) * 0.25;
    const off = n * amplitude * Math.min(1, taper * 3);
    return { x: p.x + nx * off, y: p.y + ny * off };
  });
};

// ─── Measuring & sampling ───────────────────────────────────────────────────

export const cumulative = (pts: Pt[]): number[] => {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1], pts[i]));
  return cum;
};

export interface MeasuredPath {
  pts: Pt[];
  cum: number[];
  length: number;
}

export const measure = (pts: Pt[]): MeasuredPath => {
  const cum = cumulative(pts);
  return { pts, cum, length: cum[cum.length - 1] ?? 0 };
};

const segmentIndex = (cum: number[], d: number): number => {
  let lo = 0;
  let hi = cum.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] <= d) lo = mid;
    else hi = mid;
  }
  return lo;
};

/** Point at distance `d` along the path. */
export const pointAt = (path: MeasuredPath, d: number): Pt => {
  const { pts, cum, length } = path;
  if (pts.length === 0) return { x: 0, y: 0 };
  if (pts.length === 1 || d <= 0) return pts[0];
  if (d >= length) return pts[pts.length - 1];
  const i = segmentIndex(cum, d);
  const segLen = cum[i + 1] - cum[i] || 1;
  return lerp(pts[i], pts[i + 1], (d - cum[i]) / segLen);
};

/** Tangent angle (radians) at distance `d`, averaged over a small window for stability. */
export const angleAt = (path: MeasuredPath, d: number, window = 10): number => {
  const a = pointAt(path, Math.max(0, d - window));
  const b = pointAt(path, Math.min(path.length, d + window));
  return Math.atan2(b.y - a.y, b.x - a.x);
};

/** Sub-path between distances d0..d1. */
export const slicePath = (path: MeasuredPath, d0: number, d1: number): Pt[] => {
  const { pts, cum } = path;
  const a = Math.max(0, Math.min(d0, path.length));
  const b = Math.max(a, Math.min(d1, path.length));
  const out: Pt[] = [pointAt(path, a)];
  for (let i = 0; i < pts.length; i++) {
    if (cum[i] > a && cum[i] < b) out.push(pts[i]);
  }
  out.push(pointAt(path, b));
  return out;
};

export const toPathD = (pts: Pt[]): string => {
  if (pts.length === 0) return '';
  let d = `M${pts[0].x.toFixed(2)},${pts[0].y.toFixed(2)}`;
  for (let i = 1; i < pts.length; i++) d += ` L${pts[i].x.toFixed(2)},${pts[i].y.toFixed(2)}`;
  return d;
};

/** Normalise an angle (degrees) so text placed along it never reads upside-down. */
export const readableAngle = (deg: number): number => {
  let a = ((deg % 360) + 360) % 360;
  if (a > 90 && a < 270) a -= 180;
  if (a >= 270) a -= 360;
  return a;
};

// ─── Offsets, ribbons, splines, colour mixing ───────────────────────────────

/** Unit normal (left of travel direction, screen space) at every vertex. */
export const normalsOf = (pts: Pt[]): Pt[] =>
  pts.map((_, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const len = dist(a, b) || 1;
    return { x: -(b.y - a.y) / len, y: (b.x - a.x) / len };
  });

/** Shift a polyline sideways by `off` px (constant, or per vertex). */
export const offsetPolyline = (pts: Pt[], off: number | ((i: number) => number)): Pt[] => {
  const ns = normalsOf(pts);
  return pts.map((p, i) => {
    const o = typeof off === 'number' ? off : off(i);
    return { x: p.x + ns[i].x * o, y: p.y + ns[i].y * o };
  });
};

export interface BlockHead {
  /** Base → tip distance. */
  length: number;
  /** Full width of the head base. */
  width: number;
}

/**
 * Closed outline of a chunky band of `thickness` along the path from d0 to d1,
 * optionally ending in a triangular head whose base sits at d1. Used by the
 * block arrows and the bold cycle arrows.
 */
export const blockArrowD = (path: MeasuredPath, d0: number, d1: number, thickness: number, head?: BlockHead): string => {
  const body = slicePath(path, d0, Math.max(d0, d1));
  const left = offsetPolyline(body, thickness / 2);
  const right = offsetPolyline(body, -thickness / 2).reverse();
  const outline: Pt[] = [...left];
  if (head) {
    const base = pointAt(path, d1);
    // Aim the head slightly ahead on the path so it follows curves.
    const ang = angleAt(path, Math.min(path.length, d1 + head.length * 0.5), Math.max(4, head.length * 0.5));
    const tx = Math.cos(ang);
    const ty = Math.sin(ang);
    outline.push(
      { x: base.x - ty * (head.width / 2), y: base.y + tx * (head.width / 2) },
      { x: base.x + tx * head.length, y: base.y + ty * head.length },
      { x: base.x + ty * (head.width / 2), y: base.y - tx * (head.width / 2) },
    );
  }
  outline.push(...right);
  return `${toPathD(outline)} Z`;
};

/** Smooth curve (Catmull-Rom) passing through every given point. */
export const smoothThrough = (p: Pt[], perSegment = 28): Pt[] => {
  if (p.length < 3) return densify(p);
  const out: Pt[] = [p[0]];
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[Math.max(0, i - 1)];
    const p1 = p[i];
    const p2 = p[i + 1];
    const p3 = p[Math.min(p.length - 1, i + 2)];
    for (let k = 1; k <= perSegment; k++) {
      const t = k / perSegment;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number): number =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push({ x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y) });
    }
  }
  return out;
};

/** Points along a circular arc (degrees, screen space: increasing angle = clockwise). */
export const arcPoints = (cx: number, cy: number, r: number, startDeg: number, endDeg: number, stepDeg = 2): Pt[] => {
  const n = Math.max(2, Math.ceil(Math.abs(endDeg - startDeg) / stepDeg));
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const a = ((startDeg + ((endDeg - startDeg) * i) / n) * Math.PI) / 180;
    out.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
  }
  return out;
};

/** Blend two '#RRGGBB' colours. t = 0 → a, t = 1 → b. */
export const mixHex = (a: string, b: string, t: number): string => {
  const pa = /^#([0-9a-f]{6})$/i.exec(a);
  const pb = /^#([0-9a-f]{6})$/i.exec(b);
  if (!pa || !pb) return t < 0.5 ? a : b;
  const na = parseInt(pa[1], 16);
  const nb = parseInt(pb[1], 16);
  const k = clamp01(t);
  const ch = (shift: number): number =>
    Math.round(((na >> shift) & 255) + (((nb >> shift) & 255) - ((na >> shift) & 255)) * k);
  return `rgb(${ch(16)}, ${ch(8)}, ${ch(0)})`;
};
