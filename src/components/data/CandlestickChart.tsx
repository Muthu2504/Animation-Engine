import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { curveMonotoneX, line as d3Line } from 'd3-shape';
import { theme } from '../../theme/theme';
import { lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { countProgress, decimalsOf } from './numbers';
import {
  Baseline,
  chartRootStyle,
  LEGEND_H,
  labelStride,
  makeFormatter,
  niceScale,
  numberWidth,
  SvgLegend,
  textStyle,
  tickLabelWidth,
  YGrid,
} from './chartKit';

export const manifest: ComponentManifest = {
  name: 'candlestick-chart',
  group: 'data',
  oneLine: 'Price candles (open, high, low, close) drawing in left to right',
  useWhen: 'stock, crypto or any price with daily open/high/low/close',
  notIf: 'only a closing price matters → line-graph; not prices → bar-chart',
  slots: ['candles[{label, open, high, low, close}]', 'movingAverage?', 'prefix?', 'suffix?'],
  options: { movingAverage: ['off', '3', '5', '10', '20'], endValue: ['on', 'off'] },
  stagings: ['all-at-once', 'hero-fullbleed'],
  cost: 4,
  recall: true,
};

export interface Candle {
  label: string;
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface CandlestickChartProps extends LifecycleProps {
  candles: Candle[];
  width: number;
  height: number;
  /** Period of a moving-average line over the closes (e.g. 5). Omit for none. */
  movingAverage?: number;
  /** Legend name for the average line. Default "{n}-day average". */
  averageLabel?: string;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  /** Last close beside the final candle. Default true. */
  endValue?: boolean;
}

const BODY_RATIO = 0.6;

export const CandlestickChart: React.FC<CandlestickChartProps> = ({
  candles,
  width,
  height,
  movingAverage,
  averageLabel,
  prefix = '',
  suffix = '',
  decimals,
  endValue = true,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const n = candles.length;
  if (n === 0) return null;

  const dec = decimals ?? Math.max(...candles.flatMap((c) => [c.open, c.high, c.low, c.close].map(decimalsOf)));
  const fmt = makeFormatter(dec, prefix, suffix);
  const scale = niceScale(Math.min(...candles.map((c) => c.low)), Math.max(...candles.map((c) => c.high)), 4);

  const hasMA = movingAverage !== undefined && movingAverage > 1 && movingAverage <= n;
  const maLabel = averageLabel ?? `${movingAverage ?? 0}-day average`;

  // ── Layout ──
  const labelFont = theme.fontSizes.label;
  const endFont = theme.fontSizes.label;
  const last = candles[n - 1];
  const left = tickLabelWidth(scale.ticks, (v) => fmt(v)) + theme.space(2);
  const right = endValue ? numberWidth(fmt(last.close), endFont) + theme.space(4) : theme.space(2);
  const legendH = hasMA ? LEGEND_H + theme.space(2) : 0;
  const top = legendH + theme.space(2);
  const bottom = labelFont * 2.2;
  const plotW = Math.max(1, width - left - right);
  const plotH = Math.max(1, height - top - bottom);
  const baselineY = top + plotH;
  const slot = plotW / n;
  const bodyW = Math.max(theme.strokeWidth, slot * BODY_RATIO);
  const xAt = (i: number): number => left + i * slot + slot / 2;
  const yAt = (v: number): number => top + (1 - (v - scale.min) / (scale.max - scale.min || 1)) * plotH;
  const stride = labelStride(candles.map((c) => c.label), slot);

  // ── Timing: candles left → right over a fixed ~50 frames ──
  const stagger = Math.min(4, 50 / n);
  const candleAt = (i: number): number => startFrame + 8 + i * stagger;
  const maStart = candleAt(0) + 16;
  const maDraw = countProgress(frame, maStart, Math.max(20, n * stagger));
  const clipId = `cs-ma-${startFrame}-${n}`;

  const ma: { i: number; v: number }[] = [];
  if (hasMA && movingAverage) {
    for (let i = movingAverage - 1; i < n; i++) {
      let s = 0;
      for (let j = i - movingAverage + 1; j <= i; j++) s += candles[j].close;
      ma.push({ i, v: s / movingAverage });
    }
  }
  const maPath =
    d3Line<{ i: number; v: number }>()
      .x((d) => xAt(d.i))
      .y((d) => yAt(d.v))
      .curve(curveMonotoneX)(ma) ?? '';

  const endP = progressAt(frame, fps, candleAt(n - 1) + 8, 'snappy');
  const lastUp = last.close >= last.open;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={chartRootStyle(exit)}>
      <defs>
        <clipPath id={clipId}>
          <rect x={0} y={-height} width={maDraw > 0 ? left + maDraw * plotW + theme.strokeWidth : 0} height={height * 3} />
        </clipPath>
      </defs>
      {hasMA && (
        <SvgLegend
          kind="line"
          items={[{ label: maLabel, color: theme.colors.primary }]}
          x={left}
          opacityOf={() => Math.min(1, progressAt(frame, fps, maStart - 4, 'snappy')) * enter}
        />
      )}
      <YGrid ticks={scale.ticks} yAt={yAt} left={left} plotW={plotW} progress={enter} fmt={(v) => fmt(v)} baseline={scale.min} />
      <Baseline x={left} y={baselineY} w={plotW} progress={enter} />

      {candles.map((c, i) => {
        const p = progressAt(frame, fps, candleAt(i));
        const pc = Math.max(0, p);
        const up = c.close >= c.open;
        const color = up ? theme.colors.positive : theme.colors.negative;
        const mid = yAt((c.open + c.close) / 2);
        const yHi = mid + (yAt(c.high) - mid) * pc;
        const yLo = mid + (yAt(c.low) - mid) * pc;
        const bTop = yAt(Math.max(c.open, c.close));
        const bBot = yAt(Math.min(c.open, c.close));
        const bh = Math.max(theme.strokeWidth / 2, bBot - bTop) * pc;
        const x = xAt(i);
        return (
          <g key={`c-${i}`} opacity={Math.min(1, pc * 3)}>
            <line x1={x} x2={x} y1={yHi} y2={yLo} stroke={color} strokeWidth={theme.strokeWidth * 0.75} strokeLinecap={theme.lineCap} />
            <rect x={x - bodyW / 2} y={mid - bh / 2} width={bodyW} height={bh} rx={Math.min(theme.radius / 3, bodyW / 4)} fill={color} />
          </g>
        );
      })}

      {hasMA && (
        <g clipPath={`url(#${clipId})`}>
          <path d={maPath} fill="none" stroke={theme.colors.background} strokeWidth={theme.strokeWidth * 2} strokeLinejoin={theme.lineJoin} strokeLinecap={theme.lineCap} opacity={0.7} />
          <path d={maPath} fill="none" stroke={theme.colors.primary} strokeWidth={theme.strokeWidth} strokeLinejoin={theme.lineJoin} strokeLinecap={theme.lineCap} />
        </g>
      )}

      {candles.map((c, i) => {
        if (i % stride !== 0) return null;
        return (
          <text
            key={`x-${i}`}
            x={xAt(i)}
            y={baselineY + labelFont * 1.8}
            textAnchor="middle"
            fill={theme.colors.textMuted}
            opacity={Math.min(1, progressAt(frame, fps, candleAt(i), 'snappy') * 2)}
            style={textStyle(labelFont)}
          >
            {c.label}
          </text>
        );
      })}

      {endValue && (
        <text
          x={xAt(n - 1) + bodyW / 2 + theme.space(2)}
          y={yAt(last.close) + endFont * 0.35}
          fill={lastUp ? theme.colors.positive : theme.colors.negative}
          opacity={Math.min(1, endP * 1.5)}
          style={textStyle(endFont, theme.fontWeights.bold)}
        >
          {fmt(last.close)}
        </text>
      )}
    </svg>
  );
};

export default CandlestickChart;
