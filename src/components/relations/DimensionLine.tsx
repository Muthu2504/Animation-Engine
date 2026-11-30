import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { easeOutCubic, readableAngle, toneColor, withAlpha, type Pt, type Tone } from './geometry';
import { ArrowHead } from './heads';

export const manifest: ComponentManifest = {
  name: 'dimension-line',
  group: 'relation',
  oneLine: 'Measurement line with end ticks and a value in the middle',
  useWhen: 'showing a size, distance, gap or ratio between two points: "5 cm", "2x", "300 km"',
  notIf: 'naming a part → callout-label; grouping several items → group-bracket (brace)',
  slots: ['from{x,y}', 'to{x,y}', 'label'],
  options: {
    ends: ['tick', 'arrow', 'dot'],
    labelPosition: ['on-line', 'above', 'below'],
    lineStyle: ['solid', 'dashed'],
    tone: ['primary', 'secondary', 'positive', 'negative', 'neutral', 'muted'],
  },
  stagings: ['all-at-once', 'build-up', 'focus-and-fade'],
  cost: 1,
  recall: true,
};

export interface DimensionLineProps extends LifecycleProps {
  /** The two points being measured. */
  from: Pt;
  to: Pt;
  /** The value, e.g. "5 cm" or "2x". */
  label: string;
  /**
   * Shift the line sideways from the measured points (px, signed; + = to the
   * left of the from → to direction, i.e. upwards for a left-to-right line).
   * Thin extension lines connect it back.
   */
  offset?: number;
  ends?: 'tick' | 'arrow' | 'dot';
  labelPosition?: 'on-line' | 'above' | 'below';
  lineStyle?: 'solid' | 'dashed';
  tone?: Tone;
  /** Frames the line takes to grow from the centre to both ends (fixed). */
  drawFrames?: number;
  width?: number;
  height?: number;
}

const SW = (): number => theme.strokeWidth;
const TICK = theme.space(3.5);

/**
 * The value pops at the centre, the line grows outwards both ways, and the end
 * marks snap on when it arrives.
 */
export const DimensionLine: React.FC<DimensionLineProps> = ({
  from,
  to,
  label,
  offset = 0,
  ends = 'tick',
  labelPosition = 'on-line',
  lineStyle = 'solid',
  tone = 'neutral',
  drawFrames = 18,
  width,
  height,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps, width: vw, height: vh } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  if (frame < startFrame) return null;

  const color = toneColor(tone);
  const len = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const u = { x: (to.x - from.x) / len, y: (to.y - from.y) / len };
  // Left of travel in screen space = "up" for a left-to-right line.
  const nrm = { x: u.y, y: -u.x };
  const a = { x: from.x + nrm.x * offset, y: from.y + nrm.y * offset };
  const b = { x: to.x + nrm.x * offset, y: to.y + nrm.y * offset };
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const angle = (Math.atan2(u.y, u.x) * 180) / Math.PI;

  const labelP = progressAt(frame, fps, startFrame, 'snappy');
  const grow = easeOutCubic(easeAt(frame, startFrame + 3, drawFrames));
  const endP = progressAt(frame, fps, startFrame + 3 + drawFrames - 5, 'snappy');
  const extP = easeAt(frame, startFrame + 3 + drawFrames - 8, 10);

  const half = (len / 2) * grow;
  const p0 = { x: mid.x - u.x * half, y: mid.y - u.y * half };
  const p1 = { x: mid.x + u.x * half, y: mid.y + u.y * half };
  const tick = (p: Pt): string => {
    const h = (TICK / 2) * endP;
    return `M${p.x - nrm.x * h},${p.y - nrm.y * h} L${p.x + nrm.x * h},${p.y + nrm.y * h}`;
  };
  // Extension lines run from just off the measured point to just past the dimension line.
  const ext = (p: Pt): string => {
    const s = Math.sign(offset);
    const start = theme.space(1) * s;
    const end = (Math.abs(offset) + TICK / 2) * s;
    const e = start + (end - start) * extP;
    return `M${p.x + nrm.x * start},${p.y + nrm.y * start} L${p.x + nrm.x * e},${p.y + nrm.y * e}`;
  };

  const shift = labelPosition === 'on-line' ? 0 : (labelPosition === 'above' ? -1 : 1) * theme.space(3.5);
  // Vertical values read bottom-to-top (drafting convention), never top-to-bottom.
  const ra = readableAngle(angle);
  const textAngle = ra > 89.5 ? ra - 180 : ra;
  const tr = (textAngle * Math.PI) / 180;
  // "Above" is relative to the readable text direction.
  const labelAt = { x: mid.x - Math.sin(tr) * shift, y: mid.y + Math.cos(tr) * shift };
  const W = width ?? vw;
  const H = height ?? vh;

  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, pointerEvents: 'none', opacity: 1 - exit }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', overflow: 'visible' }}>
        {offset !== 0 && extP > 0 && (
          <g stroke={withAlpha(color, 0.6)} strokeWidth={SW() / 2} strokeLinecap={theme.lineCap} strokeDasharray={`${SW()} ${SW() * 1.5}`}>
            <path d={ext(from)} />
            <path d={ext(to)} />
          </g>
        )}
        <path
          d={`M${p0.x},${p0.y} L${p1.x},${p1.y}`}
          stroke={color}
          strokeWidth={SW()}
          strokeLinecap={theme.lineCap}
          strokeDasharray={lineStyle === 'dashed' ? `${SW() * 3} ${SW() * 3}` : undefined}
          fill="none"
        />
        {ends === 'tick' && endP > 0.001 && (
          <g stroke={color} strokeWidth={SW()} strokeLinecap={theme.lineCap}>
            <path d={tick(a)} />
            <path d={tick(b)} />
          </g>
        )}
        {ends === 'arrow' && (
          <>
            <ArrowHead kind="arrow" x={a.x} y={a.y} angle={angle + 180} color={color} pop={endP} />
            <ArrowHead kind="arrow" x={b.x} y={b.y} angle={angle} color={color} pop={endP} />
          </>
        )}
        {ends === 'dot' && endP > 0.001 && (
          <>
            <circle cx={a.x} cy={a.y} r={SW() * 2 * endP} fill={color} />
            <circle cx={b.x} cy={b.y} r={SW() * 2 * endP} fill={color} />
          </>
        )}
      </svg>
      <div
        style={{
          position: 'absolute',
          left: labelAt.x,
          top: labelAt.y,
          transform: `translate(-50%, -50%) rotate(${textAngle}deg) scale(${0.7 + 0.3 * labelP})`,
          opacity: Math.min(1, labelP * 1.6),
          padding: `${theme.space(0.5)}px ${theme.space(1.5)}px`,
          // On the line, the canvas-coloured plate cuts the line so the value reads cleanly.
          background: labelPosition === 'on-line' ? theme.colors.background : 'transparent',
          borderRadius: theme.radius,
          color: theme.colors.text,
          fontFamily: theme.fonts.mono,
          fontSize: theme.fontSizes.label,
          fontWeight: theme.fontWeights.semibold,
          lineHeight: theme.lineHeights.tight,
          whiteSpace: 'nowrap',
        }}
      >
        {label}
      </div>
    </div>
  );
};

export default DimensionLine;
