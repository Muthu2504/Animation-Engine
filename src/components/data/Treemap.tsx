import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { countProgress, decimalsOf, withAlpha } from './numbers';
import { chartRootStyle, inkOn, LEGEND_H, makeFormatter, numberWidth, seriesColorAt, SvgLegend, textStyle, textWidth } from './chartKit';
import { groupsOf } from './ScatterPlot';

export const manifest: ComponentManifest = {
  name: 'treemap',
  group: 'data',
  oneLine: 'Rectangles sized by value, filling a box — biggest pops in first',
  useWhen: 'many parts of one whole (6–20), especially in groups (e.g. budget breakdown, population by country)',
  notIf: '2–6 parts → pie-chart or donut-ring; exact comparison → bar-chart',
  slots: ['data[{label, value, group?}]', 'prefix?', 'suffix?'],
  options: { colorBy: ['group', 'single'], percent: ['on', 'off'] },
  stagings: ['all-at-once', 'build-up', 'hero-fullbleed'],
  cost: '3 (+1 over 12 tiles)',
  recall: true,
};

export interface TreemapDatum {
  label: string;
  value: number;
  /** Tiles in the same group share a color; groups get a legend. */
  group?: string;
}

export interface TreemapProps extends LifecycleProps {
  data: TreemapDatum[];
  width: number;
  height: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  /** Show each tile's share of the total instead of its value. */
  percent?: boolean;
  legend?: boolean;
  staggerFrames?: number;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Squarified treemap (Bruls, Huizing, van Wijk). `areas` must be sorted descending and sum to rect area. */
export const squarify = (areas: number[], rect: Rect): Rect[] => {
  const out: Rect[] = [];
  let { x, y, w, h } = rect;
  let i = 0;
  const worst = (row: number[], side: number): number => {
    const sum = row.reduce((a, b) => a + b, 0);
    const mx = Math.max(...row);
    const mn = Math.min(...row);
    const s2 = side * side;
    const sum2 = sum * sum;
    return Math.max((s2 * mx) / sum2, sum2 / (s2 * mn));
  };
  while (i < areas.length) {
    const side = Math.min(w, h);
    const row: number[] = [areas[i]];
    i++;
    while (i < areas.length && worst([...row, areas[i]], side) <= worst(row, side)) {
      row.push(areas[i]);
      i++;
    }
    const sum = row.reduce((a, b) => a + b, 0);
    if (w >= h) {
      // Lay the row as a column on the left.
      const cw = h > 0 ? sum / h : 0;
      let cy = y;
      for (const a of row) {
        const ch = cw > 0 ? a / cw : 0;
        out.push({ x, y: cy, w: cw, h: ch });
        cy += ch;
      }
      x += cw;
      w -= cw;
    } else {
      const rh = w > 0 ? sum / w : 0;
      let cx = x;
      for (const a of row) {
        const rw = rh > 0 ? a / rh : 0;
        out.push({ x: cx, y, w: rw, h: rh });
        cx += rw;
      }
      y += rh;
      h -= rh;
    }
  }
  return out;
};

export const Treemap: React.FC<TreemapProps> = ({
  data,
  width,
  height,
  prefix = '',
  suffix = '',
  decimals,
  percent = false,
  legend,
  staggerFrames,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const items = data.filter((d) => d.value > 0).sort((a, b) => b.value - a.value);
  const n = items.length;
  if (n === 0) return null;

  const groups = groupsOf(items);
  const showLegend = legend ?? groups.length > 1;
  const total = items.reduce((s, d) => s + d.value, 0);
  const dec = decimals ?? (percent ? 0 : Math.max(...items.map((d) => decimalsOf(d.value))));
  const fmt = percent ? makeFormatter(dec, '', '%') : makeFormatter(dec, prefix, suffix);
  const shown = (d: TreemapDatum): number => (percent ? (d.value / total) * 100 : d.value);

  const legendH = showLegend ? LEGEND_H + theme.space(2) : 0;
  const box: Rect = { x: 0, y: legendH, w: width, h: Math.max(1, height - legendH) };
  const rects = squarify(
    items.map((d) => (d.value / total) * box.w * box.h),
    box,
  );

  const colorOf = (d: TreemapDatum, rank: number): string =>
    d.group !== undefined && groups.length > 0
      ? seriesColorAt(groups.indexOf(d.group))
      : withAlpha(theme.colors.primary, 1 - 0.55 * (rank / Math.max(1, n - 1)));

  const stagger = staggerFrames ?? Math.min(5, 45 / n);
  const gap = theme.space(0.75);
  const pad = theme.space(2);
  const labelFont = theme.fontSizes.label;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={chartRootStyle(exit)}>
      {showLegend && (
        <SvgLegend
          items={groups.map((g, k) => ({ label: g, color: seriesColorAt(k) }))}
          x={0}
          opacityOf={(k) => Math.min(1, progressAt(frame, fps, startFrame + k * 4, 'snappy')) * enter}
        />
      )}
      {items.map((d, i) => {
        const r = rects[i];
        const at = startFrame + 6 + i * stagger;
        const p = progressAt(frame, fps, at, 'snappy');
        const pc = Math.max(0, p);
        const x = r.x + gap / 2;
        const y = r.y + gap / 2;
        const w = Math.max(0, r.w - gap);
        const h = Math.max(0, r.h - gap);
        const color = colorOf(d, i);
        const ink = inkOn(color.slice(0, 7));
        const finalText = fmt(shown(d));
        // Big tiles: value on top in body size, label below. Medium: smaller value.
        const valueFont =
          w > theme.space(40) && h > theme.space(30) ? theme.fontSizes.h2 : w > theme.space(22) && h > theme.space(14) ? theme.fontSizes.h3 : theme.fontSizes.label;
        const labelFits = w > textWidth(d.label, labelFont) + pad * 2 && h > valueFont + labelFont + pad * 2.5;
        const valueFits = w > numberWidth(finalText, valueFont) + pad * 2 && h > valueFont + pad * 1.5;
        const textP = Math.max(0, Math.min(1, (pc - 0.6) * 3));
        const count = countProgress(frame, at, 30);
        return (
          <g key={`t-${d.label}-${i}`} transform={`translate(${x + w / 2} ${y + h / 2}) scale(${0.6 + 0.4 * pc})`} opacity={Math.min(1, pc * 2)}>
            <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={theme.radius} fill={color} />
            {!(valueFits && labelFits) && w > textWidth(d.label, theme.fontSizes.caption) + pad * 1.2 && h > theme.fontSizes.caption + pad * 1.5 && (
              <g opacity={textP} style={textStyle(theme.fontSizes.caption, theme.fontWeights.semibold)}>
                <text x={-w / 2 + pad * 0.75} y={-h / 2 + pad * 0.75 + theme.fontSizes.caption * 0.8} fill={ink}>
                  {d.label}
                </text>
                {h > theme.fontSizes.caption * 2.4 + pad * 1.5 && (
                  <text x={-w / 2 + pad * 0.75} y={-h / 2 + pad * 0.75 + theme.fontSizes.caption * 2} fill={ink} opacity={0.85}>
                    {fmt(shown(d) * count)}
                  </text>
                )}
              </g>
            )}
            {valueFits && labelFits && (
              <g opacity={textP}>
                <text x={-w / 2 + pad} y={-h / 2 + pad + valueFont * 0.8} fill={ink} style={textStyle(valueFont, theme.fontWeights.bold, theme.fonts.heading)}>
                  {fmt(shown(d) * count)}
                </text>
                {labelFits && (
                  <text
                    x={-w / 2 + pad}
                    y={-h / 2 + pad + valueFont + labelFont * 1.05}
                    fill={ink}
                    opacity={0.85}
                    style={textStyle(labelFont, theme.fontWeights.semibold)}
                  >
                    {d.label}
                  </text>
                )}
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
};

export default Treemap;
