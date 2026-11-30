import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { entranceStyle, lifecycle, progressAt, springFor, staggerRank, staggerStart, type Entrance, type LifecycleProps, type StaggerOrder } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';

export const manifest: ComponentManifest = {
  name: 'bar-chart',
  group: 'data',
  oneLine: 'Bars that grow to compare amounts',
  useWhen: 'comparing 2–8 amounts across categories or years',
  notIf: 'one number is the point → stat-counter; parts of a whole → donut-ring; a trend over many points → line-graph',
  slots: ['data[{label, value, highlight?}]', 'maxValue?'],
  options: {
    orientation: ['vertical', 'horizontal'],
    emphasis: ['highlight-bar'],
    entrance: ['grow', 'from-left', 'from-right', 'from-top', 'from-bottom', 'pop', 'slam', 'fade'],
    order: ['forward', 'reverse', 'centre', 'together'],
  },
  stagings: ['all-at-once', 'build-up', 'focus-and-fade', 'hero-fullbleed'],
  cost: '3 (+1 per bar over 5)',
  recall: true,
};

export interface BarDatum {
  label: string;
  value: number;
  highlight?: boolean;
}

export interface BarChartProps extends LifecycleProps {
  data: BarDatum[];
  /** Top of the value scale. Defaults to the highest value in `data`. */
  maxValue?: number;
  width: number;
  height: number;
  /** Delay in frames between consecutive bars. */
  staggerFrames?: number;
  /** Vertical columns (default) or horizontal bars — horizontal suits long labels. */
  orientation?: 'vertical' | 'horizontal';
  /** Extra move on top of the growth. Default 'grow' = the bar only grows (no slide). */
  entrance?: Entrance | 'grow';
  /** Which bar goes first. Default left to right / top to bottom. */
  order?: StaggerOrder;
}

/** The move each bar group makes while it grows. 'grow' adds nothing. */
const barMove = (entrance: Entrance | 'grow', p: number, origin: string): React.CSSProperties =>
  entrance === 'grow' || entrance === 'rise'
    ? {}
    : { ...entranceStyle(entrance, p), transformBox: 'fill-box', transformOrigin: origin };

/** Width of each bar as a fraction of its slot; the rest is gap. */
const BAR_FILL_RATIO = 0.6;

const decimalsOf = (n: number): number => {
  const s = String(n);
  const dot = s.indexOf('.');
  return dot === -1 ? 0 : Math.min(s.length - dot - 1, 2);
};

const formatValue = (v: number, decimals: number): string =>
  v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

/** SVG path for a bar with only its top corners rounded, sitting on the baseline. */
/** Upgraded look shared with the HTML chart templates: soft gradient fills and a glow on the highlighted bar. */
const barGradient = (id: string, highlight: boolean, horizontal: boolean): React.ReactNode => {
  const c = theme.colors;
  const [from, to] = highlight
    ? [horizontal ? `color-mix(in srgb, ${c.primary} 60%, ${c.surface})` : `color-mix(in srgb, ${c.primary} 80%, #fff)`, c.primary]
    : horizontal
      ? [`color-mix(in srgb, ${c.muted} 55%, ${c.surface})`, `color-mix(in srgb, ${c.muted} 90%, ${c.surface})`]
      : [`color-mix(in srgb, ${c.muted} 85%, ${c.surface})`, `color-mix(in srgb, ${c.muted} 55%, ${c.surface})`];
  return (
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2={horizontal ? 1 : 0} y2={horizontal ? 0 : 1}>
        <stop offset="0" style={{ stopColor: from }} />
        <stop offset="1" style={{ stopColor: to }} />
      </linearGradient>
    </defs>
  );
};
const barGlow = (highlight: boolean, horizontal: boolean): React.CSSProperties | undefined =>
  highlight ? { filter: `drop-shadow(0 ${horizontal ? 10 : 18}px ${horizontal ? 30 : 50}px color-mix(in srgb, ${theme.colors.primary} ${horizontal ? 35 : 40}%, transparent))` } : undefined;

const topRoundedBarPath = (x: number, y: number, w: number, h: number, radius: number): string => {
  if (h <= 0 || w <= 0) return '';
  const r = Math.max(0, Math.min(radius, w / 2, h));
  return [
    `M${x},${y + h}`,
    `L${x},${y + r}`,
    `A${r},${r} 0 0 1 ${x + r},${y}`,
    `L${x + w - r},${y}`,
    `A${r},${r} 0 0 1 ${x + w},${y + r}`,
    `L${x + w},${y + h}`,
    'Z',
  ].join(' ');
};

export const BarChart: React.FC<BarChartProps> = ({
  data,
  maxValue,
  width,
  height,
  startFrame = 0,
  exitFrame,
  staggerFrames = 5,
  orientation = 'vertical',
  entrance = 'grow',
  order = 'forward',
}) => {
  const frame = useCurrentFrame();
  const uid = React.useId().replace(/:/g, '');
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });

  if (data.length === 0) return null;

  const valueFontSize = theme.fontSizes.body;
  const labelFontSize = theme.fontSizes.label;

  if (orientation === 'horizontal') {
    return (
      <HorizontalBars
        data={data}
        maxValue={maxValue}
        width={width}
        height={height}
        startFrame={startFrame}
        staggerFrames={staggerFrames}
        exit={exit}
        frame={frame}
        fps={fps}
        entrance={entrance}
        order={order}
      />
    );
  }

  // Vertical layout: [value labels][plot area][baseline + category labels]
  const topPad = valueFontSize * 1.6;
  const bottomPad = labelFontSize * 2;
  const plotHeight = Math.max(0, height - topPad - bottomPad);
  const baselineY = topPad + plotHeight;

  const scaleMax = Math.max(maxValue ?? Math.max(...data.map((d) => d.value)), Number.EPSILON);
  const slotWidth = width / data.length;
  const barWidth = slotWidth * BAR_FILL_RATIO;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ overflow: 'visible', opacity: 1 - exit }}
    >
      {data.map((d, i) => {
        const progress = progressAt(
          frame,
          fps,
          staggerStart(startFrame, staggerRank(i, data.length, order), staggerFrames),
          entrance === 'grow' ? 'smooth' : springFor(entrance),
        );

        const clampedValue = Math.min(Math.max(0, d.value), scaleMax);
        const barHeight = (clampedValue / scaleMax) * plotHeight * progress;
        const barX = i * slotWidth + (slotWidth - barWidth) / 2;
        const barY = baselineY - barHeight;
        const centerX = barX + barWidth / 2;

        const valueColor = d.highlight ? theme.colors.primary : theme.colors.text;

        return (
          <g key={`${d.label}-${i}`} style={barMove(entrance, progress, 'center bottom')}>
            {barGradient(`${uid}-v${i}`, !!d.highlight, false)}
            <path d={topRoundedBarPath(barX, barY, barWidth, barHeight, theme.radius)} fill={`url(#${uid}-v${i})`} style={barGlow(!!d.highlight, false)} />
            <text
              x={centerX}
              y={barY - valueFontSize * 0.4}
              textAnchor="middle"
              fill={valueColor}
              opacity={Math.min(1, progress * 4)}
              style={{
                fontFamily: theme.fonts.heading,
                fontSize: valueFontSize,
                fontWeight: theme.fontWeights.bold,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {formatValue(d.value * progress, decimalsOf(d.value))}
            </text>
            <text
              x={centerX}
              y={baselineY + labelFontSize * 1.4}
              textAnchor="middle"
              fill={theme.colors.textMuted}
              style={{ fontFamily: theme.fonts.body, fontSize: labelFontSize, fontWeight: theme.fontWeights.medium }}
            >
              {d.label}
            </text>
          </g>
        );
      })}
      <line
        x1={0}
        x2={width}
        y1={baselineY}
        y2={baselineY}
        stroke={theme.colors.border}
        strokeWidth={theme.strokeWidth}
      />
    </svg>
  );
};

/** SVG path for a horizontal bar with only its right corners rounded. */
const rightRoundedBarPath = (x: number, y: number, w: number, h: number, radius: number): string => {
  if (h <= 0 || w <= 0) return '';
  const r = Math.max(0, Math.min(radius, h / 2, w));
  return [
    `M${x},${y}`,
    `L${x + w - r},${y}`,
    `A${r},${r} 0 0 1 ${x + w},${y + r}`,
    `L${x + w},${y + h - r}`,
    `A${r},${r} 0 0 1 ${x + w - r},${y + h}`,
    `L${x},${y + h}`,
    'Z',
  ].join(' ');
};

const HorizontalBars: React.FC<{
  data: BarDatum[];
  maxValue?: number;
  width: number;
  height: number;
  startFrame: number;
  staggerFrames: number;
  exit: number;
  frame: number;
  fps: number;
  entrance: Entrance | 'grow';
  order: StaggerOrder;
}> = ({ data, maxValue, width, height, startFrame, staggerFrames, exit, frame, fps, entrance, order }) => {
  const uid = React.useId().replace(/:/g, '');
  const valueFontSize = theme.fontSizes.body;
  const labelFontSize = theme.fontSizes.label;
  // Layout: [category labels][baseline][bars → value labels]
  const longest = Math.max(...data.map((d) => d.label.length));
  const labelWidth = Math.min(width * 0.35, longest * labelFontSize * 0.58 + theme.space(3));
  const longestValue = Math.max(...data.map((d) => formatValue(d.value, decimalsOf(d.value)).length));
  const valuePad = longestValue * valueFontSize * 0.62 + theme.space(2);
  const plotWidth = Math.max(0, width - labelWidth - valuePad);
  const baselineX = labelWidth;

  const scaleMax = Math.max(maxValue ?? Math.max(...data.map((d) => d.value)), Number.EPSILON);
  const slotHeight = height / data.length;
  const barHeight = Math.min(slotHeight * BAR_FILL_RATIO, theme.space(10));

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ overflow: 'visible', opacity: 1 - exit }}>
      {data.map((d, i) => {
        const progress = progressAt(
          frame,
          fps,
          staggerStart(startFrame, staggerRank(i, data.length, order), staggerFrames),
          entrance === 'grow' ? 'smooth' : springFor(entrance),
        );
        const clampedValue = Math.min(Math.max(0, d.value), scaleMax);
        const barWidth = (clampedValue / scaleMax) * plotWidth * progress;
        const barY = i * slotHeight + (slotHeight - barHeight) / 2;
        const centerY = barY + barHeight / 2;
        const valueColor = d.highlight ? theme.colors.primary : theme.colors.text;
        return (
          <g key={`${d.label}-${i}`} style={barMove(entrance, progress, 'left center')}>
            {barGradient(`${uid}-h${i}`, !!d.highlight, true)}
            <path d={rightRoundedBarPath(baselineX, barY, barWidth, barHeight, theme.radius)} fill={`url(#${uid}-h${i})`} style={barGlow(!!d.highlight, true)} />
            <text
              x={baselineX - theme.space(2)}
              y={centerY + labelFontSize * 0.35}
              textAnchor="end"
              fill={d.highlight ? theme.colors.text : theme.colors.textMuted}
              opacity={Math.min(1, progress * 3)}
              style={{ fontFamily: theme.fonts.body, fontSize: labelFontSize, fontWeight: theme.fontWeights.medium }}
            >
              {d.label}
            </text>
            <text
              x={baselineX + barWidth + theme.space(2)}
              y={centerY + valueFontSize * 0.35}
              fill={valueColor}
              opacity={Math.min(1, progress * 4)}
              style={{
                fontFamily: theme.fonts.heading,
                fontSize: valueFontSize,
                fontWeight: theme.fontWeights.bold,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {formatValue(d.value * progress, decimalsOf(d.value))}
            </text>
          </g>
        );
      })}
      <line x1={baselineX} x2={baselineX} y1={0} y2={height} stroke={theme.colors.border} strokeWidth={theme.strokeWidth} />
    </svg>
  );
};

export default BarChart;
