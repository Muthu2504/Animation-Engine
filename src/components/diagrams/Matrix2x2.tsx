import React from 'react';
import { theme } from '../../theme/theme';
import { linearAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { clamp, colorOf, DiagramBox, hairline, mix, popAt, svgFill, titleText, useDiagram, withAlpha, type ActiveProps, type DiagramColor } from './shared';

export const manifest: ComponentManifest = {
  name: 'matrix-2x2',
  group: 'diagram',
  oneLine: 'Four quadrants on two axes with items placed as labelled dots',
  useWhen: 'sorting things by two qualities at once (urgent vs important, cost vs impact)',
  notIf: 'only one quality → bar-chart; exact numeric x/y data → line-graph',
  slots: [
    'xAxis{label, low?, high?}',
    'yAxis{label, low?, high?}',
    'quadrants?[top-left, top-right, bottom-left, bottom-right]',
    'items[{label, x 0–1, y 0–1, color?}]',
    'highlightQuadrant?',
    'active? (item index)',
    'activeAt?[{index, at}]',
  ],
  stagings: ['build-up', 'focus-and-fade'],
  cost: 4,
  recall: true,
};

export interface MatrixAxis {
  label: string;
  low?: string;
  high?: string;
}

export interface MatrixItem {
  label: string;
  /** 0 (left) → 1 (right). */
  x: number;
  /** 0 (bottom) → 1 (top). */
  y: number;
  color?: DiagramColor;
}

export interface Matrix2x2Props extends LifecycleProps, ActiveProps {
  xAxis: MatrixAxis;
  yAxis: MatrixAxis;
  /** Titles in reading order: top-left, top-right, bottom-left, bottom-right. */
  quadrants?: [string, string, string, string];
  items: MatrixItem[];
  /** Tint one quadrant (0–3, reading order). */
  highlightQuadrant?: number;
  width: number;
  height: number;
  stagger?: number;
}

const c = theme.colors;

export const Matrix2x2: React.FC<Matrix2x2Props> = ({ xAxis, yAxis, quadrants, items, highlightQuadrant, width, height, stagger = 8, ...rest }) => {
  const { frame, fps, enter, exit, act, start } = useDiagram(rest);
  const axisBand = theme.space(7);
  const x0 = axisBand;
  const pw = width - axisBand;
  const ph = height - axisBand;
  const mx = x0 + pw / 2;
  const my = ph / 2;
  const cross = linearAt(frame, start + 4, 14);
  const itemsStart = start + 26;
  const dotR = theme.space(1.5);
  const pad = theme.space(2.5);

  const axisText: React.CSSProperties = {
    color: c.textMuted,
    fontSize: theme.fontSizes.caption,
    fontWeight: theme.fontWeights.medium,
    whiteSpace: 'nowrap',
  };
  const axisRow = (axis: MatrixAxis, length: number): React.ReactNode => (
    <div style={{ width: length, height: axisBand, display: 'flex', alignItems: 'center', justifyContent: 'space-between', opacity: enter }}>
      <span style={axisText}>{axis.low ? `← ${axis.low}` : ''}</span>
      <span style={{ ...axisText, color: c.text, fontSize: theme.fontSizes.label, fontWeight: theme.fontWeights.semibold }}>{axis.label}</span>
      <span style={axisText}>{axis.high ? `${axis.high} →` : ''}</span>
    </div>
  );

  return (
    <DiagramBox width={width} height={height} exit={exit}>
      <svg width={width} height={height} style={svgFill}>
        <rect x={x0} y={0} width={pw} height={ph} rx={theme.radius} fill={withAlpha(c.surface, 0.55)} stroke={c.border} strokeWidth={hairline()} opacity={enter} />
        {highlightQuadrant !== undefined && (
          <rect
            x={x0 + (highlightQuadrant % 2) * (pw / 2)}
            y={Math.floor(highlightQuadrant / 2) * (ph / 2)}
            width={pw / 2}
            height={ph / 2}
            rx={theme.radius}
            fill={withAlpha(c.primary, 0.14)}
            opacity={linearAt(frame, start + 18, 10)}
          />
        )}
        <line x1={mx - (pw / 2) * cross} y1={my} x2={mx + (pw / 2) * cross} y2={my} stroke={c.muted} strokeWidth={theme.strokeWidth} opacity={cross > 0 ? 1 : 0} />
        <line x1={mx} y1={my - (ph / 2) * cross} x2={mx} y2={my + (ph / 2) * cross} stroke={c.muted} strokeWidth={theme.strokeWidth} opacity={cross > 0 ? 1 : 0} />
        {items.map((it, i) => {
          const pop = popAt(frame, fps, itemsStart + i * stagger);
          const w = act.weight(i);
          const color = colorOf(it.color, 0);
          const px = x0 + clamp(it.x, 0, 1) * pw;
          const py = (1 - clamp(it.y, 0, 1)) * ph;
          return (
            <g key={i} opacity={pop.opacity * act.dim(i)}>
              <circle cx={px} cy={py} r={(dotR + theme.space(1.5)) * w} fill={withAlpha(color, 0.3)} />
              <circle cx={px} cy={py} r={dotR * pop.scale} fill={color} stroke={c.background} strokeWidth={hairline()} />
            </g>
          );
        })}
      </svg>

      {quadrants?.map((q, k) => {
        const right = k % 2 === 1;
        const bottom = k >= 2;
        const lit = k === highlightQuadrant;
        return (
          <div
            key={k}
            style={{
              position: 'absolute',
              left: x0 + (right ? pw / 2 : 0) + pad,
              top: (bottom ? ph / 2 : 0) + pad,
              width: pw / 2 - pad * 2,
              color: lit ? c.primary : c.textMuted,
              fontSize: theme.fontSizes.caption,
              fontWeight: theme.fontWeights.semibold,
              letterSpacing: theme.letterSpacing.wide,
              textTransform: 'uppercase',
              textAlign: right ? 'right' : 'left',
              opacity: linearAt(frame, start + 14 + k * 3, 10),
            }}
          >
            {q}
          </div>
        );
      })}

      {items.map((it, i) => {
        const pop = popAt(frame, fps, itemsStart + i * stagger + 2);
        const w = act.weight(i);
        const color = colorOf(it.color, 0);
        const px = x0 + clamp(it.x, 0, 1) * pw;
        const py = (1 - clamp(it.y, 0, 1)) * ph;
        const flip = it.x > 0.72;
        const off = dotR + theme.space(1.25);
        return (
          <div
            key={i}
            style={{
              ...titleText,
              position: 'absolute',
              ...(flip ? { right: width - (px - off) } : { left: px + off }),
              top: py,
              padding: `${theme.space(0.5)}px ${theme.space(1.5)}px`,
              backgroundColor: mix(c.surface, c.surfaceRaised, w),
              border: `${hairline()}px solid ${mix(c.border, color, w)}`,
              borderRadius: theme.radius,
              whiteSpace: 'nowrap',
              opacity: pop.opacity * act.dim(i),
              transform: `translateY(-50%) scale(${pop.scale})`,
              transformOrigin: flip ? 'right center' : 'left center',
            }}
          >
            {it.label}
          </div>
        );
      })}

      <div style={{ position: 'absolute', left: x0, top: ph }}>{axisRow(xAxis, pw)}</div>
      <div style={{ position: 'absolute', left: 0, top: ph, transform: 'rotate(-90deg)', transformOrigin: '0 0' }}>{axisRow(yAxis, ph)}</div>
    </DiagramBox>
  );
};

export default Matrix2x2;
