import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { lifecycle, progressAt, staggerStart, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { decimalsOf } from './numbers';
import {
  chartRootStyle,
  inkOn,
  LEGEND_H,
  labelStride,
  makeFormatter,
  numberWidth,
  roundedRectPath,
  seriesColorAt,
  SvgLegend,
  textStyle,
  textWidth,
  type ChartColor,
} from './chartKit';

export const manifest: ComponentManifest = {
  name: 'stacked-bar',
  group: 'data',
  oneLine: 'Bars built from stacked segments, with a total on top',
  useWhen: 'totals per category AND what each total is made of (e.g. energy mix by year)',
  notIf: 'comparing the parts side by side → grouped-bar; one whole only → donut-ring or pie-chart',
  slots: ['categories[]', 'series[{name, values[], color?}]', 'prefix?', 'suffix?'],
  options: { orientation: ['vertical', 'horizontal'], totals: ['on', 'off'], segmentValues: ['on', 'off'] },
  stagings: ['all-at-once', 'build-up', 'hero-fullbleed'],
  cost: '3 (+1 per category over 5)',
  recall: true,
};

export interface BarSeries {
  name: string;
  /** One value per category. */
  values: number[];
  color?: ChartColor;
}

export interface StackedBarProps extends LifecycleProps {
  categories: string[];
  /** Bottom → top (or left → right). 2–5 series. */
  series: BarSeries[];
  width: number;
  height: number;
  orientation?: 'vertical' | 'horizontal';
  prefix?: string;
  suffix?: string;
  decimals?: number;
  /** Top of the value scale. Defaults to the largest total. */
  maxValue?: number;
  /** Total label at the end of each bar. Default true. */
  totals?: boolean;
  /** Value inside each segment when it fits. Default true. */
  segmentValues?: boolean;
  legend?: boolean;
  /** Delay between categories. */
  staggerFrames?: number;
  /** Delay between segments of one bar (series order). */
  segmentFrames?: number;
}

const BAR_FILL_RATIO = 0.6;
/** Hairline gap between stacked segments. */
const SEG_GAP = (): number => theme.strokeWidth / 2;

export const StackedBar: React.FC<StackedBarProps> = ({
  categories,
  series,
  width,
  height,
  orientation = 'vertical',
  prefix = '',
  suffix = '',
  decimals,
  maxValue,
  totals = true,
  segmentValues = true,
  legend = true,
  staggerFrames = 5,
  segmentFrames = 10,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const n = categories.length;
  if (n === 0 || series.length === 0) return null;

  const isH = orientation === 'horizontal';
  const valueFont = theme.fontSizes.body;
  const labelFont = theme.fontSizes.label;
  const segFont = theme.fontSizes.label;
  const dec = decimals ?? Math.max(...series.flatMap((s) => s.values.map(decimalsOf)));
  const fmt = makeFormatter(dec, prefix, suffix);

  const valueOf = (j: number, i: number): number => Math.max(0, series[j].values[i] ?? 0);
  const totalsArr = categories.map((_, i) => series.reduce((s, _se, j) => s + valueOf(j, i), 0));
  const scaleMax = Math.max(maxValue ?? Math.max(...totalsArr), Number.EPSILON);
  const colors = series.map((s, j) => seriesColorAt(j, s.color));

  const legendH = legend ? LEGEND_H + theme.space(2) : 0;

  // ── Layout ──
  let plotStart: number; // value-axis origin (px)
  let plotLen: number; // value-axis length (px)
  let slot: number;
  let thick: number;
  let labelW = 0;
  if (isH) {
    const longest = Math.max(...categories.map((c) => textWidth(c, labelFont)));
    labelW = Math.min(width * 0.3, longest + theme.space(3));
    const valuePad = totals ? numberWidth(fmt(Math.max(...totalsArr)), valueFont) + theme.space(3) : theme.space(2);
    plotStart = labelW;
    plotLen = Math.max(1, width - labelW - valuePad);
    slot = (height - legendH) / n;
    thick = Math.min(slot * BAR_FILL_RATIO, theme.space(10));
  } else {
    const top = legendH + (totals ? valueFont * 1.6 : theme.space(2));
    const bottom = labelFont * 2;
    plotLen = Math.max(1, height - top - bottom);
    plotStart = top + plotLen; // baseline y
    slot = width / n;
    thick = slot * BAR_FILL_RATIO;
  }
  const lenOf = (v: number): number => (v / scaleMax) * plotLen;
  const stride = isH ? 1 : labelStride(categories, slot);

  const topSeries = (i: number): number => {
    for (let j = series.length - 1; j >= 0; j--) if (valueOf(j, i) > 0) return j;
    return -1;
  };

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={chartRootStyle(exit)}>
      {legend && (
        <SvgLegend
          items={series.map((s, j) => ({ label: s.name, color: colors[j] }))}
          x={isH ? labelW : 0}
          opacityOf={(j) => Math.min(1, progressAt(frame, fps, startFrame + j * segmentFrames, 'snappy')) * enter}
        />
      )}

      {categories.map((cat, i) => {
        const catStart = staggerStart(startFrame + 4, i, staggerFrames);
        const top = topSeries(i);
        const across = isH ? legendH + i * slot + (slot - thick) / 2 : i * slot + (slot - thick) / 2;
        let offset = 0;
        let currentTotal = 0;
        const segs = series.map((_, j) => {
          const v = valueOf(j, i);
          const p = progressAt(frame, fps, catStart + j * segmentFrames);
          const full = lenOf(v);
          const len = full * p;
          const start = offset;
          offset += len;
          currentTotal += v * p;
          if (len <= 0.01) return null;
          const isTop = j === top;
          const drawLen = isTop ? len : Math.max(0, len - SEG_GAP());
          const r = theme.radius;
          const d = isH
            ? roundedRectPath(plotStart + start, across, drawLen, thick, isTop ? [0, r, r, 0] : [0, 0, 0, 0])
            : roundedRectPath(across, plotStart - start - drawLen, thick, drawLen, isTop ? [r, r, 0, 0] : [0, 0, 0, 0]);
          const text = fmt(v * p);
          const finalText = fmt(v);
          const fits = isH
            ? full > numberWidth(finalText, segFont) + theme.space(3) && thick > segFont * 1.3
            : full > segFont * 1.5 && thick > numberWidth(finalText, segFont) + theme.space(2);
          const cx = isH ? plotStart + start + len / 2 : across + thick / 2;
          const cy = isH ? across + thick / 2 : plotStart - start - len / 2;
          return (
            <g key={`s-${j}`}>
              <path d={d} fill={colors[j]} />
              {segmentValues && fits && (
                <text
                  x={cx}
                  y={cy + segFont * 0.35}
                  textAnchor="middle"
                  fill={inkOn(colors[j])}
                  opacity={Math.max(0, Math.min(1, (p - 0.55) * 3))}
                  style={textStyle(segFont, theme.fontWeights.bold, theme.fonts.heading)}
                >
                  {text}
                </text>
              )}
            </g>
          );
        });
        const labelP = progressAt(frame, fps, catStart, 'snappy');
        const totalOpacity = Math.min(1, progressAt(frame, fps, catStart) * 4);
        return (
          <g key={`c-${cat}-${i}`}>
            {segs}
            {totals && (
              <text
                x={isH ? plotStart + offset + theme.space(2) : across + thick / 2}
                y={isH ? across + thick / 2 + valueFont * 0.35 : plotStart - offset - valueFont * 0.4}
                textAnchor={isH ? 'start' : 'middle'}
                fill={theme.colors.text}
                opacity={totalOpacity}
                style={textStyle(valueFont, theme.fontWeights.bold, theme.fonts.heading)}
              >
                {fmt(currentTotal)}
              </text>
            )}
            {(isH || i % stride === 0) && (
              <text
                x={isH ? labelW - theme.space(2) : across + thick / 2}
                y={isH ? across + thick / 2 + labelFont * 0.35 : plotStart + labelFont * 1.4}
                textAnchor={isH ? 'end' : 'middle'}
                fill={theme.colors.textMuted}
                opacity={Math.min(1, labelP * 2) * enter}
                style={textStyle(labelFont)}
              >
                {cat}
              </text>
            )}
          </g>
        );
      })}

      {isH ? (
        <line x1={plotStart} x2={plotStart} y1={legendH} y2={height} stroke={theme.colors.border} strokeWidth={theme.strokeWidth} />
      ) : (
        <line x1={0} x2={width} y1={plotStart} y2={plotStart} stroke={theme.colors.border} strokeWidth={theme.strokeWidth} />
      )}
    </svg>
  );
};

export default StackedBar;
