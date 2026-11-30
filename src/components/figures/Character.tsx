import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, lifecycle, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { lerp, wave } from './beats';

export const manifest: ComponentManifest = {
  name: 'character',
  group: 'visual',
  oneLine: 'Simple geometric presenter who breathes, blinks, points, waves and thinks',
  useWhen: "kids' content, stories, analogies, or a guide who reacts to or points at the content",
  notIf: 'pointing at body parts → anatomy-figure; a real person → image/video',
  slots: ['pose', 'expression', 'beats?[{at, pose?, expression?}]', 'color?'],
  options: {
    pose: ['idle', 'point', 'wave', 'think'],
    expression: ['happy', 'neutral', 'surprised', 'thinking'],
    color: ['primary', 'secondary'],
    pointSide: ['left', 'right'],
  },
  stagings: ['all-at-once', 'split-reveal', 'focus-and-fade'],
  cost: 3,
  recall: true,
};

export type CharacterPose = 'idle' | 'point' | 'wave' | 'think';
export type CharacterExpression = 'happy' | 'neutral' | 'surprised' | 'thinking';

export interface CharacterBeat {
  /** Absolute frame the change starts. */
  at: number;
  pose?: CharacterPose;
  expression?: CharacterExpression;
}

export interface CharacterProps extends LifecycleProps {
  /** Rendered height in px; width is 0.75 × height (plus room for a raised/pointing arm). */
  height: number;
  pose?: CharacterPose;
  expression?: CharacterExpression;
  /** Timed pose/expression changes (smoothly blended). */
  beats?: CharacterBeat[];
  color?: 'primary' | 'secondary';
  /** Which screen side the pointing arm points to. */
  pointSide?: 'left' | 'right';
}

// ─── Rig (viewBox 0 0 400 640) ─────────────────────────────────────────────

const VB_W = 400;
const VB_H = 640;
const HEAD = { x: 200, y: 150, r: 80 };
const SHOULDER_Y = 282;
const SHOULDER_X = { left: 126, right: 274 } as const; // screen sides
const UPPER = 95;
const FORE = 88;
const LIMB_W = 30;

/** Arm angles in degrees. 0 = hanging straight down, + = rotating outward/up. */
interface ArmPose {
  upper: number;
  fore: number; // relative to upper
  waveAmp: number;
}

/** Two-bone IK: arm on `side` reaching for screen point `t`, elbow kept outward. */
const ik = (side: 'left' | 'right', t: [number, number]): ArmPose => {
  const s: [number, number] = [SHOULDER_X[side], SHOULDER_Y];
  const sign = side === 'left' ? -1 : 1;
  const dx = t[0] - s[0];
  const dy = t[1] - s[1];
  const d = Math.min(UPPER + FORE - 1, Math.max(Math.abs(UPPER - FORE) + 1, Math.hypot(dx, dy)));
  const base = Math.atan2(dy, dx);
  const alpha = Math.acos((UPPER * UPPER + d * d - FORE * FORE) / (2 * UPPER * d));
  const cands = [base + alpha, base - alpha].map((a) => [s[0] + Math.cos(a) * UPPER, s[1] + Math.sin(a) * UPPER] as const);
  const elbow = sign * cands[0][0] > sign * cands[1][0] ? cands[0] : cands[1]; // elbow out to the side
  const toAngle = (vx: number, vy: number) => (Math.atan2(sign * vx, vy) * 180) / Math.PI;
  const upper = toAngle(elbow[0] - s[0], elbow[1] - s[1]);
  const foreAbs = toAngle(t[0] - elbow[0], t[1] - elbow[1]);
  return { upper, fore: foreAbs - upper, waveAmp: 0 };
};

const REST: ArmPose = { upper: 14, fore: -6, waveAmp: 0 };

/** Poses for [left arm, right arm] (screen sides), with the active arm on the right. */
const POSES: Record<CharacterPose, { left: ArmPose; right: ArmPose }> = {
  idle: { left: REST, right: REST },
  point: { left: REST, right: { upper: 98, fore: -8, waveAmp: 0 } },
  wave: { left: REST, right: { upper: 135, fore: 30, waveAmp: 1 } },
  think: { left: REST, right: ik('right', [266, 196]) }, // hand to the side of the head
};

interface Face {
  mouthW: number;
  mouthCurve: number;
  mouthOpen: number;
  mouthX: number;
  browLift: number;
  browTilt: number;
  lookX: number;
  lookY: number;
  eyeScale: number;
  cheeks: number;
}

const FACES: Record<CharacterExpression, Face> = {
  happy: { mouthW: 28, mouthCurve: 12, mouthOpen: 6, mouthX: 0, browLift: 2, browTilt: 0, lookX: 0, lookY: 0, eyeScale: 1, cheeks: 1 },
  neutral: { mouthW: 20, mouthCurve: 1, mouthOpen: 0, mouthX: 0, browLift: 0, browTilt: 0, lookX: 0, lookY: 0, eyeScale: 1, cheeks: 0 },
  surprised: { mouthW: 13, mouthCurve: 0, mouthOpen: 15, mouthX: 0, browLift: 12, browTilt: 0, lookX: 0, lookY: 0, eyeScale: 1.25, cheeks: 0 },
  thinking: { mouthW: 14, mouthCurve: -3, mouthOpen: 0, mouthX: 14, browLift: 4, browTilt: 9, lookX: 5, lookY: -6, eyeScale: 1, cheeks: 0 },
};

const lerpObj = <T extends object>(a: T, b: T, t: number): T => {
  const out = { ...a } as Record<string, number>;
  for (const k of Object.keys(a)) {
    out[k] = lerp((a as Record<string, number>)[k], (b as Record<string, number>)[k], t);
  }
  return out as T;
};

const BLEND = 14; // frames for a pose/expression change
const BLINK_EVERY = 96;

const mirrorPose = (p: { left: ArmPose; right: ArmPose }) => ({ left: p.right, right: p.left });

export const Character: React.FC<CharacterProps> = ({
  height,
  pose = 'idle',
  expression = 'happy',
  beats = [],
  color = 'primary',
  pointSide = 'right',
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame }, 'bouncy');

  const poseOf = (p: CharacterPose) => (pointSide === 'left' ? mirrorPose(POSES[p]) : POSES[p]);
  let arms = poseOf(pose);
  let face = FACES[expression];
  [...beats]
    .sort((a, b) => a.at - b.at)
    .forEach((b) => {
      const t = easeAt(frame, b.at, BLEND);
      if (t <= 0) return;
      if (b.pose) {
        const next = poseOf(b.pose);
        arms = { left: lerpObj(arms.left, next.left, t), right: lerpObj(arms.right, next.right, t) };
      }
      if (b.expression) face = lerpObj(face, FACES[b.expression], t);
    });

  // Idle life: breathing bob, head lag, blink.
  const local = frame - startFrame;
  const breath = wave(local, 75);
  const bodyY = breath * 4;
  const headY = wave(local, 75, -0.6) * 6;
  const blinkPhase = (local + 40) % BLINK_EVERY;
  const eyeOpen = blinkPhase < 6 ? Math.abs(blinkPhase - 3) / 3 : 1;

  const shirt = color === 'primary' ? theme.colors.primary : theme.colors.secondary;
  const skin = theme.colors.text;
  const ink = theme.colors.background;

  const armGeom = (side: 'left' | 'right', p: ArmPose) => {
    const sign = side === 'left' ? -1 : 1;
    const sx = SHOULDER_X[side];
    const sy = SHOULDER_Y + bodyY;
    const a1 = (p.upper * Math.PI) / 180;
    const waveOffset = p.waveAmp * wave(local, 22) * 22;
    const a2 = ((p.upper + p.fore + waveOffset) * Math.PI) / 180;
    const ex = sx + sign * Math.sin(a1) * UPPER;
    const ey = sy + Math.cos(a1) * UPPER;
    const hx = ex + sign * Math.sin(a2) * FORE;
    const hy = ey + Math.cos(a2) * FORE;
    return { sx, sy, ex, ey, hx, hy };
  };

  const armPath = (side: 'left' | 'right', p: ArmPose, front = false) => {
    const { sx, sy, ex, ey, hx, hy } = armGeom(side, p);
    return (
      <g key={side}>
        {front && (
          <path
            d={`M${sx} ${sy} L${ex} ${ey} L${hx} ${hy}`}
            fill="none"
            stroke={ink}
            strokeWidth={LIMB_W + theme.strokeWidth * 2}
            strokeLinecap={theme.lineCap}
            strokeLinejoin={theme.lineJoin}
          />
        )}
        <path
          d={`M${sx} ${sy} L${ex} ${ey} L${hx} ${hy}`}
          fill="none"
          stroke={shirt}
          strokeWidth={LIMB_W}
          strokeLinecap={theme.lineCap}
          strokeLinejoin={theme.lineJoin}
        />
        <circle cx={hx} cy={hy} r={19} fill={skin} />
      </g>
    );
  };

  const { mouthW: mw, mouthCurve: mc, mouthOpen: mo } = face;
  const mouth = `M${-mw} 0 Q0 ${2 * (mc - mo)} ${mw} 0 Q0 ${2 * (mc + mo)} ${-mw} 0 Z`;
  const eyeY = -6;
  const eyeDX = 30;

  // Think pose puts the hand in front of the face; draw that arm last.
  const inFront = (side: 'left' | 'right', p: ArmPose): boolean => {
    const { hx, hy } = armGeom(side, p);
    return hy < SHOULDER_Y + 20 && hx > SHOULDER_X.left && hx < SHOULDER_X.right;
  };
  const rightOnTop = inFront('right', arms.right);
  const leftOnTop = inFront('left', arms.left);

  const vbPad = 120; // room for raised/pointing arms
  const width = (height / VB_H) * (VB_W + vbPad * 2);

  return (
    <svg
      width={width}
      height={height}
      viewBox={`${-vbPad} 0 ${VB_W + vbPad * 2} ${VB_H}`}
      style={{
        overflow: 'visible',
        opacity: Math.min(1, enter * 2) * (1 - exit),
        transform: `translateY(${(1 - enter) * 60}px) scale(${0.85 + 0.15 * enter})`,
        transformOrigin: '50% 100%',
      }}
    >
      {/* ground shadow */}
      <ellipse cx={200} cy={622} rx={110 - breath * 4} ry={12} fill={theme.colors.surface} />
      {/* legs */}
      {[165, 235].map((x) => (
        <path key={x} d={`M${x} 470 L${x} 600`} stroke={theme.colors.muted} strokeWidth={LIMB_W + 6} strokeLinecap={theme.lineCap} />
      ))}
      {!leftOnTop && armPath('left', arms.left)}
      {!rightOnTop && armPath('right', arms.right)}
      {/* body */}
      <g transform={`translate(0 ${bodyY})`}>
        <path
          d="M124 300 Q124 252 174 252 L226 252 Q276 252 276 300 L292 470 Q294 500 264 500 L136 500 Q106 500 108 470 Z"
          fill={shirt}
        />
        <path d="M176 252 Q200 280 224 252" fill="none" stroke={ink} strokeOpacity={0.35} strokeWidth={theme.strokeWidth} strokeLinecap={theme.lineCap} />
      </g>
      {/* head */}
      <g transform={`translate(${HEAD.x} ${HEAD.y + headY})`}>
        <rect x={-18} y={HEAD.r - 20} width={36} height={40} rx={theme.radius} fill={skin} />
        <circle r={HEAD.r} fill={skin} />
        {/* hair cap */}
        <path d="M-69 -40 A80 80 0 0 1 69 -40 Q 30 -58 -10 -50 Q -45 -44 -69 -40 Z" fill={theme.colors.muted} />
        {/* cheeks */}
        {[-1, 1].map((s) => (
          <circle key={s} cx={s * 46} cy={22} r={12} fill={theme.colors.secondary} opacity={0.35 * face.cheeks} />
        ))}
        {/* eyes */}
        {[-1, 1].map((s) => (
          <g key={s} transform={`translate(${s * eyeDX + face.lookX} ${eyeY + face.lookY}) scale(${face.eyeScale} ${face.eyeScale * Math.max(0.08, eyeOpen)})`}>
            <circle r={10} fill={ink} />
            <circle cx={3} cy={-3} r={3} fill={skin} />
          </g>
        ))}
        {/* brows */}
        {[-1, 1].map((s) => {
          const lift = face.browLift + (s === 1 ? face.browTilt : 0);
          const y = eyeY - 26 - lift;
          return (
            <path
              key={s}
              d={`M${s * eyeDX - 13} ${y + (s === 1 ? face.browTilt * 0.3 : 0)} L${s * eyeDX + 13} ${y - (s === 1 ? face.browTilt * 0.3 : 0)}`}
              stroke={ink}
              strokeWidth={theme.strokeWidth * 1.5}
              strokeLinecap={theme.lineCap}
            />
          );
        })}
        {/* mouth */}
        <path
          d={mouth}
          transform={`translate(${face.mouthX} 34)`}
          fill={ink}
          stroke={ink}
          strokeWidth={theme.strokeWidth}
          strokeLinejoin={theme.lineJoin}
          strokeLinecap={theme.lineCap}
        />
      </g>
      {leftOnTop && armPath('left', arms.left, true)}
      {rightOnTop && armPath('right', arms.right, true)}
    </svg>
  );
};

export default Character;
