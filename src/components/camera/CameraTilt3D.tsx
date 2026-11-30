import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { durations, easeAt, linearAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { H, W, lerp, poseAt, withAlpha, type CameraEasing } from './cameraKit';

export const manifest: ComponentManifest = {
  name: 'camera-tilt-3d',
  group: 'camera',
  oneLine: 'Scene on a 3D plane that tilts into view, orbits slowly, and tilts away',
  useWhen:
    'presenting a screen/dashboard/slide as an object: it swings in from an angle, floats with a slow orbit while you talk, then flattens or leaves',
  notIf: 'panning across a big flat scene → camera-move; focus between layers → rack-focus',
  slots: ['children (1920×1080 scene)', 'pose{rotateX, rotateY, zoom}?', 'keys[{at, rotateX, rotateY, zoom}]?'],
  options: {
    entrance: ['tilt-up', 'tilt-down', 'swing-left', 'swing-right', 'none'],
    orbit: ['0 (off)', 'degrees, e.g. 6'],
    easing: ['smooth', 'snappy', 'linear'],
    framed: ['true', 'false'],
  },
  stagings: ['hero-fullbleed', 'zoom-into'],
  cost: 2,
  recall: false,
};

export type TiltEntrance = 'tilt-up' | 'tilt-down' | 'swing-left' | 'swing-right' | 'none';

export interface TiltPose {
  rotateX: number;
  rotateY: number;
  /** Scale of the plane (1 = fills the frame when flat). */
  zoom?: number;
}

export interface TiltKey extends TiltPose {
  /** Frame (relative to startFrame) this move starts. */
  at: number;
  travel?: number;
}

export interface CameraTilt3DProps extends LifecycleProps {
  /** The scene, laid out for a 1920×1080 frame. */
  children?: React.ReactNode;
  entrance?: TiltEntrance;
  /** Resting pose after the entrance. Default a gentle three-quarter view. */
  pose?: TiltPose;
  /** Later moves (e.g. flatten to face camera at frame 120). */
  keys?: TiltKey[];
  /** Slow orbit amplitude in degrees during the hold (0 = off). */
  orbit?: number;
  /** Frames for one full orbit swing. */
  orbitPeriod?: number;
  easing?: CameraEasing;
  /** Rounded border + shadow + floor reflection around the plane. */
  framed?: boolean;
  /** CSS perspective distance in px (smaller = stronger 3D). */
  perspective?: number;
  /** Entrance duration in frames (fixed). */
  enterFrames?: number;
}

const START_POSE: Record<TiltEntrance, { rotateX: number; rotateY: number; zoom: number; y: number }> = {
  'tilt-up': { rotateX: 62, rotateY: 0, zoom: 0.7, y: 260 },
  'tilt-down': { rotateX: -62, rotateY: 0, zoom: 0.7, y: -260 },
  'swing-left': { rotateX: 6, rotateY: -70, zoom: 0.7, y: 0 },
  'swing-right': { rotateX: 6, rotateY: 70, zoom: 0.7, y: 0 },
  none: { rotateX: 0, rotateY: 0, zoom: 1, y: 0 },
};

interface P extends Record<string, number> {
  rotateX: number;
  rotateY: number;
  zoom: number;
}

export const CameraTilt3D: React.FC<CameraTilt3DProps> = ({
  children,
  entrance = 'tilt-up',
  pose = { rotateX: 14, rotateY: -18, zoom: 0.78 },
  keys = [],
  orbit = 0,
  orbitPeriod = 180,
  easing = 'smooth',
  framed = true,
  perspective = 2200,
  enterFrames = 40,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const rest: P = { rotateX: pose.rotateX, rotateY: pose.rotateY, zoom: pose.zoom ?? 0.78 };
  const held = poseAt<P>(
    frame,
    fps,
    [
      { at: startFrame, travel: 1, pose: rest },
      ...keys.map((k) => ({
        at: startFrame + k.at,
        travel: k.travel ?? 36,
        pose: { rotateX: k.rotateX, rotateY: k.rotateY, zoom: k.zoom ?? rest.zoom },
      })),
    ],
    easing,
  );

  // Entrance: from a steep angle (fixed duration).
  const s = START_POSE[entrance];
  const e = entrance === 'none' ? 1 : easeAt(frame, startFrame, enterFrames);
  const fadeIn = entrance === 'none' ? 1 : linearAt(frame, startFrame, 10);

  // Orbit: fades in after the entrance, sine swing on Y with a little X.
  const orbitIn = orbit > 0 ? easeAt(frame, startFrame + enterFrames, 30) : 0;
  const phase = ((frame - startFrame - enterFrames) / Math.max(1, orbitPeriod)) * Math.PI * 2;
  const orbitY = orbitIn * orbit * Math.sin(phase);
  const orbitX = orbitIn * orbit * 0.35 * Math.sin(phase * 0.5 + 0.8);

  // Exit: tips back and away.
  const x = exitFrame === undefined ? 0 : easeAt(frame, exitFrame, durations.exit + 6);

  const rotateX = lerp(s.rotateX, held.rotateX, e) + orbitX + x * 50;
  const rotateY = lerp(s.rotateY, held.rotateY, e) + orbitY;
  const zoom = lerp(s.zoom, held.zoom, e) * (1 - x * 0.25);
  const ty = lerp(s.y, 0, e) + x * 180;
  const opacity = fadeIn * (1 - x);

  const plane = (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        borderRadius: framed ? theme.radius * 2 : 0,
        overflow: 'hidden',
        backgroundColor: theme.colors.background,
        border: framed ? `${theme.strokeWidth / 2}px solid ${theme.colors.border}` : undefined,
        boxSizing: 'border-box',
      }}
    >
      {children}
      {framed && (
        // Light sheen that slides with the angle — sells the 3D.
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background: `linear-gradient(${115 + rotateY * 1.5}deg, ${withAlpha(theme.colors.text, 0.07)} 0%, ${withAlpha(theme.colors.text, 0)} 45%)`,
          }}
        />
      )}
    </div>
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: theme.colors.background,
        overflow: 'hidden',
        perspective,
        perspectiveOrigin: '50% 45%',
      }}
    >
      {framed && (
        // Soft floor glow under the plane.
        <div
          style={{
            position: 'absolute',
            left: W * 0.15,
            width: W * 0.7,
            top: H * 0.78,
            height: H * 0.3,
            borderRadius: '50%',
            background: `radial-gradient(closest-side, ${withAlpha(theme.colors.primary, 0.18)}, ${withAlpha(theme.colors.primary, 0)})`,
            opacity,
            transform: `scaleX(${0.6 + 0.4 * zoom})`,
          }}
        />
      )}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: W,
          height: H,
          transformStyle: 'preserve-3d',
          transform: `translateY(${ty}px) scale(${zoom}) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
          opacity,
          boxShadow: framed ? theme.shadows.raised : undefined,
          borderRadius: framed ? theme.radius * 2 : 0,
        }}
      >
        {plane}
      </div>
    </AbsoluteFill>
  );
};

export default CameraTilt3D;
