/* theme-lint-ignore-file hard-coded: black/white here are SVG mask values (not drawn colours) */
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { lifecycle, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { accentColor, travelThrough, type AccentColor, type Rect } from './util';

export const manifest: ComponentManifest = {
  name: 'spotlight',
  group: 'focus',
  oneLine: 'Dims everything except the item being talked about',
  useWhen: 'narration talks about one item among many; walk the light from item to item as the narration moves on',
  notIf: 'only one thing is on screen → nothing needed; a tiny detail matters → loupe; just a "look here" → pulse-ring',
  slots: ['targets[{rect{x,y,width,height}, at}]', 'children?'],
  options: { shape: ['rect', 'circle'], dim: ['0–1'], blurOthers: ['true', 'false'], ring: ['true', 'false'] },
  stagings: ['focus-and-fade', 'build-up', 'card-deck'],
  cost: 1,
  recall: false,
};

export interface SpotlightTarget {
  /** Area to keep lit, in the spotlight's own coordinates. */
  rect: Rect;
  /** Frame the light starts travelling to this target (ignored for the first one). */
  at: number;
}

export interface SpotlightProps extends LifecycleProps {
  targets: SpotlightTarget[];
  /** Content to light. Required for `blurOthers`; otherwise the spotlight can overlay anything. */
  children?: React.ReactNode;
  shape?: 'rect' | 'circle';
  /** 0–1 strength of the dimming. */
  dim?: number;
  /** Blur everything outside the light (needs `children`). */
  blurOthers?: boolean;
  /** Draw a thin coloured outline around the lit area. */
  ring?: boolean;
  ringColor?: AccentColor;
  /** Extra space around each target rect. */
  padding?: number;
  /** Softness of the light's edge (blur radius in px). */
  feather?: number;
  /** Frames the light takes to travel between targets. */
  travelFrames?: number;
  width?: number;
  height?: number;
}

interface Hole {
  x: number;
  y: number;
  width: number;
  height: number;
}

const BLUR_PX = 10;

/** Build an SVG mask image (opaque outside, transparent hole) as a CSS url(). */
const maskUrl = (w: number, h: number, hole: Hole, shape: 'rect' | 'circle', feather: number, rx: number): string => {
  const cx = hole.x + hole.width / 2;
  const cy = hole.y + hole.height / 2;
  const holeEl =
    shape === 'circle'
      ? `<circle cx='${cx}' cy='${cy}' r='${Math.max(hole.width, hole.height) / 2}' fill='black' filter='url(#f)'/>`
      : `<rect x='${hole.x}' y='${hole.y}' width='${Math.max(0, hole.width)}' height='${Math.max(0, hole.height)}' rx='${rx}' fill='black' filter='url(#f)'/>`;
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>` +
    `<defs><filter id='f' filterUnits='userSpaceOnUse' x='0' y='0' width='${w}' height='${h}'>` +
    `<feGaussianBlur stdDeviation='${feather}'/></filter>` +
    `<mask id='m'><rect width='${w}' height='${h}' fill='white'/>${holeEl}</mask></defs>` +
    `<rect width='${w}' height='${h}' fill='black' mask='url(#m)'/></svg>`;
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
};

const maskStyle = (url: string): React.CSSProperties => ({
  maskImage: url,
  WebkitMaskImage: url,
  maskSize: '100% 100%',
  WebkitMaskSize: '100% 100%',
  maskRepeat: 'no-repeat',
  WebkitMaskRepeat: 'no-repeat',
});

export const Spotlight: React.FC<SpotlightProps> = ({
  targets,
  children,
  shape = 'rect',
  dim = 1,
  blurOthers = false,
  ring = false,
  ringColor = 'primary',
  padding = theme.space(2),
  feather = 14,
  travelFrames = 20,
  width = theme.video.width,
  height = theme.video.height,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit, presence } = lifecycle(frame, fps, { startFrame, exitFrame });

  if (targets.length === 0) return <>{children}</>;

  const r = travelThrough(
    frame,
    targets.map((t, i) => ({ value: { ...t.rect }, at: i === 0 ? -Infinity : t.at })),
    travelFrames,
  );

  // The light closes in from wide on entrance and opens out on exit.
  const spread = (1 - enter) * 160 + exit * 160 + padding;
  const hole: Hole = { x: r.x - spread, y: r.y - spread, width: r.width + spread * 2, height: r.height + spread * 2 };
  const rx = theme.radius + spread;
  const url = maskUrl(width, height, hole, shape, feather, rx);

  const cx = hole.x + hole.width / 2;
  const cy = hole.y + hole.height / 2;
  const circleR = Math.max(hole.width, hole.height) / 2;

  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width, height }}>
      {children}
      {blurOthers && children && presence > 0.001 && (
        <AbsoluteFill style={{ ...maskStyle(url), filter: `blur(${BLUR_PX * presence}px)`, pointerEvents: 'none' }}>
          <AbsoluteFill style={{ backgroundColor: theme.colors.background }} />
          {children}
        </AbsoluteFill>
      )}
      {presence > 0.001 && (
        <AbsoluteFill
          style={{
            ...maskStyle(url),
            backgroundColor: theme.colors.scrim,
            opacity: presence * Math.min(1, Math.max(0, dim)),
            pointerEvents: 'none',
          }}
        />
      )}
      {ring && presence > 0.001 && (
        <svg width={width} height={height} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
          {shape === 'circle' ? (
            <circle cx={cx} cy={cy} r={circleR} fill="none" stroke={accentColor(ringColor)} strokeWidth={theme.strokeWidth} opacity={presence} />
          ) : (
            <rect
              x={hole.x}
              y={hole.y}
              width={hole.width}
              height={hole.height}
              rx={rx}
              fill="none"
              stroke={accentColor(ringColor)}
              strokeWidth={theme.strokeWidth}
              opacity={presence}
            />
          )}
        </svg>
      )}
    </div>
  );
};

export default Spotlight;
