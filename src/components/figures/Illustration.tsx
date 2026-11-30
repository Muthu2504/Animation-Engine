import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { wave } from './beats';

export const manifest: ComponentManifest = {
  name: 'illustration',
  group: 'visual',
  oneLine: 'Layered flat vector scene whose parts enter in order and gently move',
  useWhen: 'showing an object, place or process as a friendly picture (e.g. a plant doing photosynthesis)',
  notIf: 'body regions → anatomy-figure; places on Earth → geo-map; a person talking → character; a real photo → image',
  slots: ['layers[{id, element, motion, delay?, origin?}]', 'viewBox?', 'scene?'],
  options: { motion: ['float', 'sway', 'spin', 'pulse', 'none'], scene: ['photosynthesis'] },
  stagings: ['all-at-once', 'build-up', 'hero-fullbleed', 'split-reveal'],
  cost: 3,
  recall: true,
};

export type LayerMotion = 'float' | 'sway' | 'spin' | 'pulse' | 'none';

export interface IllustrationLayer {
  id: string;
  /** SVG content in the illustration's viewBox coordinates. */
  element: React.ReactNode;
  /** Subtle idle motion looped during the hold. */
  motion?: LayerMotion;
  /** Extra entrance delay (frames) on top of the in-order stagger. */
  delay?: number;
  /** CSS transform-origin within the layer's own box. Default center (sway: bottom center). */
  origin?: string;
  /** Idle-motion strength multiplier. Default 1. */
  amount?: number;
  /** Phase offset (radians) so similar layers don't move in lockstep. */
  phase?: number;
}

export interface IllustrationProps extends LifecycleProps {
  layers: IllustrationLayer[];
  width: number;
  height: number;
  /** SVG viewBox the layers are drawn in. Default "0 0 1200 800". */
  viewBox?: string;
  /** Frames between consecutive layer entrances. */
  staggerFrames?: number;
}

const IDLE_PERIOD = 90; // frames per idle cycle

const idleTransform = (motion: LayerMotion, frame: number, amount: number, phase: number): string => {
  switch (motion) {
    case 'float':
      return `translateY(${wave(frame, IDLE_PERIOD, phase) * 10 * amount}px)`;
    case 'sway':
      return `rotate(${wave(frame, IDLE_PERIOD * 1.3, phase) * 3 * amount}deg)`;
    case 'spin':
      return `rotate(${(frame / IDLE_PERIOD) * 30 * amount}deg)`;
    case 'pulse':
      return `scale(${1 + wave(frame, IDLE_PERIOD * 0.7, phase) * 0.05 * amount})`;
    case 'none':
      return 'none';
  }
};

/**
 * Generic layered illustration. Layers enter back-to-front (pop + rise), then
 * each loops its own subtle idle motion. Idle motion fades in with the entrance
 * so nothing jumps.
 */
export const Illustration: React.FC<IllustrationProps> = ({
  layers,
  width,
  height,
  viewBox = '0 0 1200 800',
  staggerFrames = 6,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });

  return (
    <svg width={width} height={height} viewBox={viewBox} style={{ overflow: 'visible', opacity: 1 - exit }}>
      {layers.map((layer, i) => {
        const start = startFrame + i * staggerFrames + (layer.delay ?? 0);
        const p = progressAt(frame, fps, start, 'bouncy');
        const motion = layer.motion ?? 'none';
        const origin = layer.origin ?? (motion === 'sway' ? '50% 100%' : '50% 50%');
        const idleFrame = Math.max(0, frame - start);
        const settle = Math.min(1, p);
        return (
          <g
            key={layer.id}
            style={{
              opacity: Math.min(1, p * 2),
              transform: `translateY(${(1 - p) * 40}px) scale(${0.85 + 0.15 * p})`,
              transformBox: 'fill-box',
              transformOrigin: origin,
            }}
          >
            <g
              style={{
                transform: idleTransform(motion, idleFrame, (layer.amount ?? 1) * settle, layer.phase ?? i),
                transformBox: 'fill-box',
                transformOrigin: origin,
              }}
            >
              {layer.element}
            </g>
          </g>
        );
      })}
    </svg>
  );
};

// ─── Built-in sample scene: photosynthesis ─────────────────────────────────

const c = theme.colors;
const sw = (): number => theme.strokeWidth;

const Leaf: React.FC<{ x: number; y: number; angle: number; size?: number }> = ({ x, y, angle, size = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${size})`}>
    <path d="M0 0 C 40 -60, 140 -60, 180 0 C 140 60, 40 60, 0 0 Z" fill={c.positive} />
    <path d="M10 0 L 160 0" stroke={c.background} strokeOpacity={0.35} strokeWidth={sw()} strokeLinecap={theme.lineCap} />
  </g>
);

const Bubble: React.FC<{ x: number; y: number; r: number; text: string; color: string }> = ({ x, y, r, text, color }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill={color} fillOpacity={0.15} stroke={color} strokeWidth={sw()} />
    <text
      x={x}
      y={y + theme.fontSizes.label * 0.35}
      textAnchor="middle"
      fill={c.text}
      style={{ fontFamily: theme.fonts.heading, fontSize: theme.fontSizes.label, fontWeight: theme.fontWeights.bold }}
    >
      {text}
    </text>
  </g>
);

const Drop: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <path
    transform={`translate(${x} ${y}) scale(${s})`}
    d="M0 -26 C 10 -10, 18 0, 18 10 A 18 18 0 0 1 -18 10 C -18 0, -10 -10, 0 -26 Z"
    fill={c.primary}
  />
);

/** Layers for the built-in photosynthesis scene (viewBox 0 0 1200 800). */
export const photosynthesisLayers = (): IllustrationLayer[] => {
  const sunX = 230;
  const sunY = 170;
  const rays = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return (
      <line
        key={i}
        x1={sunX + Math.cos(a) * 96}
        y1={sunY + Math.sin(a) * 96}
        x2={sunX + Math.cos(a) * 128}
        y2={sunY + Math.sin(a) * 128}
        stroke={c.secondary}
        strokeWidth={sw() * 2}
        strokeLinecap={theme.lineCap}
      />
    );
  });
  const light = [0, 1, 2].map((i) => (
    <line
      key={i}
      x1={350 + (i - 1) * -34}
      y1={270 + (i - 1) * 46}
      x2={540 + (i - 1) * -34}
      y2={410 + (i - 1) * 46}
      stroke={c.secondary}
      strokeOpacity={0.6}
      strokeWidth={sw()}
      strokeLinecap={theme.lineCap}
      strokeDasharray="24 20"
    />
  ));
  return [
    {
      id: 'ground',
      motion: 'none',
      element: (
        <g>
          <rect x={60} y={660} width={1080} height={100} rx={theme.radius * 2} fill={c.surface} />
          <ellipse cx={640} cy={665} rx={170} ry={22} fill={c.muted} />
        </g>
      ),
    },
    {
      id: 'sun',
      motion: 'pulse',
      element: (
        <g>
          <circle cx={sunX} cy={sunY} r={120} fill={c.secondary} fillOpacity={0.15} />
          <circle cx={sunX} cy={sunY} r={78} fill={c.secondary} />
        </g>
      ),
    },
    { id: 'sun-rays', motion: 'spin', delay: -4, element: <g>{rays}</g> },
    { id: 'light', motion: 'pulse', element: <g>{light}</g> },
    {
      id: 'stem',
      motion: 'sway',
      amount: 0.6,
      element: (
        <path d="M640 662 C 630 560, 660 460, 640 300" stroke={c.positive} strokeWidth={sw() * 4} strokeLinecap={theme.lineCap} fill="none" />
      ),
    },
    {
      id: 'leaves',
      motion: 'sway',
      origin: '50% 100%',
      element: (
        <g>
          <Leaf x={644} y={560} angle={-25} size={0.95} />
          <Leaf x={636} y={500} angle={-155} size={0.95} />
          <Leaf x={648} y={420} angle={-35} size={0.8} />
          <Leaf x={640} y={380} angle={-145} size={0.8} />
          <Leaf x={640} y={305} angle={-90} size={0.6} />
        </g>
      ),
    },
    {
      id: 'water',
      motion: 'float',
      phase: 1.2,
      element: (
        <g>
          <Drop x={500} y={720} s={0.9} />
          <Drop x={780} y={712} />
          <Drop x={880} y={730} s={0.8} />
          <text
            x={940}
            y={736}
            fill={c.primary}
            style={{ fontFamily: theme.fonts.heading, fontSize: theme.fontSizes.label, fontWeight: theme.fontWeights.bold }}
          >
            H₂O
          </text>
        </g>
      ),
    },
    {
      id: 'co2',
      motion: 'float',
      phase: 0,
      element: (
        <g>
          <Bubble x={960} y={300} r={52} text="CO₂" color={c.textMuted} />
          <Bubble x={1060} y={420} r={42} text="CO₂" color={c.textMuted} />
        </g>
      ),
    },
    {
      id: 'o2',
      motion: 'float',
      phase: 2.4,
      element: (
        <g>
          <Bubble x={420} y={470} r={44} text="O₂" color={c.primary} />
          <Bubble x={330} y={570} r={34} text="O₂" color={c.primary} />
        </g>
      ),
    },
  ];
};

/** Ready-made photosynthesis illustration (plant, sun, water, CO₂ in, O₂ out). */
export const PhotosynthesisScene: React.FC<Omit<IllustrationProps, 'layers' | 'viewBox'>> = (props) => (
  <Illustration {...props} layers={photosynthesisLayers()} viewBox="0 0 1200 800" />
);

export default Illustration;
