import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { theme } from '../../theme/theme';
import { durations, easeAt, linearAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { H, W, seededRandom, withAlpha } from './cameraKit';

export const manifest: ComponentManifest = {
  name: 'parallax-scene',
  group: 'camera',
  oneLine: 'Endless multi-layer landscape drifting at different speeds (depth by parallax)',
  useWhen:
    'a calm, moving backdrop for a title, a journey or "time passes"; sky, far hills, near hills and foreground drift sideways and loop forever',
  notIf: 'a still decorative backdrop → background; moving over a real diagram → camera-move',
  slots: ['children? (overlay, e.g. a title)', 'layers[{content (tile), depth}]?'],
  options: {
    scene: ['hills', 'night', 'city', 'none'],
    direction: ['left', 'right'],
    speed: ['multiplier, default 1'],
  },
  stagings: ['hero-fullbleed', 'big-type'],
  cost: 1,
  recall: false,
};

export type ParallaxPreset = 'hills' | 'night' | 'city' | 'none';

export interface ParallaxTile {
  /** One seamless tile, `tileWidth` px wide and 1080 tall. It is repeated to loop. */
  content: React.ReactNode;
  /** Speed factor: 0 still, 0.2 far, 1 mid, 3 near. */
  depth: number;
  tileWidth?: number;
}

export interface ParallaxSceneProps extends LifecycleProps {
  scene?: ParallaxPreset;
  /** Extra / custom tiles, drawn over the preset (back → front). */
  layers?: ParallaxTile[];
  direction?: 'left' | 'right';
  /** Global speed multiplier. */
  speed?: number;
  /** Overlay content that does not move (titles, labels). */
  children?: React.ReactNode;
}

const TILE = W * 2;
const C = theme.colors;

/** Seamless ridge: integer sine periods across the tile so it wraps exactly. */
const ridgePath = (
  base: number,
  waves: [periods: number, amp: number, phase: number][],
  width = TILE,
  bottom = H,
): string => {
  const pts: string[] = [];
  const steps = 160;
  for (let i = 0; i <= steps; i++) {
    const x = (i / steps) * width;
    let y = base;
    for (const [n, a, ph] of waves) y += a * Math.sin((2 * Math.PI * n * x) / width + ph);
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return `M0,${bottom} L${pts.join(' L')} L${width},${bottom} Z`;
};

const Svg: React.FC<{ children: React.ReactNode; width?: number }> = ({ children, width = TILE }) => (
  <svg width={width} height={H} viewBox={`0 0 ${width} ${H}`} style={{ position: 'absolute', left: 0, top: 0, display: 'block' }}>
    {children}
  </svg>
);

const Stars: React.FC<{ seed: number; count: number }> = ({ seed, count }) => {
  const rand = seededRandom(seed);
  const stars = Array.from({ length: count }, () => ({ x: rand() * TILE, y: rand() * H * 0.55, r: 1 + rand() * 2.2, o: 0.3 + rand() * 0.6 }));
  return (
    <Svg>
      {stars.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill={C.text} opacity={s.o} />
      ))}
    </Svg>
  );
};

const Clouds: React.FC<{ seed: number }> = ({ seed }) => {
  const rand = seededRandom(seed);
  const clouds = Array.from({ length: 5 }, (_, i) => ({ x: (i + 0.3 + rand() * 0.4) * (TILE / 5), y: 120 + rand() * 220, s: 0.7 + rand() * 0.7 }));
  return (
    <Svg>
      {clouds.map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${c.y}) scale(${c.s})`} fill={C.surfaceRaised} opacity={0.75}>
          <rect x={-120} y={0} width={240} height={50} rx={25} />
          <circle cx={-40} cy={0} r={46} />
          <circle cx={30} cy={-12} r={58} />
        </g>
      ))}
    </Svg>
  );
};

const Trees: React.FC<{ seed: number; base: number }> = ({ seed, base }) => {
  const rand = seededRandom(seed);
  const items = Array.from({ length: 9 }, (_, i) => ({ x: (i + 0.15 + rand() * 0.7) * (TILE / 9), h: 150 + rand() * 120, kind: rand() }));
  return (
    <Svg>
      <path d={ridgePath(base, [[3, 14, 0.3], [7, 6, 1.1]])} fill={C.background} />
      {items.map((t, i) =>
        t.kind < 0.65 ? (
          <g key={i} transform={`translate(${t.x} ${base + 8})`}>
            <rect x={-7} y={-t.h * 0.25} width={14} height={t.h * 0.25 + 10} rx={4} fill={C.border} />
            <path d={`M0,${-t.h} L${t.h * 0.28},${-t.h * 0.25} L${-t.h * 0.28},${-t.h * 0.25} Z`} fill={withAlpha(C.positive, 0.55)} />
          </g>
        ) : (
          <g key={i} transform={`translate(${t.x} ${base + 8})`}>
            <rect x={-6} y={-t.h * 0.34} width={12} height={t.h * 0.34 + 10} rx={4} fill={C.border} />
            <circle cx={0} cy={-t.h * 0.55} r={t.h * 0.22} fill={withAlpha(C.positive, 0.45)} />
          </g>
        ),
      )}
    </Svg>
  );
};

const Skyline: React.FC<{ seed: number; base: number; tall: number; color: string; windows: boolean }> = ({ seed, base, tall, color, windows }) => {
  const rand = seededRandom(seed);
  const blocks: { x: number; w: number; h: number }[] = [];
  let x = 0;
  while (x < TILE) {
    const w = Math.min(TILE - x, 90 + rand() * 140);
    blocks.push({ x, w, h: tall * (0.35 + rand() * 0.65) });
    x += w + 6;
  }
  return (
    <Svg>
      {blocks.map((b, i) => (
        <g key={i}>
          <rect x={b.x} y={base - b.h} width={b.w} height={b.h + H - base} fill={color} />
          {windows &&
            Array.from({ length: Math.floor(b.h / 46) }, (_, r) =>
              Array.from({ length: Math.max(1, Math.floor(b.w / 40)) }, (_, c) => {
                const lit = ((i * 7 + r * 3 + c * 5) % 5) < 2;
                return lit ? (
                  <rect key={`${r}-${c}`} x={b.x + 14 + c * 40} y={base - b.h + 18 + r * 46} width={16} height={20} rx={3} fill={withAlpha(C.secondary, 0.55)} />
                ) : null;
              }),
            )}
        </g>
      ))}
    </Svg>
  );
};

const presetLayers = (scene: ParallaxPreset): ParallaxTile[] => {
  switch (scene) {
    case 'none':
      return [];
    case 'hills':
      return [
        { depth: 0.15, content: <Clouds seed={7} /> },
        { depth: 0.35, content: <Svg><path d={ridgePath(H * 0.56, [[2, 60, 0.4], [5, 26, 1.7], [9, 10, 0.2]])} fill={C.surfaceRaised} /></Svg> },
        { depth: 0.8, content: <Svg><path d={ridgePath(H * 0.7, [[3, 48, 2.1], [6, 20, 0.6]])} fill={C.surface} /></Svg> },
        { depth: 2, content: <Trees seed={11} base={H * 0.86} /> },
      ];
    case 'night':
      return [
        { depth: 0.05, content: <Stars seed={3} count={140} /> },
        { depth: 0.35, content: <Svg><path d={ridgePath(H * 0.6, [[2, 70, 1.4], [4, 30, 0.2], [11, 8, 2]])} fill={C.surfaceRaised} /></Svg> },
        { depth: 0.8, content: <Svg><path d={ridgePath(H * 0.72, [[3, 40, 0.8], [7, 16, 2.4]])} fill={C.surface} /></Svg> },
        { depth: 2, content: <Trees seed={23} base={H * 0.88} /> },
      ];
    case 'city':
      return [
        { depth: 0.05, content: <Stars seed={5} count={70} /> },
        { depth: 0.3, content: <Skyline seed={2} base={H * 0.74} tall={420} color={C.surface} windows={false} /> },
        { depth: 0.8, content: <Skyline seed={9} base={H * 0.84} tall={360} color={C.surfaceRaised} windows /> },
        {
          depth: 2.2,
          content: (
            <Svg>
              <rect x={0} y={H * 0.86} width={TILE} height={H * 0.14} fill={C.background} />
              {Array.from({ length: 16 }, (_, i) => (
                <rect key={i} x={i * (TILE / 16) + 30} y={H * 0.93} width={TILE / 32} height={8} rx={4} fill={withAlpha(C.text, 0.35)} />
              ))}
            </Svg>
          ),
        },
      ];
  }
};

const Sky: React.FC<{ scene: ParallaxPreset }> = ({ scene }) => {
  if (scene === 'none') return null;
  const glow = scene === 'hills' ? C.secondary : C.primary;
  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(180deg, ${C.background} 0%, ${C.surface} 70%, ${C.surfaceRaised} 100%)`,
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: W * 0.68,
          top: H * 0.16,
          width: 220,
          height: 220,
          borderRadius: '50%',
          backgroundColor: scene === 'hills' ? C.secondary : C.text,
          opacity: scene === 'hills' ? 0.9 : 0.85,
          boxShadow: `0 0 120px 40px ${withAlpha(glow, 0.25)}`,
        }}
      />
    </AbsoluteFill>
  );
};

export const ParallaxScene: React.FC<ParallaxSceneProps> = ({
  scene = 'hills',
  layers = [],
  direction = 'left',
  speed = 1,
  children,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const tiles = useMemo(() => [...presetLayers(scene), ...layers], [scene, layers]);
  const sign = direction === 'left' ? -1 : 1;
  // Base drift: 3 px/frame at depth 1 — calm but clearly moving.
  const travelled = (frame - startFrame) * 3 * speed;

  const fadeIn = linearAt(frame, startFrame, 15);
  const exit = exitFrame === undefined ? 0 : easeAt(frame, exitFrame, durations.exit);

  return (
    <AbsoluteFill style={{ backgroundColor: C.background, overflow: 'hidden' }}>
      <AbsoluteFill style={{ opacity: fadeIn * (1 - exit) }}>
        <Sky scene={scene} />
        {tiles.map((t, i) => {
          const tw = t.tileWidth ?? TILE;
          const raw = travelled * t.depth;
          const off = ((raw % tw) + tw) % tw; // 0…tw
          const x = sign < 0 ? -off : off - tw;
          return (
            <div key={i} style={{ position: 'absolute', left: 0, top: 0, width: tw * 2, height: H, transform: `translateX(${x}px)` }}>
              <div style={{ position: 'absolute', left: 0, top: 0, width: tw, height: H }}>{t.content}</div>
              <div style={{ position: 'absolute', left: tw, top: 0, width: tw, height: H }}>{t.content}</div>
            </div>
          );
        })}
      </AbsoluteFill>
      {children && <AbsoluteFill style={{ opacity: 1 - exit }}>{children}</AbsoluteFill>}
    </AbsoluteFill>
  );
};

export default ParallaxScene;
