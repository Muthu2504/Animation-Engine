import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { lifecycle, linearAt, progressAt, staggerStart, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { decimalsOf } from './numbers';
import {
  Baseline,
  chartRootStyle,
  labelStride,
  makeFormatter,
  niceScale,
  roundedRectPath,
  textStyle,
  tickLabelWidth,
  YGrid,
} from './chartKit';

export const manifest: ComponentManifest = {
  name: 'waterfall-chart',
  group: 'data',
  oneLine: 'Floating bars that step a starting value up and down to a total',
  useWhen: 'explaining how a start value becomes an end value through gains and losses (e.g. budget: income minus costs)',
  notIf: 'no running total → bar-chart; parts of a whole → treemap or pie-chart',
  slots: ['start{label, value}', 'steps[{label, value(+/−)}]', 'totalLabel?', 'prefix?', 'suffix?'],
  options: { connectors: ['on', 'off'] },
  stagings: ['all-at-once', 'build-up'],
  cost: '3 (+1 per step over 5)',
  recall: true,
};

export interface WaterfallStep {
  label: string;
  /** Positive = gain (green, up). Negative = loss (red, down). */
  value: number;
}

export interface WaterfallChartProps extends LifecycleProps {
  start: WaterfallStep;
  steps: WaterfallStep[];
  /** Label of the final total bar. Default "Total". Set `showTotal` false to omit the bar. */
  totalLabel?: string;
  showTotal?: boolean;
  width: number;
  height: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  connectors?: boolean;
  staggerFrames?: number;
}

const BAR_FILL_RATIO = 0.6;

export const WaterfallChart: React.FC<WaterfallChartProps> = ({
  start,
  steps,
  totalLabel = 'Total',
  showTotal = true,
  width,
  height,
  prefix = '',
  suffix = '',
  decimals,
  connectors = true,
  staggerFrames = 9,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame });

  const dec = decimals ?? Math.max(decimalsOf(start.value), ...steps.map((s) => decimalsOf(s.value)));
  const fmt = makeFormatter(dec, prefix, suffix);

  // ── Bars: [from, to] in value space ──
  type Bar = { label: string; from: number; to: number; kind: 'anchor' | 'up' | 'down'; value: number };
  const bars: Bar[] = [{ label: start.label, from: 0, to: start.value, kind: 'anchor', value: start.value }];
  let running = start.value;
  for (const s of steps) {
    bars.push({ label: s.label, from: running, to: running + s.value, kind: s.value >= 0 ? 'up' : 'down', value: s.value });
    running += s.value;
  }
  if (showTotal) bars.push({ label: totalLabel, from: 0, to: running, kind: 'anchor', value: running });
  const n = bars.length;

  const levels = bars.flatMap((b) => [b.from, b.to]);
  const scale = niceScale(Math.min(0, ...levels), Math.max(...levels), 4);

  // ── Layout ──
  const valueFont = theme.fontSizes.label;
  const labelFont = theme.fontSizes.label;
  const left = tickLabelWidth(scale.ticks, (v) => fmt(v)) + theme.space(2);
  const top = valueFont * 1.7;
  const bottom = labelFont * 2.2;
  const plotW = Math.max(1, width - left);
  const plotH = Math.max(1, height - top - bottom);
  const yAt = (v: number): number => top + (1 - (v - scale.min) / (scale.max - scale.min || 1)) * plotH;
  const slot = plotW / n;
  const barW = slot * BAR_FILL_RATIO;
  const baselineY = top + plotH;
  const stride = labelStride(bars.map((b) => b.label), slot);

  const colorOf = (b: Bar): string =>
    b.kind === 'anchor' ? theme.colors.primary : b.kind === 'up' ? theme.colors.positive : theme.colors.negative;
  const barAt = (k: number): number => staggerStart(startFrame + 8, k, staggerFrames);

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={chartRootStyle(exit)}>
      <YGrid ticks={scale.ticks} yAt={yAt} left={left} plotW={plotW} progress={enter} fmt={(v) => fmt(v)} baseline={scale.min} />
      {scale.min < 0 && (
        <line x1={left} x2={left + plotW * enter} y1={yAt(0)} y2={yAt(0)} stroke={theme.colors.muted} strokeWidth={theme.strokeWidth / 2} opacity={enter} />
      )}

      {/* Connectors: from each bar's end level to the next bar */}
      {connectors &&
        bars.slice(0, -1).map((b, k) => {
          const x1 = left + k * slot + (slot + barW) / 2;
          const x2 = left + (k + 1) * slot + (slot - barW) / 2;
          const p = linearAt(frame, barAt(k) + 14, 8);
          const y = yAt(b.to);
          return (
            <line
              key={`cn-${k}`}
              x1={x1}
              x2={x1 + (x2 - x1) * p}
              y1={y}
              y2={y}
              stroke={theme.colors.textMuted}
              strokeWidth={theme.strokeWidth / 2}
              strokeDasharray={`${theme.strokeWidth} ${theme.strokeWidth * 2}`}
              opacity={p > 0 ? 0.8 : 0}
            />
          );
        })}

      {bars.map((b, k) => {
        const p = progressAt(frame, fps, barAt(k));
        const cur = b.from + (b.to - b.from) * p;
        const yTop = yAt(Math.max(b.from, cur));
        const yBot = yAt(Math.min(b.from, cur));
        const h = Math.max(0, yBot - yTop);
        const x = left + k * slot + (slot - barW) / 2;
        const r = theme.radius;
        const corners: [number, number, number, number] =
          b.kind === 'anchor' ? [r, r, 0, 0] : [r / 2, r / 2, r / 2, r / 2];
        const color = colorOf(b);
        const isDown = b.kind === 'down';
        const text = b.kind === 'anchor' ? fmt(b.value * p) : fmt(b.value * p, true);
        const ly = isDown ? yBot + valueFont * 1.15 : yTop - valueFont * 0.5;
        return (
          <g key={`b-${k}`}>
            <path d={roundedRectPath(x, yTop, barW, h, corners)} fill={color} />
            <text
              x={x + barW / 2}
              y={ly}
              textAnchor="middle"
              fill={b.kind === 'anchor' ? theme.colors.text : color}
              opacity={Math.min(1, p * 4)}
              style={textStyle(valueFont, theme.fontWeights.bold, theme.fonts.heading)}
            >
              {text}
            </text>
            {k % stride === 0 && (
              <text
                x={x + barW / 2}
                y={baselineY + labelFont * 1.5}
                textAnchor="middle"
                fill={b.kind === 'anchor' ? theme.colors.text : theme.colors.textMuted}
                opacity={Math.min(1, progressAt(frame, fps, barAt(k), 'snappy') * 2)}
                style={textStyle(labelFont, b.kind === 'anchor' ? theme.fontWeights.semibold : theme.fontWeights.medium)}
              >
                {b.label}
              </text>
            )}
          </g>
        );
      })}

      <Baseline x={left} y={baselineY} w={plotW} progress={enter} />
    </svg>
  );
};

export default WaterfallChart;
