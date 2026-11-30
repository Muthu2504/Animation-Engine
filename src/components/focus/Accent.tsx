import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, lifecycle, linearAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { accentColor, clamp01, easeOut, seededRandom, starPath, type AccentColor } from './util';

export const manifest: ComponentManifest = {
  name: 'accent',
  group: 'fx',
  oneLine: 'Tiny burst (pop, sparkle, shockwave, confetti, scribble) on the "aha" moment',
  useWhen: 'punctuating a key reveal, a result, a correct answer or a punchline',
  notIf: 'pointing at something for a while → pulse-ring; stressing a word in a sentence → marker-sweep',
  slots: ['x', 'y'],
  options: {
    type: ['pop', 'sparkle', 'shockwave', 'confetti', 'scribble-underline'],
    color: ['primary', 'secondary', 'positive', 'negative', 'text'],
  },
  stagings: ['big-type', 'build-up', 'hero-fullbleed'],
  cost: 1,
  recall: false,
};

export type AccentType = 'pop' | 'sparkle' | 'shockwave' | 'confetti' | 'scribble-underline';

export interface AccentProps extends LifecycleProps {
  type: AccentType;
  /** Centre of the effect (absolute position in the parent). For scribble-underline: centre of the line. */
  x: number;
  y: number;
  /** Rough radius of the effect (half-width for scribble-underline). */
  size?: number;
  color?: AccentColor;
  /** Seed for the deterministic randomness (sparkle, confetti, scribble). */
  seed?: number;
}

/** Fixed duration of each one-shot burst (frames). */
export const accentDurations: Record<AccentType, number> = {
  pop: 26,
  sparkle: 34,
  shockwave: 28,
  confetti: 60,
  'scribble-underline': 16,
};

const SW = (): number => theme.strokeWidth;

const Pop: React.FC<{ f: number; size: number; color: string }> = ({ f, size, color }) => {
  const disk = clamp01(f / 6);
  const diskOut = linearAt(f, 4, 10);
  const rays = 8;
  // Ray head leads, tail follows later so each ray shoots out and shrinks away.
  const head = easeOut(linearAt(f, 2, 16));
  const tail = easeOut(linearAt(f, 7, 18));
  const ringT = easeOut(linearAt(f, 3, 20));
  return (
    <g>
      <circle r={size * 0.8 * easeOut(disk)} fill={color} opacity={0.35 * (1 - diskOut)} />
      <circle r={size * (0.5 + 0.6 * ringT)} fill="none" stroke={color} strokeWidth={SW()} opacity={(1 - ringT) * 0.9} />
      {Array.from({ length: rays }, (_, i) => {
        const a = (Math.PI * 2 * i) / rays + Math.PI / rays;
        const rOut = size * (0.55 + 0.8 * head);
        const rIn = size * (0.55 + 0.8 * tail);
        if (rOut - rIn < 0.5) return null;
        return (
          <line
            key={i}
            x1={Math.cos(a) * rIn}
            y1={Math.sin(a) * rIn}
            x2={Math.cos(a) * rOut}
            y2={Math.sin(a) * rOut}
            stroke={color}
            strokeWidth={SW()}
            strokeLinecap={theme.lineCap}
          />
        );
      })}
    </g>
  );
};

const Sparkle: React.FC<{ f: number; size: number; color: string; seed: number }> = ({ f, size, color, seed }) => {
  const rand = seededRandom(seed);
  const count = 8;
  return (
    <g>
      {Array.from({ length: count }, (_, i) => {
        const a = (Math.PI * 2 * i) / count + (rand() - 0.5) * 0.8;
        const dist = size * (0.9 + rand() * 0.6);
        const s = size * (0.2 + rand() * 0.22);
        const delay = rand() * 10;
        const life = 20;
        const lt = clamp01((f - delay) / life);
        const scale = Math.sin(Math.PI * lt);
        const drift = 1 + 0.25 * easeOut(lt);
        const isAccent = i % 3 === 0;
        return (
          <path
            key={i}
            d={starPath(s)}
            fill={isAccent ? theme.colors.text : color}
            transform={`translate(${Math.cos(a) * dist * drift} ${Math.sin(a) * dist * drift}) rotate(${lt * 90}) scale(${scale})`}
          />
        );
      })}
      {/* Central twinkle */}
      <path d={starPath(size * 0.3)} fill={color} transform={`scale(${Math.sin(Math.PI * clamp01(f / 16))})`} />
    </g>
  );
};

const Shockwave: React.FC<{ f: number; size: number; color: string }> = ({ f, size, color }) => {
  const ring = (delay: number, reach: number) => {
    const t = clamp01((f - delay) / 22);
    const e = easeOut(t);
    return (
      <circle
        r={size * (0.2 + reach * e)}
        fill="none"
        stroke={color}
        strokeWidth={SW() * (2.5 - 2 * t)}
        opacity={t <= 0 ? 0 : (1 - t) * 0.95}
      />
    );
  };
  const flash = 1 - clamp01(f / 8);
  return (
    <g>
      <circle r={size * 0.35 * (1 + (1 - flash) * 0.4)} fill={color} opacity={0.5 * flash} />
      {ring(0, 1.6)}
      {ring(5, 1.15)}
    </g>
  );
};

const CONFETTI_COLORS = ['primary', 'secondary', 'positive', 'text'] as const;

const Confetti: React.FC<{ f: number; size: number; seed: number }> = ({ f, size, seed }) => {
  const rand = seededRandom(seed);
  const count = 42;
  const gravity = size * 0.012;
  const fade = 1 - linearAt(f, 38, 22);
  return (
    <g opacity={fade}>
      {Array.from({ length: count }, (_, i) => {
        const a = -Math.PI / 2 + (rand() - 0.5) * Math.PI * 1.1;
        const speed = size * (0.09 + rand() * 0.11);
        const w = SW() * (2 + rand() * 2.5);
        const h = w * (0.45 + rand() * 0.4);
        const spin = (rand() - 0.5) * 30;
        const flipRate = 0.2 + rand() * 0.3;
        const col = theme.colors[CONFETTI_COLORS[Math.floor(rand() * CONFETTI_COLORS.length)]];
        // Drag-damped velocity (no harsh linear flight) + gravity.
        const drag = 0.92;
        const travel = (1 - Math.pow(drag, f)) / (1 - drag);
        const x = Math.cos(a) * speed * travel;
        const y = Math.sin(a) * speed * travel + 0.5 * gravity * f * f * 0.6;
        const flip = Math.cos(f * flipRate);
        return (
          <rect
            key={i}
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h}
            rx={1.5}
            fill={col}
            opacity={clamp01(f / 2)}
            transform={`translate(${x} ${y}) rotate(${spin * f}) scale(1 ${flip})`}
          />
        );
      })}
    </g>
  );
};

const ScribbleUnderline: React.FC<{ f: number; size: number; color: string; seed: number }> = ({ f, size, color, seed }) => {
  const rand = seededRandom(seed);
  // Two quick strokes: across, then a looser return underneath.
  const w = size;
  const j = () => (rand() - 0.5) * size * 0.06;
  const d =
    `M${-w},${j()} C${-w * 0.4},${-size * 0.06 + j()} ${w * 0.3},${size * 0.05 + j()} ${w},${-size * 0.03 + j()}` +
    ` C${w * 0.5},${size * 0.1 + j()} ${-w * 0.2},${size * 0.12 + j()} ${-w * 0.75},${size * 0.2 + j()}`;
  const p = easeAt(f, 0, accentDurations['scribble-underline']);
  return (
    <path
      d={d}
      fill="none"
      stroke={color}
      strokeWidth={SW() * 1.5}
      strokeLinecap={theme.lineCap}
      strokeLinejoin={theme.lineJoin}
      pathLength={1}
      strokeDasharray="1 1"
      strokeDashoffset={1 - p}
    />
  );
};

export const Accent: React.FC<AccentProps> = ({
  type,
  x,
  y,
  size = 80,
  color = 'primary',
  seed = 3,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const f = frame - startFrame;
  const persistent = type === 'scribble-underline';
  if (f < 0 || (!persistent && f > accentDurations[type])) return null;
  const c = accentColor(color);
  const box = size * 4;

  return (
    <svg
      width={box * 2}
      height={box * 2}
      viewBox={`${-box} ${-box} ${box * 2} ${box * 2}`}
      style={{ position: 'absolute', left: x - box, top: y - box, overflow: 'visible', pointerEvents: 'none', opacity: 1 - exit }}
    >
      {type === 'pop' && <Pop f={f} size={size} color={c} />}
      {type === 'sparkle' && <Sparkle f={f} size={size} color={c} seed={seed} />}
      {type === 'shockwave' && <Shockwave f={f} size={size} color={c} />}
      {type === 'confetti' && <Confetti f={f} size={size} seed={seed} />}
      {type === 'scribble-underline' && <ScribbleUnderline f={f} size={size} color={c} seed={seed} />}
    </svg>
  );
};

export default Accent;
