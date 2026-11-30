import React, { useId, useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { liveArray } from '../../theme/live';
import { lifecycle, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { r2, safeId, seededRandom, withAlpha } from './helpers';

export const manifest: ComponentManifest = {
  name: 'background',
  group: 'layout',
  oneLine: 'Animated full-canvas backdrop that loops gently behind the content',
  useWhen: 'a scene needs atmosphere or a mood behind text and visuals; one backdrop per scene or chapter',
  notIf: 'the scene already has a full-bleed image or hero visual → skip it',
  slots: [],
  options: {
    variant: [
      'solid',
      'mesh-gradient',
      'grid',
      'dots',
      'rays',
      'waves',
      'particles',
      'spotlight-vignette',
      'blueprint',
    ],
    intensity: ['subtle', 'medium', 'bold'],
    grain: ['true', 'false'],
  },
  stagings: ['all-at-once', 'hero-fullbleed', 'big-type', 'build-up'],
  cost: 1,
  recall: false,
};

export type BackgroundVariant =
  | 'solid'
  | 'mesh-gradient'
  | 'grid'
  | 'dots'
  | 'rays'
  | 'waves'
  | 'particles'
  | 'spotlight-vignette'
  | 'blueprint';

export type BackgroundIntensity = 'subtle' | 'medium' | 'bold';

export interface BackgroundProps extends LifecycleProps {
  variant?: BackgroundVariant;
  intensity?: BackgroundIntensity;
  /** Film-grain overlay on top of the backdrop. */
  grain?: boolean;
  /** Seed for the deterministic layouts (particles, rays). */
  seed?: number;
  /** Frames for one full loop of the drift. The backdrop repeats seamlessly. */
  loopFrames?: number;
  /** Number of soft blobs in `mesh-gradient` (2–4). */
  blobs?: 2 | 3 | 4;
}

const { width: W, height: H } = theme.video;
const C = theme.colors;
const TAU = Math.PI * 2;

const INTENSITY: Record<BackgroundIntensity, number> = { subtle: 0.55, medium: 1, bold: 1.7 };

interface LayerProps {
  /** Loop position 0→1. */
  t: number;
  /** Intensity multiplier. */
  k: number;
  id: string;
  seed: number;
}

// ─── solid ──────────────────────────────────────────────────────────────────

const SolidLayer: React.FC<LayerProps> = ({ t, k, id }) => {
  const angle = 25 + 18 * Math.sin(t * TAU);
  return (
    <>
      <defs>
        <linearGradient id={`${id}-sg`} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={W} y2={H} gradientTransform={`rotate(${r2(angle)} ${W / 2} ${H / 2})`}>
          <stop offset={0} stopColor={withAlpha(C.surfaceRaised, 0.7 * k)} />
          <stop offset={0.55} stopColor={withAlpha(C.surface, 0.25 * k)} />
          <stop offset={1} stopColor={withAlpha(C.background, 0)} />
        </linearGradient>
      </defs>
      <rect x={-W} y={-H} width={W * 3} height={H * 3} fill={`url(#${id}-sg)`} />
    </>
  );
};

// ─── mesh-gradient ──────────────────────────────────────────────────────────

const BLOBS = liveArray(() => [
  { color: C.primary, x: 0.2, y: 0.24, r: 0.52, ax: 0.07, ay: 0.06, fy: 1, ph: 0 },
  { color: C.secondary, x: 0.82, y: 0.78, r: 0.48, ax: 0.06, ay: 0.07, fy: 2, ph: 1.7 },
  { color: C.primary, x: 0.74, y: 0.12, r: 0.36, ax: 0.05, ay: 0.05, fy: 1, ph: 3.3 },
  { color: C.secondary, x: 0.16, y: 0.9, r: 0.32, ax: 0.05, ay: 0.04, fy: 2, ph: 4.6 },
] as const);

const MeshLayer: React.FC<LayerProps & { count: number }> = ({ t, k, id, count }) => (
  <>
    <defs>
      {BLOBS.slice(0, count).map((b, i) => (
        <radialGradient key={i} id={`${id}-mg${i}`}>
          <stop offset={0} stopColor={withAlpha(b.color, 0.3 * k)} />
          <stop offset={0.45} stopColor={withAlpha(b.color, 0.13 * k)} />
          <stop offset={1} stopColor={withAlpha(b.color, 0)} />
        </radialGradient>
      ))}
    </defs>
    {BLOBS.slice(0, count).map((b, i) => (
      <circle
        key={i}
        cx={r2((b.x + b.ax * Math.sin(t * TAU + b.ph)) * W)}
        cy={r2((b.y + b.ay * Math.cos(t * TAU * b.fy + b.ph)) * H)}
        r={r2(b.r * W * (1 + 0.06 * Math.sin(t * TAU + b.ph * 2)))}
        fill={`url(#${id}-mg${i})`}
      />
    ))}
  </>
);

// ─── shared: soft fade towards the canvas edges ─────────────────────────────

const EdgeFade: React.FC<{ id: string; strength?: number }> = ({ id, strength = 0.9 }) => (
  <>
    <defs>
      <radialGradient id={`${id}-ef`} gradientUnits="userSpaceOnUse" cx={W / 2} cy={H / 2} r={W * 0.62}>
        <stop offset={0.35} stopColor={withAlpha(C.background, 0)} />
        <stop offset={1} stopColor={withAlpha(C.background, strength)} />
      </radialGradient>
    </defs>
    <rect width={W} height={H} fill={`url(#${id}-ef)`} />
  </>
);

// ─── grid ───────────────────────────────────────────────────────────────────

const GRID_CELL = 64;
const GRID_MAJOR = GRID_CELL * 4;

const GridLayer: React.FC<LayerProps> = ({ t, k, id }) => {
  const shift = r2(t * GRID_MAJOR);
  return (
    <>
      <defs>
        <pattern id={`${id}-gs`} width={GRID_CELL} height={GRID_CELL} patternUnits="userSpaceOnUse" patternTransform={`translate(${shift} ${shift})`}>
          <path d={`M ${GRID_CELL} 0 L 0 0 0 ${GRID_CELL}`} fill="none" stroke={withAlpha(C.border, 0.55 * k)} strokeWidth={1.5} />
        </pattern>
        <pattern id={`${id}-gl`} width={GRID_MAJOR} height={GRID_MAJOR} patternUnits="userSpaceOnUse" patternTransform={`translate(${shift} ${shift})`}>
          <path d={`M ${GRID_MAJOR} 0 L 0 0 0 ${GRID_MAJOR}`} fill="none" stroke={withAlpha(C.muted, 0.6 * k)} strokeWidth={2.5} />
        </pattern>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}-gs)`} />
      <rect width={W} height={H} fill={`url(#${id}-gl)`} />
      <EdgeFade id={id} />
    </>
  );
};

// ─── dots ───────────────────────────────────────────────────────────────────

const DOT_CELL = 48;

const DotsLayer: React.FC<LayerProps> = ({ t, k, id }) => {
  const shift = r2(-t * DOT_CELL * 2);
  const fx = r2((0.5 + 0.28 * Math.sin(t * TAU)) * W);
  const fy = r2((0.5 + 0.22 * Math.cos(t * TAU)) * H);
  return (
    <>
      <defs>
        <pattern id={`${id}-dp`} width={DOT_CELL} height={DOT_CELL} patternUnits="userSpaceOnUse" patternTransform={`translate(0 ${shift})`}>
          <circle cx={DOT_CELL / 2} cy={DOT_CELL / 2} r={2.5} fill={withAlpha(C.muted, 0.75 * k)} />
        </pattern>
        <pattern id={`${id}-dh`} width={DOT_CELL} height={DOT_CELL} patternUnits="userSpaceOnUse" patternTransform={`translate(0 ${shift})`}>
          <circle cx={DOT_CELL / 2} cy={DOT_CELL / 2} r={3.5} fill={withAlpha(C.primary, Math.min(1, 0.9 * k))} />
        </pattern>
        <radialGradient id={`${id}-dg`} gradientUnits="userSpaceOnUse" cx={fx} cy={fy} r={W * 0.3}>
          <stop offset={0} stopColor={C.text} stopOpacity={1} />
          <stop offset={1} stopColor={C.text} stopOpacity={0} />
        </radialGradient>
        <mask id={`${id}-dm`} maskUnits="userSpaceOnUse" x={0} y={0} width={W} height={H}>
          <rect width={W} height={H} fill={`url(#${id}-dg)`} />
        </mask>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}-dp)`} />
      <rect width={W} height={H} fill={`url(#${id}-dh)`} mask={`url(#${id}-dm)`} />
      <EdgeFade id={id} strength={0.75} />
    </>
  );
};

// ─── rays ───────────────────────────────────────────────────────────────────

const RAY_SECTORS = 6;
const RAY_ORIGIN = { x: W / 2, y: H * 0.46 };
const RAY_LENGTH = W * 0.72;

const RaysLayer: React.FC<LayerProps> = ({ t, k, id, seed }) => {
  // A few wedges inside one sector, repeated around the circle so that turning
  // by one sector per loop is seamless.
  const wedges = useMemo(() => {
    const rand = seededRandom(seed + 11);
    const sector = 360 / RAY_SECTORS;
    return [0, 1, 2].map((i) => {
      const start = (i / 3) * sector + rand() * 6;
      const widthDeg = 5 + rand() * 9;
      return { start, widthDeg, secondary: i === 1, alpha: 0.6 + rand() * 0.4 };
    });
  }, [seed]);
  const turn = (t * 360) / RAY_SECTORS;
  const wedgePath = (startDeg: number, widthDeg: number): string => {
    const a0 = (startDeg * Math.PI) / 180;
    const a1 = ((startDeg + widthDeg) * Math.PI) / 180;
    return `M 0 0 L ${r2(Math.cos(a0) * RAY_LENGTH)} ${r2(Math.sin(a0) * RAY_LENGTH)} L ${r2(Math.cos(a1) * RAY_LENGTH)} ${r2(Math.sin(a1) * RAY_LENGTH)} Z`;
  };
  return (
    <>
      <defs>
        {[C.primary, C.secondary].map((color, i) => (
          <radialGradient key={i} id={`${id}-rg${i}`} gradientUnits="userSpaceOnUse" cx={0} cy={0} r={RAY_LENGTH}>
            <stop offset={0} stopColor={withAlpha(color, 0.34 * k)} />
            <stop offset={0.5} stopColor={withAlpha(color, 0.1 * k)} />
            <stop offset={1} stopColor={withAlpha(color, 0)} />
          </radialGradient>
        ))}
        <radialGradient id={`${id}-rc`} gradientUnits="userSpaceOnUse" cx={0} cy={0} r={W * 0.3}>
          <stop offset={0} stopColor={withAlpha(C.primary, 0.26 * k)} />
          <stop offset={1} stopColor={withAlpha(C.primary, 0)} />
        </radialGradient>
      </defs>
      <g transform={`translate(${RAY_ORIGIN.x} ${RAY_ORIGIN.y})`}>
        <circle r={W * 0.3} fill={`url(#${id}-rc)`} />
        <g transform={`rotate(${r2(turn)})`}>
          {Array.from({ length: RAY_SECTORS }, (_, s) =>
            wedges.map((w, i) => (
              <path
                key={`${s}-${i}`}
                d={wedgePath(w.start + (s * 360) / RAY_SECTORS, w.widthDeg)}
                fill={`url(#${id}-rg${w.secondary ? 1 : 0})`}
                opacity={w.alpha}
              />
            )),
          )}
        </g>
      </g>
    </>
  );
};

// ─── waves ──────────────────────────────────────────────────────────────────

const WAVES = liveArray(() => [
  { base: 0.56, amp: 46, len: 1.0, loops: 1, color: C.primary, alpha: 0.1, ph: 0 },
  { base: 0.66, amp: 38, len: 0.75, loops: -1, color: C.secondary, alpha: 0.09, ph: 1.3 },
  { base: 0.76, amp: 34, len: 1.25, loops: 2, color: C.primary, alpha: 0.13, ph: 2.6 },
  { base: 0.86, amp: 26, len: 0.6, loops: -2, color: C.secondary, alpha: 0.1, ph: 4.1 },
] as const);

const WavesLayer: React.FC<LayerProps> = ({ t, k }) => (
  <>
    {WAVES.map((w, i) => {
      const pts: string[] = [];
      const step = 32;
      for (let x = 0; x <= W; x += step) {
        const u = x / W;
        const y =
          w.base * H +
          w.amp * Math.sin((u / w.len) * TAU + w.ph + t * TAU * w.loops) +
          w.amp * 0.3 * Math.sin((u / w.len) * TAU * 2 + w.ph * 2 - t * TAU * w.loops);
        pts.push(`${x} ${r2(y)}`);
      }
      const line = `M ${pts.join(' L ')}`;
      return (
        <g key={i}>
          <path d={`${line} L ${W} ${H} L 0 ${H} Z`} fill={withAlpha(w.color, w.alpha * k)} />
          <path d={line} fill="none" stroke={withAlpha(w.color, 0.4 * k)} strokeWidth={theme.strokeWidth / 2} />
        </g>
      );
    })}
  </>
);

// ─── particles ──────────────────────────────────────────────────────────────

const PARTICLE_COUNT = 70;

const ParticlesLayer: React.FC<LayerProps> = ({ t, k, id, seed }) => {
  const particles = useMemo(() => {
    const rand = seededRandom(seed + 29);
    return Array.from({ length: PARTICLE_COUNT }, () => ({
      x: rand(),
      y: rand(),
      r: 1.5 + rand() * rand() * 7,
      loops: rand() < 0.3 ? 2 : 1,
      sway: 10 + rand() * 30,
      ph: rand() * TAU,
      alpha: 0.25 + rand() * 0.55,
      accent: rand(),
    }));
  }, [seed]);
  return (
    <>
      <defs>
        <radialGradient id={`${id}-pg`} gradientUnits="userSpaceOnUse" cx={W / 2} cy={H * 0.6} r={W * 0.55}>
          <stop offset={0} stopColor={withAlpha(C.primary, 0.12 * k)} />
          <stop offset={1} stopColor={withAlpha(C.primary, 0)} />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}-pg)`} />
      {particles.map((p, i) => {
        const yf = (((p.y - t * p.loops) % 1) + 1) % 1;
        const fade = Math.pow(Math.sin(yf * Math.PI), 0.6);
        const twinkle = 0.75 + 0.25 * Math.sin(t * TAU * 3 + p.ph);
        const color = p.accent < 0.2 ? C.primary : p.accent < 0.3 ? C.secondary : C.textMuted;
        return (
          <circle
            key={i}
            cx={r2(p.x * W + p.sway * Math.sin(t * TAU + p.ph))}
            cy={r2(yf * (H + 40) - 20)}
            r={r2(p.r)}
            fill={withAlpha(color, p.alpha * fade * twinkle * k)}
          />
        );
      })}
    </>
  );
};

// ─── spotlight-vignette ─────────────────────────────────────────────────────

const SpotlightLayer: React.FC<LayerProps> = ({ t, k, id }) => {
  const cx = r2((0.5 + 0.1 * Math.sin(t * TAU)) * W);
  const cy = r2((0.42 + 0.06 * Math.cos(t * TAU)) * H);
  return (
    <>
      <defs>
        <radialGradient id={`${id}-sp`} gradientUnits="userSpaceOnUse" cx={cx} cy={cy} r={W * 0.5}>
          <stop offset={0} stopColor={withAlpha(C.primary, 0.26 * k)} />
          <stop offset={0.45} stopColor={withAlpha(C.surfaceRaised, 0.5 * Math.min(1.4, k))} />
          <stop offset={1} stopColor={withAlpha(C.surfaceRaised, 0)} />
        </radialGradient>
        <radialGradient id={`${id}-sv`} gradientUnits="userSpaceOnUse" cx={W / 2} cy={H / 2} r={W * 0.6}>
          <stop offset={0.45} stopColor={withAlpha(shadeColor(), 0)} />
          <stop offset={1} stopColor={withAlpha(shadeColor(), Math.min(0.9, 0.55 + 0.2 * k))} />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}-sp)`} />
      <rect width={W} height={H} fill={`url(#${id}-sv)`} />
    </>
  );
};

/** Vignette shade: the canvas color scaled towards black (derived, not a new token). */
const darken = (hex: string, factor: number): string => {
  const h = hex.replace('#', '');
  const ch = (i: number): string =>
    Math.round(parseInt(h.slice(i, i + 2), 16) * factor)
      .toString(16)
      .padStart(2, '0');
  return `#${ch(0)}${ch(2)}${ch(4)}`;
};
const shadeColor = (): string => darken(C.background, 0.3);

// ─── blueprint ──────────────────────────────────────────────────────────────

const BP_CELL = 32;
const BP_MAJOR = BP_CELL * 5;

const BlueprintLayer: React.FC<LayerProps> = ({ t, k, id }) => {
  const ink = (a: number): string => withAlpha(C.primary, Math.min(1, a * k));
  const dash = r2(t * 96);
  const cx = W * 0.77;
  const cy = H * 0.44;
  const sw = theme.strokeWidth / 2;
  const m = theme.grid.marginX * 0.6;
  const corner = 56;
  return (
    <>
      <defs>
        <pattern id={`${id}-bs`} width={BP_CELL} height={BP_CELL} patternUnits="userSpaceOnUse">
          <path d={`M ${BP_CELL} 0 L 0 0 0 ${BP_CELL}`} fill="none" stroke={ink(0.16)} strokeWidth={1} />
        </pattern>
        <pattern id={`${id}-bl`} width={BP_MAJOR} height={BP_MAJOR} patternUnits="userSpaceOnUse">
          <path d={`M ${BP_MAJOR} 0 L 0 0 0 ${BP_MAJOR}`} fill="none" stroke={ink(0.34)} strokeWidth={2} />
        </pattern>
      </defs>
      <rect width={W} height={H} fill={ink(0.09)} />
      <rect width={W} height={H} fill={`url(#${id}-bs)`} />
      <rect width={W} height={H} fill={`url(#${id}-bl)`} />
      <g fill="none" stroke={ink(0.42)} strokeWidth={sw} strokeLinecap={theme.lineCap}>
        {/* Compass-style construction circles */}
        <circle cx={cx} cy={cy} r={280} strokeDasharray="24 24" strokeDashoffset={dash} />
        <circle cx={cx} cy={cy} r={170} />
        <circle cx={cx} cy={cy} r={60 + 8 * Math.sin(t * TAU)} strokeDasharray="6 10" />
        <path d={`M ${cx - 330} ${cy} H ${cx + 330} M ${cx} ${cy - 330} V ${cy + 330}`} strokeDasharray="40 12 4 12" strokeDashoffset={-dash} />
        <path d={`M ${cx} ${cy} L ${r2(cx + 280 * Math.cos(t * TAU))} ${r2(cy + 280 * Math.sin(t * TAU))}`} />
        {/* Dimension line */}
        <path d={`M ${W * 0.1} ${H * 0.8} H ${W * 0.42} M ${W * 0.1} ${H * 0.8 - 18} V ${H * 0.8 + 18} M ${W * 0.42} ${H * 0.8 - 18} V ${H * 0.8 + 18}`} />
        <path d={`M ${W * 0.1} ${H * 0.72} H ${W * 0.42} V ${H * 0.3} H ${W * 0.1} Z`} strokeDasharray="18 14" strokeDashoffset={dash} />
        {/* Corner registration marks */}
        <path
          d={[
            `M ${m} ${m + corner} V ${m} H ${m + corner}`,
            `M ${W - m - corner} ${m} H ${W - m} V ${m + corner}`,
            `M ${W - m} ${H - m - corner} V ${H - m} H ${W - m - corner}`,
            `M ${m + corner} ${H - m} H ${m} V ${H - m - corner}`,
          ].join(' ')}
        />
      </g>
      <EdgeFade id={id} strength={0.55} />
    </>
  );
};

// ─── grain ──────────────────────────────────────────────────────────────────

/** Frames each grain pattern is held before the seed changes. */
const GRAIN_HOLD = 3;
const GRAIN_SEEDS = 8;

const Grain: React.FC<{ id: string; frame: number; k: number }> = ({ id, frame, k }) => (
  <>
    <defs>
      <filter id={`${id}-gr`} x={0} y={0} width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency={0.85} numOctaves={2} seed={(Math.floor(frame / GRAIN_HOLD) % GRAIN_SEEDS) + 1} result="n" />
        {/* Luminance of the noise becomes the alpha of a light speckle. */}
        <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  1.4 0 0 0 -0.55" />
      </filter>
    </defs>
    <rect width={W} height={H} filter={`url(#${id}-gr)`} opacity={Math.min(0.22, 0.1 + 0.04 * k)} />
  </>
);

// ─── component ──────────────────────────────────────────────────────────────

export const Background: React.FC<BackgroundProps> = ({
  variant = 'mesh-gradient',
  intensity = 'subtle',
  grain = false,
  seed = 7,
  loopFrames = 360,
  blobs = 3,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const id = safeId(useId());
  const { presence } = lifecycle(frame, fps, { startFrame, exitFrame });
  const t = (((frame % loopFrames) + loopFrames) % loopFrames) / loopFrames;
  const k = INTENSITY[intensity];
  const layer: LayerProps = { t, k, id, seed };

  return (
    <AbsoluteFill style={{ backgroundColor: C.background, overflow: 'hidden' }}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid slice"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: presence }}
      >
        {variant === 'solid' && <SolidLayer {...layer} />}
        {variant === 'mesh-gradient' && <MeshLayer {...layer} count={blobs} />}
        {variant === 'grid' && <GridLayer {...layer} />}
        {variant === 'dots' && <DotsLayer {...layer} />}
        {variant === 'rays' && <RaysLayer {...layer} />}
        {variant === 'waves' && <WavesLayer {...layer} />}
        {variant === 'particles' && <ParticlesLayer {...layer} />}
        {variant === 'spotlight-vignette' && <SpotlightLayer {...layer} />}
        {variant === 'blueprint' && <BlueprintLayer {...layer} />}
        {grain && <Grain id={id} frame={frame} k={k} />}
      </svg>
    </AbsoluteFill>
  );
};

export default Background;
