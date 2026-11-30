import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { durations, easeAt, linearAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { H, W, clamp, poseAt, wobble, type CameraEasing } from './cameraKit';

export const manifest: ComponentManifest = {
  name: 'camera-move',
  group: 'camera',
  oneLine: 'Virtual camera that pans and zooms over a scene bigger than the frame',
  useWhen:
    'guiding the eye around one big diagram/map: start wide, push in on a part, pan to the next, pull back out; Ken Burns drift on a still scene',
  notIf: 'changing to a different scene → scene-transition; tilting a flat screen in 3D → camera-tilt-3d; blur-based focus → rack-focus',
  slots: ['children (world, absolute px)', 'keys[{at, x, y, zoom, rotate?, travel?, easing?}]', 'worldWidth?', 'worldHeight?', 'layers[{depth, content}]?'],
  options: {
    easing: ['smooth', 'snappy', 'linear'],
    drift: ['off', 'on'],
    parallax: ['none', 'layers (depth <1 far, >1 near)'],
  },
  stagings: ['zoom-into', 'hero-fullbleed', 'build-up'],
  cost: 2,
  recall: false,
};

export interface CameraKey {
  /** Frame (relative to startFrame) the move to this pose starts. The first key is the opening pose. */
  at: number;
  /** World point at the centre of the frame (px). */
  x: number;
  y: number;
  /** 1 = world px at screen px; 0.5 = see twice as much. */
  zoom: number;
  /** Camera roll in degrees. */
  rotate?: number;
  /** Frames this move takes (fixed — not stretched). Defaults to the component's `travel`. */
  travel?: number;
  /** Easing for this move only (defaults to the component's `easing`). */
  easing?: CameraEasing;
}

export interface ParallaxLayer {
  /** 1 = moves with the world; <1 farther (moves less); >1 nearer (moves more). */
  depth: number;
  /** Absolutely-positioned content in the same coordinates as the world. */
  content: React.ReactNode;
  /** Optional opacity for haze on far layers. */
  opacity?: number;
}

export interface CameraMoveProps extends LifecycleProps {
  /** The world: absolutely positioned content in world px. */
  children?: React.ReactNode;
  keys: CameraKey[];
  /** World size — when given, the camera is kept inside it (no empty edges). */
  worldWidth?: number;
  worldHeight?: number;
  easing?: CameraEasing;
  /** Default frames per move. */
  travel?: number;
  /** Slow hand-held float during holds (deterministic). */
  drift?: boolean;
  /** Extra layers at other depths for parallax; the children sit at depth 1. */
  layers?: ParallaxLayer[];
  /** Canvas colour behind the world. */
  background?: string;
}

interface Pose extends Record<string, number> {
  x: number;
  y: number;
  zoom: number;
  rotate: number;
}

export const CameraMove: React.FC<CameraMoveProps> = ({
  children,
  keys,
  worldWidth,
  worldHeight,
  easing = 'smooth',
  travel = 36,
  drift = false,
  layers = [],
  background = theme.colors.background,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const k = keys.length > 0 ? keys : [{ at: 0, x: W / 2, y: H / 2, zoom: 1 }];
  const raw = poseAt<Pose>(
    frame,
    fps,
    k.map((key) => ({
      at: startFrame + key.at,
      travel: key.travel ?? travel,
      easing: key.easing,
      pose: { x: key.x, y: key.y, zoom: Math.max(0.05, key.zoom), rotate: key.rotate ?? 0 },
    })),
    easing,
  );

  // Hand-held float: tiny, slow, and it fades in so frame 0 is exactly the first key.
  const driftAmt = drift ? linearAt(frame, startFrame, 30) : 0;
  const tSec = frame / fps;
  const pose: Pose = {
    x: raw.x + driftAmt * wobble(tSec * 0.7, 1) * 14 / raw.zoom,
    y: raw.y + driftAmt * wobble(tSec * 0.6, 2) * 10 / raw.zoom,
    zoom: raw.zoom * (1 + driftAmt * 0.012 * (1 + wobble(tSec * 0.35, 3))),
    rotate: raw.rotate + driftAmt * wobble(tSec * 0.5, 4) * 0.25,
  };

  // Keep the view inside the world so panning never shows empty canvas.
  const clampAxis = (v: number, world: number | undefined, view: number): number => {
    if (world === undefined) return v;
    // Account for roll: a rotated view needs a slightly larger margin.
    const rad = (Math.abs(pose.rotate) * Math.PI) / 180;
    const half = (view / 2 / pose.zoom) * (1 + Math.sin(rad) * 0.6);
    if (world <= half * 2) return world / 2;
    return clamp(v, half, world - half);
  };
  const cx = clampAxis(pose.x, worldWidth, W);
  const cy = clampAxis(pose.y, worldHeight, H);

  const ref = { x: k[0].x, y: k[0].y, zoom: Math.max(0.05, k[0].zoom) };
  const transformFor = (depth: number): string => {
    const lx = ref.x + (cx - ref.x) * depth;
    const ly = ref.y + (cy - ref.y) * depth;
    const lz = ref.zoom * Math.pow(pose.zoom / ref.zoom, depth);
    return `translate(${W / 2}px, ${H / 2}px) rotate(${pose.rotate * depth}deg) scale(${lz}) translate(${-lx}px, ${-ly}px)`;
  };

  const all: { depth: number; content: React.ReactNode; opacity?: number; main?: boolean }[] = [
    ...layers,
    { depth: 1, content: children, main: true },
  ].sort((a, b) => a.depth - b.depth);

  const exit = exitFrame === undefined ? 0 : easeAt(frame, exitFrame, durations.exit);

  return (
    <AbsoluteFill style={{ backgroundColor: background, overflow: 'hidden' }}>
      <AbsoluteFill style={{ opacity: 1 - exit }}>
        {all.map((layer, i) => (
          <div
            key={layer.main ? 'world' : `layer-${i}`}
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: worldWidth ?? W,
              height: worldHeight ?? H,
              transformOrigin: '0 0',
              transform: transformFor(layer.depth),
              opacity: layer.opacity,
            }}
          >
            {layer.content}
          </div>
        ))}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export default CameraMove;
