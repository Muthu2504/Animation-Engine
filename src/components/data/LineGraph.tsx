import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { area as d3Area, curveLinear, curveMonotoneX, line as d3Line } from 'd3-shape';
import { theme } from '../../theme/theme';
import { lifecycle, linearAt, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { countProgress, countTimeOf, decimalsOf, formatNumber, tabularNums, withAlpha } from './numbers';

export const manifest: ComponentManifest = {
  name: 'line-graph',
  group: 'data',
  oneLine: 'A line that draws on left to right to show a trend',
  useWhen: 'showing change over time (years, months, steps)',
  notIf: 'a few separate amounts → bar-chart; parts of a whole → donut-ring',
  slots: [
    'data[{label, value}]',
    'name?',
    'compare?{name, values[]}',
    'mark?{index, label}',
    'prefix?',
    'suffix?',
  ],
  options: { curve: ['smooth', 'straight'], area: ['on', 'off'], dots: ['on', 'off'], emphasis: ['mark-point'] },
  stagings: ['all-at-once', 'build-up', 'focus-and-fade', 'hero-fullbleed'],
  cost: '3 (+1 per point over 5)',
  recall: true,
};

export interface LinePoint {
  label: string;
  value: number;
}

export interface LineGraphProps extends LifecycleProps {
  data: LinePoint[];
  width: number;
  height: number;
  /** Main series name (shown in the legend when there is a compare series). */
  name?: string;
  /** Optional second series, drawn in the contrast color. Same length as `data`. */
  compare?: { name: string; values: number[] };
  /** Call out one point with a label. */
  mark?: { index: number; label: string };
  prefix?: string;
  suffix?: string;
  decimals?: number;
  curve?: 'smooth' | 'straight';
  area?: boolean;
  dots?: boolean;
  /** Show the latest value at the end of the line. Default true unless the last point is marked. */
  endValue?: boolean;
  minValue?: number;
  maxValue?: number;
  /** Show every n-th x label (default: auto so labels never crowd). */
  labelEvery?: number;
  /** Frames for the line to draw across (fixed entrance length). */
  drawFrames?: number;
}

const niceStep = (range: number, ticks: number): number => {
  const raw = range / Math.max(1, ticks);
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const step = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
  return step * mag;
};

export const LineGraph: React.FC<LineGraphProps> = ({
  data,
  width,
  height,
  name,
  compare,
  mark,
  prefix = '',
  suffix = '',
  decimals,
  curve = 'smooth',
  area = true,
  dots = true,
  endValue,
  minValue,
  maxValue,
  labelEvery,
  drawFrames = 60,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const n = data.length;
  if (n < 2) return null;

  const dec = decimals ?? Math.max(...data.map((d) => decimalsOf(d.value)));
  const fmt = (v: number): string => `${prefix}${formatNumber(v, dec)}${suffix}`;
  const showEnd = endValue ?? !(mark && mark.index === n - 1);

  // ── Scale ──
  const all = [...data.map((d) => d.value), ...(compare?.values ?? [])];
  const rawMin = minValue ?? Math.min(0, ...all);
  const rawMax = maxValue ?? Math.max(...all);
  const step = niceStep(rawMax - rawMin || 1, 4);
  const yMin = minValue ?? Math.floor(rawMin / step) * step;
  const yMax = maxValue ?? Math.ceil(rawMax / step) * step;
  const ticks: number[] = [];
  for (let t = yMin; t <= yMax + step * 0.001; t += step) ticks.push(Number(t.toFixed(6)));

  // ── Layout: [legend][callout room][plot][x labels] ──
  const axisFont = theme.fontSizes.caption;
  const labelFont = theme.fontSizes.label;
  const tickWidth = Math.max(...ticks.map((t) => fmt(t).length)) * axisFont * 0.62;
  const left = tickWidth + theme.space(2);
  const endWidth = showEnd ? fmt(data[n - 1].value).length * theme.fontSizes.body * 0.62 + theme.space(3) : theme.space(3);
  const right = endWidth;
  const legendH = compare ? labelFont * 2 : 0;
  const top = legendH + (mark ? theme.space(14) : theme.space(3));
  const bottom = labelFont * 2.2;
  const plotW = Math.max(1, width - left - right);
  const plotH = Math.max(1, height - top - bottom);

  const xAt = (i: number): number => left + (i / (n - 1)) * plotW;
  const yAt = (v: number): number => top + (1 - (v - yMin) / (yMax - yMin || 1)) * plotH;
  const baselineY = top + plotH;

  const curveFactory = curve === 'smooth' ? curveMonotoneX : curveLinear;
  const lineGen = d3Line<number>()
    .x((_, i) => xAt(i))
    .y((v) => yAt(v))
    .curve(curveFactory);
  const areaGen = d3Area<number>()
    .x((_, i) => xAt(i))
    .y0(baselineY)
    .y1((v) => yAt(v))
    .curve(curveFactory);

  const values = data.map((d) => d.value);
  const mainPath = lineGen(values) ?? '';
  const areaPath = areaGen(values) ?? '';
  const comparePath = compare ? lineGen(compare.values.slice(0, n)) ?? '' : '';

  // ── Timing ──
  const axisIn = enter;
  const drawStart = startFrame + 8;
  const draw = countProgress(frame, drawStart, drawFrames); // eased reveal 0→1 along x
  const revealX = left + draw * plotW;
  /** Frame at which the reveal passes point i. */
  const crossFrame = (i: number): number => drawStart + countTimeOf(i / (n - 1)) * drawFrames;
  const compareStart = drawStart + 10;
  const compareDraw = compare ? countProgress(frame, compareStart, drawFrames) : 0;

  const markP = mark ? progressAt(frame, fps, crossFrame(mark.index) + 4, 'bouncy') : 0;
  const endP = progressAt(frame, fps, drawStart + drawFrames - 6, 'snappy');

  const every = labelEvery ?? Math.max(1, Math.ceil((n * labelFont * 3.4) / plotW));
  const clipId = `lg-clip-${startFrame}-${n}`;
  const clipIdB = `lg-clipb-${startFrame}-${n}`;
  const gradId = `lg-grad-${startFrame}-${n}`;
  const dotR = theme.strokeWidth * 2;

  const textStyle = (size: number, weight: number = theme.fontWeights.medium): React.CSSProperties => ({
    fontFamily: theme.fonts.body,
    fontSize: size,
    fontWeight: weight,
    ...tabularNums,
  });

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ overflow: 'visible', opacity: 1 - exit, transform: `translateY(${exit * 12}px)` }}
    >
      <defs>
        <clipPath id={clipId}>
          <rect x={0} y={-height} width={revealX + theme.strokeWidth} height={height * 3} />
        </clipPath>
        <clipPath id={clipIdB}>
          <rect x={0} y={-height} width={left + compareDraw * plotW + theme.strokeWidth} height={height * 3} />
        </clipPath>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={theme.colors.primary} stopOpacity={0.35} />
          <stop offset="100%" stopColor={theme.colors.primary} stopOpacity={0} />
        </linearGradient>
      </defs>

      {/* Legend */}
      {compare && (
        <g opacity={axisIn} style={{ fontFamily: theme.fonts.body, fontSize: labelFont, fontWeight: theme.fontWeights.medium }}>
          {[
            { label: name ?? 'Series A', color: theme.colors.primary },
            { label: compare.name, color: theme.colors.secondary },
          ].map((l, i, arr) => {
            // Each entry: swatch + gap + text (estimated width) + spacing.
            const entryW = (lab: string): number => theme.space(5) + lab.length * labelFont * 0.55 + theme.space(6);
            const x = left + arr.slice(0, i).reduce((sum, e) => sum + entryW(e.label), 0);
            return (
              <g key={l.label}>
                <rect x={x} y={labelFont * 0.3} width={theme.space(4)} height={theme.strokeWidth} rx={theme.strokeWidth / 2} fill={l.color} />
                <text x={x + theme.space(5)} y={labelFont * 0.3 + labelFont * 0.35} fill={theme.colors.text}>
                  {l.label}
                </text>
              </g>
            );
          })}
        </g>
      )}

      {/* Gridlines + y ticks */}
      {ticks.map((t, i) => {
        const y = yAt(t);
        const isBase = i === 0;
        return (
          <g key={t} opacity={axisIn}>
            {!isBase && (
              <line
                x1={left}
                x2={left + plotW * axisIn}
                y1={y}
                y2={y}
                stroke={theme.colors.border}
                strokeWidth={theme.strokeWidth / 2}
                strokeDasharray={`${theme.strokeWidth} ${theme.strokeWidth * 3}`}
                strokeLinecap={theme.lineCap}
              />
            )}
            <text x={left - theme.space(2)} y={y + axisFont * 0.35} textAnchor="end" fill={theme.colors.textMuted} style={textStyle(axisFont)}>
              {fmt(t)}
            </text>
          </g>
        );
      })}

      {/* Zero line when the scale crosses zero */}
      {yMin < 0 && yMax > 0 && (
        <line x1={left} x2={left + plotW * axisIn} y1={yAt(0)} y2={yAt(0)} stroke={theme.colors.muted} strokeWidth={theme.strokeWidth / 2} opacity={axisIn} />
      )}

      {/* Area + lines, revealed left → right */}
      <g clipPath={`url(#${clipId})`}>
        {area && <path d={areaPath} fill={`url(#${gradId})`} />}
        {/* Soft glow under the line (same look as the HTML chart templates). */}
        <path d={mainPath} fill="none" stroke={theme.colors.primary} strokeWidth={theme.strokeWidth * 6} strokeLinecap="round" opacity={0.18} style={{ filter: 'blur(9px)' }} />
        <path d={mainPath} fill="none" stroke={theme.colors.primary} strokeWidth={theme.strokeWidth * 1.5} strokeLinejoin={theme.lineJoin} strokeLinecap={theme.lineCap} />
      </g>
      {compare && (
        <g clipPath={`url(#${clipIdB})`}>
          <path d={comparePath} fill="none" stroke={theme.colors.secondary} strokeWidth={theme.strokeWidth * 1.5} strokeLinejoin={theme.lineJoin} strokeLinecap={theme.lineCap} />
        </g>
      )}

      {/* Baseline */}
      <line x1={left} x2={left + plotW * axisIn} y1={baselineY} y2={baselineY} stroke={theme.colors.border} strokeWidth={theme.strokeWidth} strokeLinecap={theme.lineCap} />

      {/* X labels */}
      {data.map((d, i) => {
        if (i % every !== 0 && i !== n - 1) return null;
        const p = linearAt(frame, crossFrame(i) - 4, 8);
        return (
          <text
            key={`x-${i}`}
            x={xAt(i)}
            y={baselineY + labelFont * 1.8}
            textAnchor="middle"
            fill={theme.colors.textMuted}
            opacity={p}
            style={textStyle(labelFont)}
          >
            {d.label}
          </text>
        );
      })}

      {/* Dots pop as the line passes them */}
      {dots &&
        values.map((v, i) => {
          if (mark && mark.index === i) return null;
          const p = progressAt(frame, fps, crossFrame(i), 'bouncy');
          return (
            <circle
              key={`d-${i}`}
              cx={xAt(i)}
              cy={yAt(v)}
              r={dotR * p}
              fill={theme.colors.background}
              stroke={theme.colors.primary}
              strokeWidth={theme.strokeWidth}
            />
          );
        })}
      {dots &&
        compare?.values.slice(0, n).map((v, i) => {
          const p = progressAt(frame, fps, crossFrame(i) + 10, 'bouncy');
          return (
            <circle key={`c-${i}`} cx={xAt(i)} cy={yAt(v)} r={dotR * p} fill={theme.colors.background} stroke={theme.colors.secondary} strokeWidth={theme.strokeWidth} />
          );
        })}

      {/* End value */}
      {showEnd && (
        <text
          x={xAt(n - 1) + theme.space(2)}
          y={yAt(values[n - 1]) + theme.fontSizes.body * 0.35}
          fill={theme.colors.primary}
          opacity={Math.min(1, endP * 1.5)}
          style={textStyle(theme.fontSizes.body, theme.fontWeights.bold)}
        >
          {fmt(values[n - 1])}
        </text>
      )}

      {/* Marked point: guide, ring, callout */}
      {mark && mark.index >= 0 && mark.index < n && (() => {
        const mx = xAt(mark.index);
        const my = yAt(values[mark.index]);
        const valueText = fmt(values[mark.index]);
        const calloutW = Math.max(valueText.length * theme.fontSizes.body * 0.62, mark.label.length * theme.fontSizes.caption * 0.55) + theme.space(4);
        const calloutH = theme.space(11);
        // Put the callout on the side the line is NOT heading to, so it never covers the line.
        const prev = values[Math.max(0, mark.index - 1)];
        const next = values[Math.min(n - 1, mark.index + 1)];
        const rising = mark.index === n - 1 ? true : mark.index === 0 ? next < values[0] : next >= prev;
        const preferX = rising ? mx - calloutW - theme.space(2) : mx + theme.space(2);
        const cx = Math.min(Math.max(preferX, left), width - calloutW);
        const cy = my - calloutH - theme.space(2);
        const count = countProgress(frame, crossFrame(mark.index) + 4, 20);
        return (
          <g>
            <line
              x1={mx}
              x2={mx}
              y1={my}
              y2={my + (baselineY - my) * Math.min(1, markP)}
              stroke={theme.colors.primary}
              strokeWidth={theme.strokeWidth / 2}
              strokeDasharray={`${theme.strokeWidth} ${theme.strokeWidth * 2}`}
              opacity={0.7}
            />
            <circle cx={mx} cy={my} r={dotR * 2.2 * markP} fill={withAlpha(theme.colors.primary, 0.25)} />
            <circle cx={mx} cy={my} r={dotR * 1.2 * markP} fill={theme.colors.primary} stroke={theme.colors.text} strokeWidth={theme.strokeWidth} />
            <g opacity={Math.min(1, markP * 2)} transform={`translate(0 ${(1 - Math.min(1, markP)) * 16})`}>
              <rect x={cx} y={cy} width={calloutW} height={calloutH} rx={theme.radius} fill={theme.colors.surfaceRaised} />
              <text x={cx + theme.space(2)} y={cy + theme.space(5)} fill={theme.colors.text} style={textStyle(theme.fontSizes.body, theme.fontWeights.bold)}>
                {prefix}
                {formatNumber(values[mark.index] * count, dec)}
                {suffix}
              </text>
              <text x={cx + theme.space(2)} y={cy + theme.space(9)} fill={theme.colors.textMuted} style={textStyle(theme.fontSizes.caption)}>
                {mark.label}
              </text>
            </g>
          </g>
        );
      })()}
    </svg>
  );
};

export default LineGraph;
