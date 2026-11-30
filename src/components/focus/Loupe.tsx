import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { lifecycle, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { accentColor, lerp, travelThrough, type AccentColor } from './util';

export const manifest: ComponentManifest = {
  name: 'loupe',
  group: 'focus',
  oneLine: 'Magnifying glass that zooms into a small detail',
  useWhen: 'a small part of a diagram or image matters and must be read up close',
  notIf: 'the item is already big enough → spotlight or pulse-ring; the whole scene should zoom → scene-transition zoom-through',
  slots: ['children', 'targets[{x, y, at}]'],
  options: { zoom: ['1.5–4'], ringColor: ['primary', 'secondary', 'text'] },
  stagings: ['zoom-into', 'focus-and-fade'],
  cost: 2,
  recall: false,
};

export interface LoupeTarget {
  /** Point to magnify, in the content's coordinates. */
  x: number;
  y: number;
  /** Frame the loupe starts travelling here (ignored for the first one). */
  at: number;
}

export interface LoupeProps extends LifecycleProps {
  /** The content to magnify. Rendered twice: normal and magnified. Should be absolutely laid out in width × height. */
  children: React.ReactNode;
  width: number;
  height: number;
  targets: LoupeTarget[];
  /** Magnification factor. */
  zoom?: number;
  /** Lens radius in px. */
  radius?: number;
  ringColor?: AccentColor;
  /** Frames the loupe takes to travel between targets. */
  travelFrames?: number;
  /** Dim the unmagnified content slightly while the lens is up. */
  dimOthers?: boolean;
}

export const Loupe: React.FC<LoupeProps> = ({
  children,
  width,
  height,
  targets,
  zoom = 2.5,
  radius = 160,
  ringColor = 'primary',
  travelFrames = 22,
  dimOthers = true,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame }, 'snappy');
  const { enter: zoomIn } = lifecycle(frame, fps, { startFrame: startFrame + 4, exitFrame });

  if (targets.length === 0) return <div style={{ position: 'relative', width, height }}>{children}</div>;

  const p = travelThrough(
    frame,
    targets.map((t, i) => ({ value: { x: t.x, y: t.y }, at: i === 0 ? -Infinity : t.at })),
    travelFrames,
  );

  // Zoom eases in after the lens pops, and relaxes slightly while travelling.
  const travelDip = targets.slice(1).reduce((m, t) => {
    const lt = Math.min(1, Math.max(0, (frame - t.at) / travelFrames));
    return Math.max(m, Math.sin(Math.PI * lt));
  }, 0);
  const z = lerp(1, zoom, Math.max(0, Math.min(1, zoomIn))) * (1 - 0.15 * travelDip);
  const scale = Math.max(0, enter) * (1 - exit);
  const visible = scale > 0.001;

  const ring = accentColor(ringColor);
  const handleLen = radius * 0.75;
  const handleThick = theme.space(3);
  const rimOut = radius + theme.strokeWidth;

  return (
    <div style={{ position: 'relative', width, height }}>
      <div style={{ position: 'absolute', inset: 0, opacity: dimOthers ? 1 - 0.35 * scale : 1 }}>{children}</div>
      {visible && (
        <div
          style={{
            position: 'absolute',
            left: p.x,
            top: p.y,
            width: 0,
            height: 0,
            transform: `scale(${scale})`,
            opacity: Math.min(1, scale * 1.5),
          }}
        >
          {/* Handle */}
          <div
            style={{
              position: 'absolute',
              left: rimOut * Math.SQRT1_2 - handleThick / 2,
              top: rimOut * Math.SQRT1_2 - handleThick / 2,
              width: handleLen,
              height: handleThick,
              borderRadius: handleThick / 2,
              backgroundColor: theme.colors.surfaceRaised,
              border: `${theme.strokeWidth}px solid ${ring}`,
              transform: 'rotate(45deg)',
              transformOrigin: `${handleThick / 2}px ${handleThick / 2}px`,
              boxShadow: theme.shadows.card,
            }}
          />
          {/* Lens */}
          <div
            style={{
              position: 'absolute',
              left: -radius,
              top: -radius,
              width: radius * 2,
              height: radius * 2,
              borderRadius: '50%',
              overflow: 'hidden',
              backgroundColor: theme.colors.background,
              boxShadow: theme.shadows.raised,
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: radius - p.x * z,
                top: radius - p.y * z,
                width,
                height,
                transform: `scale(${z})`,
                transformOrigin: '0 0',
              }}
            >
              {children}
            </div>
          </div>
          {/* Rim + glass glint */}
          <svg
            width={radius * 2 + theme.strokeWidth * 2}
            height={radius * 2 + theme.strokeWidth * 2}
            style={{ position: 'absolute', left: -radius - theme.strokeWidth, top: -radius - theme.strokeWidth, overflow: 'visible' }}
          >
            <g transform={`translate(${radius + theme.strokeWidth} ${radius + theme.strokeWidth})`}>
              <circle r={radius} fill="none" stroke={ring} strokeWidth={theme.strokeWidth * 1.5} />
              <path
                d={`M ${Math.cos(Math.PI * 1.1) * radius * 0.82} ${Math.sin(Math.PI * 1.1) * radius * 0.82} A ${radius * 0.82} ${radius * 0.82} 0 0 1 ${Math.cos(Math.PI * 1.4) * radius * 0.82} ${Math.sin(Math.PI * 1.4) * radius * 0.82}`}
                fill="none"
                stroke={theme.colors.text}
                strokeWidth={theme.strokeWidth}
                strokeLinecap={theme.lineCap}
                opacity={0.2}
              />
            </g>
          </svg>
        </div>
      )}
    </div>
  );
};

export default Loupe;
