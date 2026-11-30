import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { decimalsOf, withAlpha } from './numbers';
import {
  AxisTitle,
  Baseline,
  chartRootStyle,
  makeFormatter,
  niceScale,
  niceStep,
  numberWidth,
  textStyle,
  textWidth,
  tickLabelWidth,
  YGrid,
} from './chartKit';

export const manifest: ComponentManifest = {
  name: 'histogram',
  group: 'data',
  oneLine: 'Touching bars that show how values are spread across ranges',
  useWhen: 'showing the spread or shape of many measurements (e.g. test scores, heights), optionally with the mean',
  notIf: 'separate named categories → bar-chart; two measures per item → scatter-plot',
  slots: ['values[] or bins[{from, to, count}]', 'binWidth?', 'xLabel?', 'yLabel?', 'mean?', 'prefix?', 'suffix?'],
  options: { mean: ['on', 'off'], counts: ['on', 'off'] },
  stagings: ['all-at-once', 'build-up', 'focus-and-fade'],
  cost: 3,
  recall: true,
};

export interface HistogramBin {
  from: number;
  to: number;
  count: number;
}

export interface HistogramProps extends LifecycleProps {
  /** Raw measurements — binned automatically. */
  values?: number[];
  /** Pre-binned data (used instead of `values`). */
  bins?: HistogramBin[];
  /** Bin size for `values`. Default: a round number giving ~10 bins. */
  binWidth?: number;
  width: number;
  height: number;
  xLabel?: string;
  yLabel?: string;
  /** Marker line: true = the mean of the data, number = a custom value. */
  mean?: boolean | number;
  /** Marker caption. Default "Mean". */
  meanLabel?: string;
  /** Count above each bar where it fits. */
  counts?: boolean;
  /** Format of the x (bin edge) values. */
  prefix?: string;
  suffix?: string;
  decimals?: number;
}

const binValues = (values: number[], binWidth?: number): HistogramBin[] => {
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const bw = binWidth ?? niceStep(hi - lo || 1, 10);
  const start = Math.floor(lo / bw) * bw;
  const count = Math.floor((hi - start) / bw + 1e-9) + 1;
  const bins: HistogramBin[] = Array.from({ length: count }, (_, i) => ({ from: start + i * bw, to: start + (i + 1) * bw, count: 0 }));
  for (const v of values) {
    const i = Math.min(count - 1, Math.floor((v - start) / bw + 1e-9));
    bins[i].count += 1;
  }
  return bins;
};

export const Histogram: React.FC<HistogramProps> = ({
  values,
  bins: binsProp,
  binWidth,
  width,
  height,
  xLabel,
  yLabel,
  mean,
  meanLabel = 'Mean',
  counts = false,
  prefix = '',
  suffix = '',
  decimals,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const bins = binsProp ?? (values && values.length > 0 ? binValues(values, binWidth) : []);
  const nb = bins.length;
  if (nb === 0) return null;

  const edges = [bins[0].from, ...bins.map((b) => b.to)];
  const xDec = decimals ?? Math.max(...edges.map(decimalsOf));
  const fx = makeFormatter(xDec, prefix, suffix);
  const fy = makeFormatter(0);
  const yScale = niceScale(0, Math.max(...bins.map((b) => b.count)), 4, 0);

  const markerValue =
    mean === undefined || mean === false
      ? undefined
      : typeof mean === 'number'
        ? mean
        : values && values.length > 0
          ? values.reduce((s, v) => s + v, 0) / values.length
          : bins.reduce((s, b) => s + ((b.from + b.to) / 2) * b.count, 0) / Math.max(1, bins.reduce((s, b) => s + b.count, 0));
  const markerDec = Math.max(1, xDec);

  // ── Layout ──
  const cap = theme.fontSizes.caption;
  const labelFont = theme.fontSizes.label;
  const titleW = yLabel ? cap * 2 : 0;
  const left = titleW + tickLabelWidth(yScale.ticks, (v) => fy(v)) + theme.space(2);
  const right = theme.space(3);
  const markerH = markerValue !== undefined ? theme.space(7) : 0;
  const top = markerH + (counts ? labelFont * 1.6 : theme.space(2));
  const bottom = labelFont * 2 + (xLabel ? cap * 1.8 : 0);
  const plotW = Math.max(1, width - left - right);
  const plotH = Math.max(1, height - top - bottom);
  const baselineY = top + plotH;
  const x0 = edges[0];
  const x1 = edges[edges.length - 1];
  const xAt = (v: number): number => left + ((v - x0) / (x1 - x0 || 1)) * plotW;
  const yAt = (v: number): number => top + (1 - v / (yScale.max || 1)) * plotH;
  const edgeStride = Math.max(1, Math.ceil((Math.max(...edges.map((e) => numberWidth(fx(e), labelFont))) + theme.space(3)) / (plotW / nb)));

  // ── Timing ──
  const stagger = Math.min(3, 36 / nb);
  const binAt = (i: number): number => startFrame + 8 + i * stagger;
  const barsDone = binAt(nb - 1) + 16;
  const markerDraw = easeAt(frame, barsDone, 18);
  const markerP = progressAt(frame, fps, barsDone + 8, 'bouncy');

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={chartRootStyle(exit)}>
      <YGrid ticks={yScale.ticks} yAt={yAt} left={left} plotW={plotW} progress={enter} fmt={(v) => fy(v)} baseline={0} />

      {bins.map((b, i) => {
        const p = progressAt(frame, fps, binAt(i));
        const h = (b.count / (yScale.max || 1)) * plotH * Math.max(0, p);
        const x = xAt(b.from);
        const w = xAt(b.to) - x;
        return (
          <g key={`b-${i}`}>
            <rect x={x} y={baselineY - h} width={w} height={h} fill={theme.colors.primary} />
            {/* Hairline seam so touching bars still read as separate bins */}
            {i > 0 && h > 0 && (
              <line x1={x} x2={x} y1={baselineY - Math.min(h, (bins[i - 1].count / (yScale.max || 1)) * plotH * Math.max(0, progressAt(frame, fps, binAt(i - 1))))} y2={baselineY} stroke={withAlpha(theme.colors.background, 0.55)} strokeWidth={1.5} />
            )}
            {counts && b.count > 0 && w > numberWidth(fy(b.count), labelFont) && (
              <text
                x={x + w / 2}
                y={baselineY - h - labelFont * 0.5}
                textAnchor="middle"
                fill={theme.colors.text}
                opacity={Math.min(1, p * 4)}
                style={textStyle(labelFont, theme.fontWeights.bold, theme.fonts.heading)}
              >
                {fy(b.count * Math.max(0, p))}
              </text>
            )}
          </g>
        );
      })}

      <Baseline x={left} y={baselineY} w={plotW} progress={enter} />

      {/* Bin edges */}
      {edges.map((e, i) =>
        i % edgeStride === 0 ? (
          <g key={`e-${i}`} opacity={Math.min(1, progressAt(frame, fps, binAt(Math.min(i, nb - 1)), 'snappy') * 2)}>
            <line x1={xAt(e)} x2={xAt(e)} y1={baselineY} y2={baselineY + theme.space(1)} stroke={theme.colors.border} strokeWidth={theme.strokeWidth / 2} />
            <text x={xAt(e)} y={baselineY + labelFont * 1.5} textAnchor="middle" fill={theme.colors.textMuted} style={textStyle(labelFont)}>
              {fx(e)}
            </text>
          </g>
        ) : null,
      )}

      {yLabel && <AxisTitle x={cap * 0.8} y={top + plotH / 2} text={yLabel} opacity={enter} rotate />}
      {xLabel && <AxisTitle x={left + plotW / 2} y={height - cap * 0.3} text={xLabel} opacity={enter} />}

      {/* Mean marker: dashed line drops from the label to the baseline */}
      {markerValue !== undefined && (() => {
        const mx = xAt(markerValue);
        const label = `${meanLabel} ${makeFormatter(markerDec, prefix, suffix)(markerValue)}`;
        const pillW = textWidth(label, labelFont) + theme.space(3);
        const pillH = labelFont * 1.6;
        const px = Math.min(Math.max(mx - pillW / 2, left), left + plotW - pillW);
        const lineTop = pillH + theme.space(1);
        return (
          <g>
            <line
              x1={mx}
              x2={mx}
              y1={lineTop}
              y2={lineTop + (baselineY - lineTop) * markerDraw}
              stroke={theme.colors.secondary}
              strokeWidth={theme.strokeWidth}
              strokeDasharray={`${theme.strokeWidth * 2} ${theme.strokeWidth * 2}`}
              strokeLinecap={theme.lineCap}
              opacity={markerDraw > 0 ? 1 : 0}
            />
            <g opacity={Math.min(1, markerP * 2)} transform={`translate(0 ${(1 - Math.min(1, markerP)) * 12})`}>
              <rect x={px} y={0} width={pillW} height={pillH} rx={pillH / 2} fill={theme.colors.secondary} />
              <text x={px + pillW / 2} y={pillH / 2 + labelFont * 0.35} textAnchor="middle" fill={theme.colors.onAccent} style={textStyle(labelFont, theme.fontWeights.bold)}>
                {label}
              </text>
            </g>
          </g>
        );
      })()}
    </svg>
  );
};

export default Histogram;
