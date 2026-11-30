import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { accentColor, withAlpha, type AccentName } from './helpers';

export const manifest: ComponentManifest = {
  name: 'animated-icon',
  group: 'visual',
  oneLine: 'A looping icon whose motion carries the meaning: spinning gear, beating heart…',
  useWhen: 'the idea is a process or state: working, loading, charging, time passing, signal, weather, alive',
  notIf: 'any other subject → icon-badge / styled-icon (static) or sketch-icon (drawn on)',
  slots: ['name', 'label?'],
  options: {
    name: [
      'sun-rays',
      'heartbeat',
      'loading-ring',
      'wifi-signal',
      'battery-charge',
      'clock-hands',
      'rain-cloud',
      'gear-spin',
    ],
    color: ['primary', 'secondary'],
  },
  stagings: ['all-at-once', 'build-up', 'focus-and-fade'],
  cost: 2,
  recall: true,
};

export type AnimatedIconName =
  | 'sun-rays'
  | 'heartbeat'
  | 'loading-ring'
  | 'wifi-signal'
  | 'battery-charge'
  | 'clock-hands'
  | 'rain-cloud'
  | 'gear-spin';

export interface AnimatedIconProps extends LifecycleProps {
  name: AnimatedIconName;
  label?: string;
  color?: AccentName;
  /** Icon size in px. */
  size?: number;
  /** Loop speed multiplier (1 = default). */
  speed?: number;
}

/** All art is drawn on a 100×100 grid. */
const V = 100;
const C = V / 2;

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const smooth = (t: number): number => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
const polar = (r: number, deg: number, cx = C, cy = C): [number, number] => {
  const a = (deg * Math.PI) / 180;
  return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
};

/** Closed gear outline centred on 0,0. */
const gearPath = (teeth: number, outer: number, inner: number): string => {
  const step = 360 / teeth;
  const pts: string[] = [];
  for (let k = 0; k < teeth; k++) {
    const a = k * step;
    const corners: [number, number][] = [
      polar(inner, a, 0, 0),
      polar(outer, a + step * 0.14, 0, 0),
      polar(outer, a + step * 0.36, 0, 0),
      polar(inner, a + step * 0.5, 0, 0),
    ];
    corners.forEach(([x, y]) => pts.push(`${x.toFixed(2)} ${y.toFixed(2)}`));
  }
  return `M${pts.join('L')}Z`;
};

const HEART =
  'M50 84C22 62 12 46 12 33C12 21 21 12 32 12C40 12 47 17 50 24C53 17 60 12 68 12C79 12 88 21 88 33C88 46 78 62 50 84Z';
const CLOUD = 'M28 54a16 16 0 0 1 4-31a22 22 0 0 1 42 6a13 13 0 0 1-2 25Z';

interface ArtProps {
  /** Frames since start × speed. */
  t: number;
  accent: string;
  /** Theme stroke in grid units. */
  sw: number;
}

const stroke = (color: string, sw: number): React.SVGProps<SVGGElement> => ({
  fill: 'none',
  stroke: color,
  strokeWidth: sw,
  strokeLinecap: theme.lineCap,
  strokeLinejoin: theme.lineJoin,
});

const SunRays: React.FC<ArtProps> = ({ t, accent, sw }) => (
  <g {...stroke(accent, sw)}>
    <circle cx={C} cy={C} r={16} fill={withAlpha(accent, 0.28)} />
    <g transform={`rotate(${t * 1.1} ${C} ${C})`}>
      {Array.from({ length: 8 }, (_, i) => {
        const reach = 37 + 4 * Math.sin(t / 5 + i * 0.8);
        const [x1, y1] = polar(26, i * 45);
        const [x2, y2] = polar(reach, i * 45);
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />;
      })}
    </g>
  </g>
);

const Heartbeat: React.FC<ArtProps> = ({ t, accent, sw }) => {
  const cycle = 30;
  const ph = (((t % cycle) + cycle) % cycle) / cycle;
  const bump = (centre: number, width: number): number => Math.exp(-(((ph - centre) / width) ** 2));
  const s = 0.9 + 0.14 * bump(0.08, 0.06) + 0.09 * bump(0.3, 0.07);
  const ring = clamp01((ph - 0.08) / 0.7);
  return (
    <g {...stroke(accent, sw)}>
      <circle cx={C} cy={C - 2} r={30 + ring * 18} strokeWidth={sw * 0.6} opacity={(1 - ring) * 0.55} />
      <g transform={`translate(${C} ${C}) scale(${s * 0.82}) translate(${-C} ${-C})`}>
        <path d={HEART} fill={withAlpha(accent, 0.3)} strokeWidth={sw / (s * 0.82)} />
      </g>
    </g>
  );
};

const LoadingRing: React.FC<ArtProps> = ({ t, accent, sw }) => {
  const arc = 42 + 24 * Math.sin(t / 9);
  return (
    <g {...stroke(accent, sw * 1.5)}>
      <circle cx={C} cy={C} r={34} stroke={theme.colors.border} />
      <circle
        cx={C}
        cy={C}
        r={34}
        pathLength={100}
        strokeDasharray={`${arc} ${100 - arc}`}
        transform={`rotate(${t * 9} ${C} ${C})`}
      />
    </g>
  );
};

const WifiSignal: React.FC<ArtProps> = ({ t, accent, sw }) => {
  // Dot, then three arcs light up outward one by one; all dim, repeat.
  const cycle = 54;
  const ph = ((t % cycle) + cycle) % cycle;
  const cy = 76;
  const arc = (r: number): string => {
    const [x1, y1] = polar(r, 225, C, cy);
    const [x2, y2] = polar(r, 315, C, cy);
    return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
  };
  const off = 1 - smooth((ph - 46) / 6);
  return (
    <g {...stroke(theme.colors.muted, sw * 1.6)}>
      <circle cx={C} cy={cy} r={sw * 1.4} fill={accent} stroke="none" />
      {[0, 1, 2].map((i) => {
        const r = 18 + i * 16;
        const on = smooth((ph - 4 - i * 9) / 6) * off;
        return (
          <g key={i}>
            <path d={arc(r)} opacity={0.6} />
            <path d={arc(r)} stroke={accent} opacity={on} />
          </g>
        );
      })}
    </g>
  );
};

const BatteryCharge: React.FC<ArtProps> = ({ t, accent, sw }) => {
  const cycle = 66;
  const ph = (((t % cycle) + cycle) % cycle) / cycle;
  const level = 0.12 + 0.88 * smooth(ph / 0.72);
  const fade = 1 - smooth((ph - 0.9) / 0.1);
  const inner = 62;
  const text = theme.colors.text;
  return (
    <g {...stroke(text, sw)}>
      <rect x={10 + sw} y={32 + sw} width={inner * level} height={36 - sw * 2} rx={4} fill={accent} stroke="none" opacity={fade} />
      <rect x={8} y={30} width={inner + sw * 2 + 4} height={40} rx={9} />
      <path d={`M${inner + sw * 2 + 20} 43v14`} />
      <path d="M48 37L37 52h12l-4 11l12-15H45Z" fill={text} strokeWidth={sw * 0.5} />
    </g>
  );
};

const ClockHands: React.FC<ArtProps> = ({ t, accent, sw }) => (
  <g {...stroke(accent, sw)}>
    <circle cx={C} cy={C} r={38} fill={withAlpha(accent, 0.12)} />
    {[0, 90, 180, 270].map((a) => {
      const [x1, y1] = polar(30, a);
      const [x2, y2] = polar(33, a);
      return <line key={a} x1={x1} y1={y1} x2={x2} y2={y2} stroke={theme.colors.textMuted} />;
    })}
    <line x1={C} y1={C} x2={C} y2={C - 17} stroke={theme.colors.text} transform={`rotate(${t * 0.5 + 60} ${C} ${C})`} />
    <line x1={C} y1={C} x2={C} y2={C - 27} stroke={theme.colors.text} transform={`rotate(${t * 6} ${C} ${C})`} />
    <circle cx={C} cy={C} r={sw * 0.7} fill={accent} />
  </g>
);

const RainCloud: React.FC<ArtProps> = ({ t, accent, sw }) => {
  const cycle = 26;
  return (
    <g {...stroke(theme.colors.text, sw)}>
      {[0, 1, 2].map((i) => {
        const ph = ((((t + i * 9) % cycle) + cycle) % cycle) / cycle;
        const y = 62 + ph * 26;
        const x = 34 + i * 16 - ph * 5;
        return (
          <line
            key={i}
            x1={x}
            y1={y}
            x2={x - 2}
            y2={y + 8}
            stroke={accent}
            opacity={Math.min(1, ph * 5) * (1 - smooth((ph - 0.7) / 0.3))}
          />
        );
      })}
      <path d={CLOUD} fill={theme.colors.surfaceRaised} />
    </g>
  );
};

const GearSpin: React.FC<ArtProps> = ({ t, accent, sw }) => {
  const big = { x: 40, y: 58, teeth: 10 };
  // Centre distance ≈ sum of pitch radii, on the 45° line, so the teeth mesh.
  const small = { x: 70.5, y: 27.5, teeth: 6 };
  const turn = t * 1.6;
  return (
    <g {...stroke(accent, sw)}>
      <g transform={`translate(${big.x} ${big.y}) rotate(${turn})`}>
        <path d={gearPath(big.teeth, 30, 23)} fill={withAlpha(accent, 0.22)} />
        <circle r={9} fill={theme.colors.background} />
      </g>
      <g transform={`translate(${small.x} ${small.y}) rotate(${-turn * (big.teeth / small.teeth)})`} stroke={theme.colors.text}>
        <path d={gearPath(small.teeth, 18, 12.5)} fill={withAlpha(theme.colors.text, 0.12)} />
        <circle r={5} fill={theme.colors.background} />
      </g>
    </g>
  );
};

const ART: Record<AnimatedIconName, React.FC<ArtProps>> = {
  'sun-rays': SunRays,
  heartbeat: Heartbeat,
  'loading-ring': LoadingRing,
  'wifi-signal': WifiSignal,
  'battery-charge': BatteryCharge,
  'clock-hands': ClockHands,
  'rain-cloud': RainCloud,
  'gear-spin': GearSpin,
};

export const AnimatedIcon: React.FC<AnimatedIconProps> = ({
  name,
  label,
  color = 'primary',
  size = 200,
  speed = 1,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const pop = progressAt(frame, fps, startFrame, 'bouncy');
  const labelIn = progressAt(frame, fps, startFrame + 8, 'smooth');
  const Art = ART[name];
  const t = Math.max(0, frame - startFrame) * speed;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: theme.space(3),
        opacity: 1 - exit,
        transform: `translateY(${exit * 12}px) scale(${1 - exit * 0.05})`,
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${V} ${V}`}
        style={{
          display: 'block',
          overflow: 'visible',
          opacity: Math.min(1, pop * 2.5),
          transform: `scale(${Math.max(0, pop)})`,
        }}
      >
        <Art t={t} accent={accentColor(color)} sw={(theme.strokeWidth * V) / size} />
      </svg>
      {label && (
        <div
          style={{
            fontFamily: theme.fonts.heading,
            fontSize: size >= 240 ? theme.fontSizes.body : theme.fontSizes.label,
            fontWeight: theme.fontWeights.semibold,
            color: theme.colors.text,
            textAlign: 'center',
            whiteSpace: 'nowrap',
            opacity: labelIn,
            transform: `translateY(${(1 - labelIn) * 16}px)`,
          }}
        >
          {label}
        </div>
      )}
    </div>
  );
};

export default AnimatedIcon;
