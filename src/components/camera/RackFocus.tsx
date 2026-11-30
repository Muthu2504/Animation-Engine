import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { durations, easeAt, linearAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { poseAt, type CameraEasing } from './cameraKit';

export const manifest: ComponentManifest = {
  name: 'rack-focus',
  group: 'camera',
  oneLine: 'Depth-of-field: focus shifts between background, mid and foreground layers',
  useWhen:
    '"now look at this": 2–3 stacked layers where the sharp one is what matters; shift focus from the foreground object to the thing behind it (or back)',
  notIf: 'dim everything except one item → spotlight; move around a big scene → camera-move',
  slots: ['layers[{content, name?}] (back → front, 2–3)', 'focus[{at, layer}]'],
  options: {
    easing: ['smooth', 'snappy', 'linear'],
    maxBlur: ['px, default 12'],
    breathing: ['true', 'false'],
  },
  stagings: ['focus-and-fade', 'hero-fullbleed'],
  cost: 2,
  recall: false,
};

export interface FocusLayer {
  /** Full-frame content of this depth plane (back → front order). */
  content: React.ReactNode;
  name?: 'background' | 'mid' | 'foreground' | string;
}

export interface FocusKey {
  /** Frame (relative to startFrame) the focus pull starts. The first key is the opening focus. */
  at: number;
  /** Index into `layers` (0 = back), or the layer's name. */
  layer: number | string;
  travel?: number;
}

export interface RackFocusProps extends LifecycleProps {
  layers: FocusLayer[];
  focus: FocusKey[];
  /** Blur (px) of a layer two steps from focus. One step gets ~60%. */
  maxBlur?: number;
  easing?: CameraEasing;
  /** Default frames per focus pull (fixed). */
  travel?: number;
  /** Lens breathing: the sharp layer grows very slightly. */
  breathing?: boolean;
  /** Dim out-of-focus layers a little so the sharp one pops. */
  dim?: boolean;
}

export const RackFocus: React.FC<RackFocusProps> = ({
  layers,
  focus,
  maxBlur = 12,
  easing = 'smooth',
  travel = 24,
  breathing = true,
  dim = true,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const indexOf = (l: number | string): number => {
    if (typeof l === 'number') return Math.max(0, Math.min(layers.length - 1, l));
    const i = layers.findIndex((x) => x.name === l);
    return i < 0 ? 0 : i;
  };
  const keys = focus.length > 0 ? focus : [{ at: 0, layer: layers.length - 1 }];
  const { f } = poseAt<{ f: number }>(
    frame,
    fps,
    keys.map((k) => ({ at: startFrame + k.at, travel: k.travel ?? travel, pose: { f: indexOf(k.layer) } })),
    easing,
  );

  const span = Math.max(1, layers.length - 1);
  const fadeIn = linearAt(frame, startFrame, 12);
  const exit = exitFrame === undefined ? 0 : easeAt(frame, exitFrame, durations.exit);

  return (
    <AbsoluteFill style={{ overflow: 'hidden', opacity: fadeIn * (1 - exit) }}>
      {layers.map((layer, i) => {
        const d = Math.abs(i - f);
        // Non-linear: one step ≈ 60% of max blur, two steps = max.
        const norm = Math.min(1, d / Math.min(2, span));
        const blur = maxBlur * Math.pow(norm, 0.75);
        const sharp = 1 - Math.min(1, d);
        const lens = breathing ? 1 + 0.025 * sharp + 0.01 * (i - f) : 1;
        // Blurred edges fade to transparent — grow the plane a touch so the frame edge stays solid.
        const scale = lens * (1 + (blur * 2.5) / (1080 / 2));
        const brightness = dim ? 1 - 0.28 * Math.min(1, d) : 1;
        return (
          <AbsoluteFill
            key={i}
            style={{
              filter: `blur(${blur.toFixed(2)}px) brightness(${brightness.toFixed(3)})`,
              transform: `scale(${scale})`,
            }}
          >
            {layer.content}
          </AbsoluteFill>
        );
      })}
    </AbsoluteFill>
  );
};

export default RackFocus;
