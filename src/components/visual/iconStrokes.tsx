/**
 * Stroke-level access to lucide icons: the real SVG child elements of any icon
 * (path, circle, line, rect, …) plus the primitives that draw them on stroke by
 * stroke. Shared by sketch-icon, styled-icon and friends.
 *
 * WHERE THE PATH DATA COMES FROM
 * lucide-react builds every icon with `createLucideIcon(iconData)`, which
 * returns `forwardRef((props, ref) => createElement(Icon, { icon: iconData }))`.
 * That inner render function uses no hooks, so calling it directly hands back a
 * React element whose props carry the icon's node list — no DOM, no
 * react-dom/server, no async import. Everything is validated at runtime, so an
 * unexpected shape degrades to "no strokes" (callers fall back to <Icon>).
 */
import React, { useId, useLayoutEffect, useMemo, useRef } from 'react';
import * as Lucide from 'lucide-react';
import { icons, type LucideIcon } from 'lucide-react';
import { theme } from '../../theme/theme';
import { Icon } from '../shared/Icon';

/** Lucide's own drawing grid. */
export const ICON_GRID = 24;

const DRAWABLE_TAGS = ['path', 'circle', 'line', 'rect', 'polyline', 'polygon', 'ellipse'] as const;
export type StrokeTag = (typeof DRAWABLE_TAGS)[number];

export interface IconStroke {
  tag: StrokeTag;
  /** React-ready SVG attributes (camelCase, no `key`). */
  attrs: Record<string, string>;
  /** Estimated length in grid units — decides this stroke's share of draw time. */
  length: number;
  /** Outline ends where it began. */
  closed: boolean;
  /** Encloses (or nearly encloses) an area, so a soft tint fill reads well. */
  fillable: boolean;
  /** A solid dot (lucide marks these with fill="currentColor"). */
  dot: boolean;
}

// ─── Resolve a lucide component by name ─────────────────────────────────────

const toPascal = (name: string): string =>
  name
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');

const isIconComponent = (v: unknown): v is LucideIcon =>
  v != null && (typeof v === 'object' || typeof v === 'function') && 'displayName' in (v as object);

const resolveIcon = (name: string): LucideIcon | undefined => {
  const key = toPascal(name);
  const fromMap = (icons as Record<string, LucideIcon | undefined>)[key];
  if (fromMap) return fromMap;
  const fromExports = (Lucide as Record<string, unknown>)[key];
  return isIconComponent(fromExports) ? fromExports : undefined;
};

// ─── Length estimation (no DOM needed) ──────────────────────────────────────

const num = (v: string | undefined): number => {
  const n = v === undefined ? NaN : parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};

const NUMBER_RE = /^[+-]?(?:\d*\.\d+|\d+\.?)(?:[eE][+-]?\d+)?/;

/** Rough length + closedness of an SVG path `d` string. Curves use chord × factor. */
export const estimatePath = (d: string): { length: number; closed: boolean; fillable: boolean } => {
  const n = d.length;
  let i = 0;
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let len = 0;
  let subLen = 0;
  let closed = false;
  let fillable = false;
  let cmd = '';

  const skip = (): void => {
    while (i < n && /[\s,]/.test(d.charAt(i))) i++;
  };
  const readNumber = (): number => {
    skip();
    const m = NUMBER_RE.exec(d.slice(i, i + 32));
    if (!m) {
      i = n; // malformed → stop parsing, keep what we have
      return 0;
    }
    i += m[0].length;
    return parseFloat(m[0]);
  };
  const readFlag = (): boolean => {
    skip();
    const ch = d.charAt(i);
    i++;
    return ch === '1';
  };
  const add = (x: number, y: number, factor = 1): void => {
    const seg = Math.hypot(x - cx, y - cy) * factor;
    len += seg;
    subLen += seg;
    cx = x;
    cy = y;
  };
  const endSubpath = (): void => {
    const gap = Math.hypot(cx - sx, cy - sy);
    if (subLen > 0 && gap < 0.6) closed = true;
    // Mostly wraps around on itself (a cup, a leaf) → still worth tinting.
    if (subLen > 8 && gap < subLen * 0.3) fillable = true;
    subLen = 0;
  };

  let guard = 0;
  while (i < n && guard++ < 4000) {
    skip();
    if (i >= n) break;
    const ch = d.charAt(i);
    if (/[a-zA-Z]/.test(ch)) {
      cmd = ch;
      i++;
      if (cmd === 'z' || cmd === 'Z') {
        add(sx, sy);
        closed = true;
        fillable = true;
        subLen = 0;
        continue;
      }
    } else if (!/[0-9.+-]/.test(ch) || cmd === '') {
      i++;
      continue;
    }
    const rel = cmd === cmd.toLowerCase();
    const ox = rel ? cx : 0;
    const oy = rel ? cy : 0;
    switch (cmd.toLowerCase()) {
      case 'm': {
        endSubpath();
        cx = readNumber() + ox;
        cy = readNumber() + oy;
        sx = cx;
        sy = cy;
        cmd = rel ? 'l' : 'L';
        break;
      }
      case 'l':
      case 't': {
        const x = readNumber() + ox;
        const y = readNumber() + oy;
        add(x, y);
        break;
      }
      case 'h':
        add(readNumber() + ox, cy);
        break;
      case 'v':
        add(cx, readNumber() + oy);
        break;
      case 'c': {
        readNumber();
        readNumber();
        readNumber();
        readNumber();
        const x = readNumber() + ox;
        const y = readNumber() + oy;
        add(x, y, 1.12);
        break;
      }
      case 's':
      case 'q': {
        readNumber();
        readNumber();
        const x = readNumber() + ox;
        const y = readNumber() + oy;
        add(x, y, 1.1);
        break;
      }
      case 'a': {
        const rx = Math.abs(readNumber());
        const ry = Math.abs(readNumber());
        readNumber();
        const large = readFlag();
        readFlag();
        const x = readNumber() + ox;
        const y = readNumber() + oy;
        const chord = Math.hypot(x - cx, y - cy);
        const r = (rx + ry) / 2;
        let arc = chord;
        if (r > 0 && chord > 0) {
          let theta = 2 * Math.asin(Math.min(1, chord / (2 * r)));
          if (large) theta = 2 * Math.PI - theta;
          arc = Math.max(chord, r * theta);
        }
        len += arc;
        subLen += arc;
        cx = x;
        cy = y;
        break;
      }
      default:
        i++;
    }
  }
  endSubpath();
  return { length: len, closed, fillable };
};

const polyLength = (points: string, close: boolean): number => {
  const v = points
    .trim()
    .split(/[\s,]+/)
    .map(parseFloat)
    .filter(Number.isFinite);
  let len = 0;
  for (let k = 2; k + 1 < v.length; k += 2) {
    len += Math.hypot((v[k] ?? 0) - (v[k - 2] ?? 0), (v[k + 1] ?? 0) - (v[k - 1] ?? 0));
  }
  if (close && v.length >= 4) {
    len += Math.hypot((v[0] ?? 0) - (v[v.length - 2] ?? 0), (v[1] ?? 0) - (v[v.length - 1] ?? 0));
  }
  return len;
};

const measure = (tag: StrokeTag, a: Record<string, string>): { length: number; closed: boolean; fillable?: boolean } => {
  switch (tag) {
    case 'circle':
      return { length: 2 * Math.PI * num(a.r), closed: true };
    case 'ellipse':
      return { length: Math.PI * (num(a.rx) + num(a.ry)), closed: true };
    case 'line':
      return { length: Math.hypot(num(a.x2) - num(a.x1), num(a.y2) - num(a.y1)), closed: false };
    case 'rect':
      return { length: 2 * (num(a.width) + num(a.height)), closed: true };
    case 'polyline':
      return { length: polyLength(a.points ?? '', false), closed: false };
    case 'polygon':
      return { length: polyLength(a.points ?? '', true), closed: true };
    case 'path':
      return estimatePath(a.d ?? '');
  }
};

// ─── Extract + normalise the node list ──────────────────────────────────────

const isDrawable = (tag: unknown): tag is StrokeTag =>
  typeof tag === 'string' && (DRAWABLE_TAGS as readonly string[]).includes(tag);

const camel = (key: string): string => key.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase());

const collect = (nodes: unknown, out: IconStroke[]): void => {
  if (!Array.isArray(nodes)) return;
  for (const node of nodes) {
    if (!Array.isArray(node)) continue;
    const [tag, rawAttrs, children] = node as unknown[];
    if (isDrawable(tag) && rawAttrs !== null && typeof rawAttrs === 'object') {
      const attrs: Record<string, string> = {};
      let dot = false;
      for (const [k, v] of Object.entries(rawAttrs as Record<string, unknown>)) {
        if (k === 'key') continue;
        if (k === 'fill') {
          dot = v === 'currentColor';
          continue;
        }
        if (typeof v === 'string' || typeof v === 'number') attrs[camel(k)] = String(v);
      }
      const m = measure(tag, attrs);
      out.push({ tag, attrs, length: m.length, closed: m.closed, fillable: m.fillable ?? m.closed, dot });
    }
    collect(children, out); // nested groups, if lucide ever ships them
  }
};

const readNodeList = (cmp: LucideIcon): unknown => {
  const render = (cmp as unknown as { render?: unknown }).render;
  if (typeof render !== 'function') return undefined;
  try {
    const el: unknown = (render as (props: object, ref: null) => unknown)({}, null);
    if (!React.isValidElement(el)) return undefined;
    const props = el.props as { icon?: { node?: unknown }; iconNode?: unknown };
    return props.icon?.node ?? props.iconNode;
  } catch {
    return undefined;
  }
};

const cache = new Map<string, IconStroke[]>();

/**
 * The real SVG strokes of a lucide icon (24×24 grid), in lucide's draw order.
 * Unknown names give the circle-question-mark icon; an empty array means the
 * data could not be read at all.
 */
export const getIconStrokes = (name: string): IconStroke[] => {
  const hit = cache.get(name);
  if (hit) return hit;
  const cmp = resolveIcon(name) ?? icons.CircleQuestionMark;
  const out: IconStroke[] = [];
  collect(readNodeList(cmp), out);
  cache.set(name, out);
  return out;
};

// ─── Draw timing ────────────────────────────────────────────────────────────

const easeInOutSine = (t: number): number => 0.5 - 0.5 * Math.cos(Math.PI * t);

/**
 * Per-stroke draw progress (0→1 each) for an overall progress `t` (0→1).
 * Strokes go in order, each taking time in proportion to its length (short
 * strokes get a floor so they stay visible), overlapping the next by `overlap`.
 */
export const strokeProgress = (strokes: IconStroke[], t: number, overlap = 0.25): number[] => {
  const weights = strokes.map((s) => (s.dot ? 3 : Math.min(40, s.length) + 4));
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  const last = weights[weights.length - 1] ?? 0;
  const span = total + last * overlap; // timeline incl. the last stroke's stretch
  let acc = 0;
  return weights.map((w) => {
    const start = acc / span;
    const dur = (w * (1 + overlap)) / span;
    acc += w;
    const p = Math.max(0, Math.min(1, (t - start) / dur));
    return easeInOutSine(p);
  });
};

// ─── Primitives ─────────────────────────────────────────────────────────────

export interface StrokeLayerProps {
  strokes: IconStroke[];
  /** Per-stroke progress from `strokeProgress`, or one number for all. */
  progress: number[] | number;
  color: string;
  /** Stroke width in grid units (24-grid). */
  strokeWidth: number;
  opacity?: number;
  transform?: string;
  /** Collects the DOM elements (for the pen tip). */
  elements?: React.RefObject<(SVGGeometryElement | null)[]>;
}

/** The icon's strokes inside a 24-grid <svg>, each drawn to its own progress. */
export const StrokeLayer: React.FC<StrokeLayerProps> = ({ strokes, progress, color, strokeWidth, opacity, transform, elements }) => (
  <g
    fill="none"
    stroke={color}
    strokeWidth={strokeWidth}
    strokeLinecap={theme.lineCap}
    strokeLinejoin={theme.lineJoin}
    opacity={opacity}
    transform={transform}
  >
    {strokes.map((s, i) => {
      const p = typeof progress === 'number' ? progress : (progress[i] ?? 0);
      // Not started: skip it — unless the pen needs its geometry, then keep it hidden.
      if (p <= 0 && !elements) return null;
      const ref = elements
        ? (el: SVGGeometryElement | null): void => {
            elements.current[i] = el;
          }
        : undefined;
      if (p <= 0) return React.createElement(s.tag, { ...s.attrs, key: i, ref, visibility: 'hidden' });
      if (s.dot) {
        return React.createElement(s.tag, { ...s.attrs, key: i, ref, fill: color, opacity: Math.min(1, p * 2) });
      }
      const dash = p >= 1 ? {} : { pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - p };
      return React.createElement(s.tag, { ...s.attrs, key: i, ref, ...dash });
    })}
  </g>
);

/** Soft fill of the icon's enclosed shapes (same grid). */
export const FillLayer: React.FC<{ strokes: IconStroke[]; color: string; opacity: number; transform?: string }> = ({
  strokes,
  color,
  opacity,
  transform,
}) =>
  opacity <= 0 ? null : (
    <g fill={color} stroke="none" opacity={opacity} transform={transform}>
      {strokes.map((s, i) => (s.fillable && !s.dot ? React.createElement(s.tag, { ...s.attrs, key: i }) : null))}
    </g>
  );

/** Deterministic hand-drawn wobble. Put on a <g filter="url(#id)"> in a 24-grid svg. */
export const WobbleFilter: React.FC<{ id: string; seed?: number; amount?: number; frequency?: number }> = ({
  id,
  seed = 3,
  amount = 0.7,
  frequency = 0.22,
}) => (
  <filter id={id} filterUnits="userSpaceOnUse" x={-4} y={-4} width={ICON_GRID + 8} height={ICON_GRID + 8}>
    <feTurbulence type="fractalNoise" baseFrequency={frequency} numOctaves={2} seed={seed} result="noise" />
    <feDisplacementMap in="SourceGraphic" in2="noise" scale={amount} xChannelSelector="R" yChannelSelector="G" />
  </filter>
);

export interface DrawnIconProps {
  /** Lucide icon name, kebab-case. */
  icon: string;
  size: number;
  color: string;
  /** Overall draw progress 0→1 (strokes are sequenced inside it). */
  progress: number;
  overlap?: number;
  /** Hand-drawn look: wobble filter + a faint second pass. */
  sketchy?: boolean;
  /** Change it every few frames for a "boiling" line. */
  wobbleSeed?: number;
  /** 0→1 opacity of the soft tinted fill. */
  fill?: number;
  fillColor?: string;
  /** Pen-tip dot following the stroke being drawn. */
  pen?: boolean;
  penColor?: string;
  /** Line weight in screen px. Defaults to the theme stroke. */
  strokeWidthPx?: number;
}

/** Any lucide icon, drawn on stroke by stroke. Purely driven by `progress`. */
export const DrawnIcon: React.FC<DrawnIconProps> = ({
  icon,
  size,
  color,
  progress,
  overlap,
  sketchy = false,
  wobbleSeed = 3,
  fill = 0,
  fillColor,
  pen = false,
  penColor = theme.colors.text,
  strokeWidthPx = theme.strokeWidth,
}) => {
  const filterId = `wobble-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const strokes = useMemo(() => getIconStrokes(icon), [icon]);
  const elements = useRef<(SVGGeometryElement | null)[]>([]);
  const penRef = useRef<SVGGElement | null>(null);

  // Strictly one stroke at a time (like a real pen) unless asked otherwise.
  const per = strokeProgress(strokes, progress, overlap ?? 0);
  const sw = (strokeWidthPx * ICON_GRID) / size;

  // The pen sits on the first stroke that is not finished yet (at its start
  // while it waits); hidden before the first and after the last stroke.
  const active = progress > 0 && progress < 1 ? per.findIndex((p) => p < 1) : -1;
  const activeP = active >= 0 ? (per[active] ?? 0) : 0;

  // Deterministic per frame: runs synchronously after every commit, before the
  // frame is captured, and depends only on this frame's progress.
  useLayoutEffect(() => {
    const tip = penRef.current;
    if (!tip) return;
    const el = active >= 0 ? elements.current[active] : null;
    const s = active >= 0 ? strokes[active] : undefined;
    if (!el || !s || typeof el.getTotalLength !== 'function') {
      tip.setAttribute('opacity', '0');
      return;
    }
    let x: number;
    let y: number;
    if (s.dot) {
      // A dot is "tapped", not traced: the pen sits on its centre.
      x = num(s.attrs.cx);
      y = num(s.attrs.cy);
    } else {
      const pt = el.getPointAtLength(el.getTotalLength() * activeP);
      x = pt.x;
      y = pt.y;
    }
    tip.setAttribute('transform', `translate(${x} ${y})`);
    tip.setAttribute('opacity', '1');
  });

  if (strokes.length === 0) {
    // Node data unavailable → plain icon that fades with progress.
    return (
      <div style={{ width: size, height: size, opacity: progress, display: 'flex' }}>
        <Icon name={icon} size={size} color={color} />
      </div>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${ICON_GRID} ${ICON_GRID}`}
      style={{ display: 'block', overflow: 'visible' }}
    >
      {sketchy && (
        <defs>
          <WobbleFilter id={filterId} seed={wobbleSeed} />
        </defs>
      )}
      <FillLayer strokes={strokes} color={fillColor ?? color} opacity={fill * 0.24} />
      <g filter={sketchy ? `url(#${filterId})` : undefined}>
        {sketchy && (
          // Second, lighter pass slightly off-register — like going over a line twice.
          <StrokeLayer
            strokes={strokes}
            progress={per}
            color={color}
            strokeWidth={sw * 0.6}
            opacity={0.5}
            transform={`translate(0.38 0.3) rotate(-2.2 ${ICON_GRID / 2} ${ICON_GRID / 2})`}
          />
        )}
        <StrokeLayer strokes={strokes} progress={per} color={color} strokeWidth={sketchy ? sw * 0.9 : sw} elements={elements} />
      </g>
      {pen && (
        <g ref={penRef} opacity={0}>
          <circle r={sw * 2.6} fill={penColor} opacity={0.18} />
          <circle r={sw * 1.1} fill={penColor} />
        </g>
      )}
    </svg>
  );
};
