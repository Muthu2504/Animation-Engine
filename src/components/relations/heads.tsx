import React from 'react';
import { theme } from '../../theme/theme';
import { withAlpha } from './geometry';

/**
 * Arrowhead vocabulary shared by every relation component (no manifest — it is
 * a building block). Each head is drawn with its tip at the origin, pointing +x.
 */
export type HeadKind = 'arrow' | 'triangle' | 'barbed' | 'circle' | 'diamond' | 'bar' | 'none';

export const HEAD_KINDS: readonly HeadKind[] = ['arrow', 'triangle', 'barbed', 'circle', 'diamond', 'bar', 'none'];

export const HEAD_LENGTH = (): number => theme.strokeWidth * 5.5;
export const HEAD_WIDTH = (): number => theme.strokeWidth * 5;
export const DOT_RADIUS = (): number => theme.strokeWidth * 2;
const DIAMOND_LENGTH = (): number => HEAD_LENGTH() * 1.3;

/** How far the line must stop short of the tip so it never pokes through the head. */
export const headInset = (kind: HeadKind, size = 1): number => {
  switch (kind) {
    case 'triangle':
      return HEAD_LENGTH() * 0.85 * size;
    case 'barbed':
      return HEAD_LENGTH() * 0.6 * size;
    case 'diamond':
      return DIAMOND_LENGTH() * 0.9 * size;
    default:
      return 0;
  }
};

export interface ArrowHeadProps {
  kind: HeadKind;
  /** Tip position. */
  x: number;
  y: number;
  /** Direction the head points, in degrees. */
  angle: number;
  color: string;
  /** 0→1 pop-in scale. */
  pop?: number;
  /** Size multiplier. */
  size?: number;
}

export const ArrowHead: React.FC<ArrowHeadProps> = ({ kind, x, y, angle, color, pop = 1, size = 1 }) => {
  if (kind === 'none' || pop <= 0.001) return null;
  const L = HEAD_LENGTH();
  const W = HEAD_WIDTH();
  const sw = theme.strokeWidth;
  let shape: React.ReactNode;
  switch (kind) {
    case 'arrow':
      shape = (
        <path
          d={`M${-L * 0.9},${-W * 0.55} L0,0 L${-L * 0.9},${W * 0.55}`}
          fill="none"
          stroke={color}
          strokeWidth={sw / Math.max(1, size * 0.8)}
          strokeLinecap={theme.lineCap}
          strokeLinejoin={theme.lineJoin}
        />
      );
      break;
    case 'triangle':
      shape = (
        <path
          d={`M0,0 L${-L},${-W / 2} L${-L},${W / 2} Z`}
          fill={color}
          stroke={color}
          strokeWidth={sw / 2}
          strokeLinejoin={theme.lineJoin}
        />
      );
      break;
    case 'barbed':
      shape = (
        <path
          d={`M0,0 L${-L},${-W / 2} L${-L * 0.72},0 L${-L},${W / 2} Z`}
          fill={color}
          stroke={color}
          strokeWidth={sw / 2}
          strokeLinejoin={theme.lineJoin}
        />
      );
      break;
    case 'diamond':
      shape = (
        <path
          d={`M0,0 L${-DIAMOND_LENGTH() / 2},${-W * 0.42} L${-DIAMOND_LENGTH()},0 L${-DIAMOND_LENGTH() / 2},${W * 0.42} Z`}
          fill={color}
          stroke={color}
          strokeWidth={sw / 2}
          strokeLinejoin={theme.lineJoin}
        />
      );
      break;
    case 'bar':
      shape = <path d={`M0,${-W * 0.6} L0,${W * 0.6}`} fill="none" stroke={color} strokeWidth={sw} strokeLinecap={theme.lineCap} />;
      break;
    case 'circle':
      shape = (
        <>
          {/^#/.test(color) && <circle r={DOT_RADIUS() * 2.2} fill={withAlpha(color, 0.25)} />}
          <circle r={DOT_RADIUS()} fill={color} />
        </>
      );
      break;
  }
  return <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${pop * size})`}>{shape}</g>;
};

export default ArrowHead;
