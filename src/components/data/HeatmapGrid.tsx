import React from 'react';
import { interpolateColors, useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { decimalsOf } from './numbers';
import { chartRootStyle, labelStride, makeFormatter, numberWidth, textStyle, textWidth } from './chartKit';

export const manifest: ComponentManifest = {
  name: 'heatmap-grid',
  group: 'data',
  oneLine: 'A grid of cells shaded from dark to bright by value, revealed in a diagonal wave',
  useWhen: 'a value for every row × column pair, to spot hot spots (e.g. website traffic by day and hour)',
  notIf: 'one row of values → bar-chart or line-graph; under ~12 cells → comparison-table',
  slots: ['rows[]', 'columns[]', 'values[row][col]', 'prefix?', 'suffix?', 'legendLabel?'],
  options: { values: ['on', 'off'], legend: ['on', 'off'] },
  stagings: ['all-at-once', 'hero-fullbleed'],
  cost: '3 (+1 over 60 cells)',
  recall: true,
};

export interface HeatmapGridProps extends LifecycleProps {
  rows: string[];
  columns: string[];
  /** values[row][column]. */
  values: number[][];
  width: number;
  height: number;
  /** Print the value in each cell where it fits. Default true. */
  showValues?: boolean;
  min?: number;
  max?: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  /** Ramp legend under the grid. Default true. */
  legend?: boolean;
  /** Caption beside the ramp, e.g. "Visitors per hour". */
  legendLabel?: string;
  /** Frames between consecutive diagonals of the reveal wave. */
  waveStep?: number;
}

export const HeatmapGrid: React.FC<HeatmapGridProps> = ({
  rows,
  columns,
  values,
  width,
  height,
  showValues = true,
  min,
  max,
  prefix = '',
  suffix = '',
  decimals,
  legend = true,
  legendLabel,
  waveStep,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const R = rows.length;
  const C = columns.length;
  if (R === 0 || C === 0) return null;

  const flat = values.flatMap((r) => r.slice(0, C));
  const lo = min ?? Math.min(...flat);
  const hi = max ?? Math.max(...flat);
  const dec = decimals ?? Math.max(...flat.map(decimalsOf));
  const fmt = makeFormatter(dec, prefix, suffix);
  const tOf = (v: number): number => Math.max(0, Math.min(1, (v - lo) / (hi - lo || 1)));
  const ramp = [theme.colors.surface, theme.colors.primary];
  const colorAt = (t: number): string => interpolateColors(t, [0, 1], ramp);

  // ── Layout ──
  const labelFont = theme.fontSizes.label;
  const rowLabelW = Math.max(...rows.map((r) => textWidth(r, labelFont))) + theme.space(3);
  const colLabelH = labelFont * 1.8;
  const legendH = legend ? theme.space(9) : 0;
  const plotW = Math.max(1, width - rowLabelW);
  const plotH = Math.max(1, height - colLabelH - legendH);
  const cellW = plotW / C;
  const cellH = plotH / R;
  const gap = theme.space(0.75);
  const colStride = labelStride(columns, cellW);
  const valueFont = Math.min(cellH, cellW) > 64 ? theme.fontSizes.label : theme.fontSizes.caption;
  const longestValue = Math.max(...flat.map((v) => numberWidth(fmt(v), valueFont)));
  const valuesFit = showValues && cellW - gap > longestValue + theme.space(1) && cellH - gap > valueFont * 1.3;

  // Diagonal wave: total spread fixed at ~36 frames regardless of grid size.
  const step = waveStep ?? Math.min(4, 36 / Math.max(1, R + C - 2));
  const cellStart = (r: number, c: number): number => startFrame + 8 + (r + c) * step;
  const waveEnd = cellStart(R - 1, C - 1) + 10;

  const gradId = `hm-grad-${startFrame}-${R}-${C}`;
  const legendW = Math.min(plotW * 0.45, theme.space(60));
  const legendY = colLabelH + plotH + theme.space(4);
  const legendP = progressAt(frame, fps, waveEnd - 10, 'snappy');

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={chartRootStyle(exit)}>
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={ramp[0]} />
          <stop offset="100%" stopColor={ramp[1]} />
        </linearGradient>
      </defs>

      {/* Column labels */}
      {columns.map((c, ci) =>
        ci % colStride === 0 ? (
          <text
            key={`c-${ci}`}
            x={rowLabelW + ci * cellW + cellW / 2}
            y={labelFont}
            textAnchor="middle"
            fill={theme.colors.textMuted}
            opacity={Math.min(1, progressAt(frame, fps, cellStart(0, ci) - 4, 'snappy'))}
            style={textStyle(labelFont)}
          >
            {c}
          </text>
        ) : null,
      )}

      {/* Row labels */}
      {rows.map((r, ri) => (
        <text
          key={`r-${ri}`}
          x={rowLabelW - theme.space(2)}
          y={colLabelH + ri * cellH + cellH / 2 + labelFont * 0.35}
          textAnchor="end"
          fill={theme.colors.textMuted}
          opacity={Math.min(1, progressAt(frame, fps, cellStart(ri, 0) - 4, 'snappy'))}
          style={textStyle(labelFont)}
        >
          {r}
        </text>
      ))}

      {/* Cells */}
      {rows.map((_, ri) =>
        columns.map((__, ci) => {
          const v = values[ri]?.[ci] ?? 0;
          const t = tOf(v);
          const p = progressAt(frame, fps, cellStart(ri, ci));
          const pc = Math.min(1, p);
          const x = rowLabelW + ci * cellW + gap / 2;
          const y = colLabelH + ri * cellH + gap / 2;
          const w = cellW - gap;
          const h = cellH - gap;
          const s = 0.7 + 0.3 * pc;
          return (
            <g key={`cell-${ri}-${ci}`} transform={`translate(${x + w / 2} ${y + h / 2}) scale(${s})`} opacity={Math.min(1, pc * 2.5)}>
              {/* Fill grows from the surface color to the cell's ramp color, so color stays in sync with the count. */}
              <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={theme.radius / 2} fill={colorAt(t * pc)} />
              {valuesFit && (
                <text
                  x={0}
                  y={valueFont * 0.35}
                  textAnchor="middle"
                  fill={theme.onFill(colorAt(t * pc))}
                  style={textStyle(valueFont, theme.fontWeights.semibold)}
                >
                  {fmt(v * pc)}
                </text>
              )}
            </g>
          );
        }),
      )}

      {/* Ramp legend */}
      {legend && (
        <g opacity={Math.min(1, legendP) * enter} transform={`translate(${rowLabelW} ${legendY})`}>
          <text x={0} y={theme.space(2) + theme.fontSizes.caption * 0.35} fill={theme.colors.textMuted} style={textStyle(theme.fontSizes.caption)}>
            {fmt(lo)}
          </text>
          {(() => {
            const x0 = numberWidth(fmt(lo), theme.fontSizes.caption) + theme.space(2);
            return (
              <>
                <rect x={x0} y={theme.space(1)} width={legendW} height={theme.space(2)} rx={theme.space(1)} fill={`url(#${gradId})`} stroke={theme.colors.border} strokeWidth={1} />
                <text
                  x={x0 + legendW + theme.space(2)}
                  y={theme.space(2) + theme.fontSizes.caption * 0.35}
                  fill={theme.colors.textMuted}
                  style={textStyle(theme.fontSizes.caption)}
                >
                  {fmt(hi)}
                </text>
                {legendLabel && (
                  <text
                    x={x0 + legendW + theme.space(4) + numberWidth(fmt(hi), theme.fontSizes.caption)}
                    y={theme.space(2) + theme.fontSizes.caption * 0.35}
                    fill={theme.colors.text}
                    style={textStyle(theme.fontSizes.caption, theme.fontWeights.semibold)}
                  >
                    {legendLabel}
                  </text>
                )}
              </>
            );
          })()}
        </g>
      )}
    </svg>
  );
};

export default HeatmapGrid;
