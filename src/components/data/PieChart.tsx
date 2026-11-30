import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { arc as d3Arc } from 'd3-shape';
import { theme } from '../../theme/theme';
import { lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { countProgress, countTimeOf, decimalsOf, formatNumber } from './numbers';
import { chartRootStyle, numberWidth, seriesColorAt, spreadLabels, textStyle, textWidth, type ChartColor } from './chartKit';

export const manifest: ComponentManifest = {
  name: 'pie-chart',
  group: 'data',
  oneLine: 'A full pie whose slices sweep in, labelled outside with leader lines',
  useWhen: 'shares of one whole with 2–7 parts where each part needs its name beside it (e.g. budget breakdown)',
  notIf: 'a headline share in the middle → donut-ring; parts do not add to a whole → bar-chart; 8+ parts → treemap',
  slots: ['data[{label, value, color?}]', 'suffix?'],
  options: { asPercent: ['on', 'off'], emphasis: ['explode-slice'] },
  stagings: ['all-at-once', 'build-up', 'focus-and-fade'],
  cost: 3,
  recall: true,
};

export interface PieSlice {
  label: string;
  value: number;
  color?: ChartColor;
}

export interface PieChartProps extends LifecycleProps {
  data: PieSlice[];
  width: number;
  height: number;
  /** Show each slice as a share of the total (default) or its raw value. */
  asPercent?: boolean;
  prefix?: string;
  /** Default "%" when asPercent, else "". */
  suffix?: string;
  decimals?: number;
  /** Index of a slice to pull out after the sweep. */
  explode?: number;
  sweepFrames?: number;
}

export const PieChart: React.FC<PieChartProps> = ({
  data,
  width,
  height,
  asPercent = true,
  prefix = '',
  suffix,
  decimals,
  explode,
  sweepFrames = 54,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const total = data.reduce((s, d) => s + Math.max(0, d.value), 0);
  if (data.length === 0 || total <= 0) return null;

  const TAU = Math.PI * 2;
  const unit = suffix ?? (asPercent ? '%' : '');
  const dec = decimals ?? (asPercent ? 0 : Math.max(...data.map((d) => decimalsOf(d.value))));
  const displayOf = (v: number): number => (asPercent ? (Math.max(0, v) / total) * 100 : v);
  const fmt = (v: number): string => `${asPercent ? '' : prefix}${formatNumber(v, dec)}${unit}`;

  const valueFont = theme.fontSizes.body;
  const nameFont = theme.fontSizes.label;
  const labelBlockH = valueFont + nameFont + theme.space(1);
  const labelW = Math.max(...data.map((d) => Math.max(textWidth(d.label, nameFont), numberWidth(fmt(displayOf(d.value)), valueFont))));
  const legGap = theme.space(9);
  const r = Math.max(40, Math.min(height / 2 - theme.space(5), width / 2 - labelW - legGap - theme.space(2)));
  const cx = width / 2;
  const cy = height / 2;

  const sweepStart = startFrame + 4;
  const sweep = countProgress(frame, sweepStart, sweepFrames) * TAU;

  let acc = 0;
  const slices = data.map((d, i) => {
    const a0 = (acc / total) * TAU;
    acc += Math.max(0, d.value);
    const a1 = (acc / total) * TAU;
    const mid = (a0 + a1) / 2;
    return { ...d, i, a0, a1, mid, color: seriesColorAt(i, d.color), right: Math.sin(mid) >= 0 };
  });

  const explodeP = explode === undefined ? 0 : progressAt(frame, fps, sweepStart + sweepFrames - 6, 'bouncy');
  const arcGen = d3Arc<{ a0: number; a1: number }>()
    .innerRadius(0)
    .outerRadius(r)
    .startAngle((d) => d.a0)
    .endAngle((d) => d.a1);

  // Label positions: anchored to each slice's mid-angle, spread per side so blocks never overlap.
  const elbowR = r + theme.space(4);
  const naturalY = slices.map((s) => cy - Math.cos(s.mid) * elbowR);
  const lo = labelBlockH / 2;
  const hi = height - labelBlockH / 2;
  const yOf = new Array<number>(slices.length);
  for (const side of [true, false]) {
    const idx = slices.filter((s) => s.right === side).map((s) => s.i);
    const ys = spreadLabels(
      idx.map((i) => naturalY[i]),
      labelBlockH + theme.space(1),
      lo,
      hi,
    );
    idx.forEach((i, k) => {
      yOf[i] = ys[k];
    });
  }

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={chartRootStyle(exit)}>
      <circle cx={cx} cy={cy} r={r} fill={theme.colors.surface} opacity={enter * (1 - sweep / TAU)} />
      {slices.map((s) => {
        const end = Math.min(s.a1, sweep);
        if (end <= s.a0) return null;
        const isEx = s.i === explode;
        const push = isEx ? explodeP * theme.space(3) : 0;
        const dim = explode !== undefined && !isEx ? 1 - 0.15 * Math.min(1, explodeP) : 1;
        return (
          <path
            key={`p-${s.i}`}
            d={arcGen({ a0: s.a0, a1: end }) ?? ''}
            fill={s.color}
            opacity={dim}
            stroke={theme.colors.background}
            strokeWidth={theme.strokeWidth / 2}
            strokeLinejoin={theme.lineJoin}
            transform={`translate(${cx + Math.sin(s.mid) * push} ${cy - Math.cos(s.mid) * push})`}
          />
        );
      })}

      {slices.map((s) => {
        const at = sweepStart + countTimeOf(s.mid / TAU) * sweepFrames;
        const p = progressAt(frame, fps, at, 'snappy');
        const pc = Math.min(1, p);
        const isEx = s.i === explode;
        const push = isEx ? explodeP * theme.space(3) : 0;
        const sx = cx + Math.sin(s.mid) * (r * 0.92 + push);
        const sy = cy - Math.cos(s.mid) * (r * 0.92 + push);
        const ex = cx + Math.sin(s.mid) * elbowR;
        const ey = yOf[s.i];
        const dir = s.right ? 1 : -1;
        const lx = cx + dir * (r + legGap);
        // Leader grows from the slice outward.
        const seg1 = Math.min(1, pc * 2);
        const seg2 = Math.max(0, Math.min(1, pc * 2 - 1));
        const mx = sx + (ex - sx) * seg1;
        const my = sy + (ey - sy) * seg1;
        const count = countProgress(frame, at, 30);
        const dim = explode !== undefined && !isEx ? 1 - 0.4 * Math.min(1, explodeP) : 1;
        return (
          <g key={`l-${s.i}`} opacity={dim}>
            <circle cx={sx} cy={sy} r={theme.strokeWidth * pc} fill={theme.colors.text} />
            <polyline
              points={`${sx},${sy} ${mx},${my}${seg2 > 0 ? ` ${ex + (lx - dir * theme.space(1) - ex) * seg2},${ey}` : ''}`}
              fill="none"
              stroke={theme.colors.textMuted}
              strokeWidth={theme.strokeWidth / 2}
              strokeLinejoin={theme.lineJoin}
              strokeLinecap={theme.lineCap}
            />
            <g opacity={seg2} transform={`translate(${(1 - seg2) * -dir * 12} 0)`}>
              <text
                x={lx}
                y={ey - labelBlockH / 2 + valueFont * 0.85}
                textAnchor={s.right ? 'start' : 'end'}
                fill={isEx ? s.color : theme.colors.text}
                style={textStyle(valueFont, theme.fontWeights.bold, theme.fonts.heading)}
              >
                {fmt(displayOf(s.value) * count)}
              </text>
              <text
                x={lx}
                y={ey + labelBlockH / 2 - nameFont * 0.2}
                textAnchor={s.right ? 'start' : 'end'}
                fill={theme.colors.textMuted}
                style={textStyle(nameFont)}
              >
                {s.label}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
};

export default PieChart;
