/**
 * Shared building blocks for the axis-based charts in the data group:
 * nice scales, gridlines, legends, label collision, rounded bar paths and a
 * point callout. Not a component (no manifest).
 *
 * Styling matches line-graph: dashed half-stroke gridlines in `border`,
 * caption-size muted tick labels, a full-stroke baseline, label-size x labels.
 */
import React from 'react';
import { theme } from '../../theme/theme';
import { liveArray, liveObject } from '../../theme/live';
import { formatNumber, tabularNums } from './numbers';

// ─── Colors ─────────────────────────────────────────────────────────────────

/** Categorical palette for multi-series charts — five clearly distinct theme colors. */
export const chartPalette: readonly string[] = liveArray(() => [
  theme.colors.primary,
  theme.colors.secondary,
  theme.colors.positive,
  theme.colors.textMuted,
  theme.colors.muted,
]);

export type ChartColor = 'primary' | 'secondary' | 'positive' | 'negative' | 'muted' | 'neutral';

export const chartColorToken: Record<ChartColor, string> = liveObject(() => ({
  primary: theme.colors.primary,
  secondary: theme.colors.secondary,
  positive: theme.colors.positive,
  negative: theme.colors.negative,
  muted: theme.colors.muted,
  neutral: theme.colors.textMuted,
}));

/** Color for series `i`, honoring an optional override token. */
export const seriesColorAt = (i: number, override?: ChartColor): string =>
  override ? chartColorToken[override] : chartPalette[i % chartPalette.length];

/** Relative luminance (0–1) of a #RRGGBB color. */
const luminance = (hex: string): number => {
  const h = hex.replace('#', '').slice(0, 6);
  const [r, g, b] = [0, 2, 4].map((o) => {
    const c = parseInt(h.slice(o, o + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Readable text color on top of a fill. */
export const inkOn = (fill: string): string => (luminance(fill) > 0.3 ? theme.colors.ink : theme.colors.onAccent);

// ─── Text ───────────────────────────────────────────────────────────────────

export const textStyle = (
  size: number,
  weight: number = theme.fontWeights.medium,
  family: string = theme.fonts.body,
): React.CSSProperties => ({ fontFamily: family, fontSize: size, fontWeight: weight, ...tabularNums });

/** Rough rendered width of words at `size`. */
export const textWidth = (s: string, size: number): number => s.length * size * 0.56;
/** Rough rendered width of a bold tabular number at `size`. */
export const numberWidth = (s: string, size: number): number => s.length * size * 0.62;

export const makeFormatter =
  (decimals: number, prefix = '', suffix = '') =>
  (v: number, signed = false): string => {
    const body = formatNumber(Math.abs(v), decimals);
    const isZero = Number(body.replace(/,/g, '')) === 0;
    const sign = isZero ? '' : v < 0 ? '−' : signed ? '+' : '';
    return `${sign}${prefix}${body}${suffix}`;
  };

// ─── Scales ─────────────────────────────────────────────────────────────────

export const niceStep = (range: number, ticks: number): number => {
  const raw = range / Math.max(1, ticks);
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const step = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
  return step * mag;
};

export interface NiceScale {
  min: number;
  max: number;
  step: number;
  ticks: number[];
}

/**
 * Rounded axis range covering [lo, hi]. Tries a few step counts around `count`
 * and keeps the tightest range (ties → fewer ticks) so the data fills the plot.
 */
export const niceScale = (lo: number, hi: number, count = 4, fixedMin?: number, fixedMax?: number): NiceScale => {
  let best: NiceScale | null = null;
  for (let c = Math.max(2, count - 1); c <= count + 2; c++) {
    const step = niceStep(hi - lo || Math.abs(hi) || 1, c);
    const min = fixedMin ?? Math.floor(lo / step + 1e-9) * step;
    let max = fixedMax ?? Math.ceil(hi / step - 1e-9) * step;
    if (max === min) max = min + step;
    const ticks: number[] = [];
    for (let t = min; t <= max + step * 0.001; t += step) ticks.push(Number(t.toFixed(6)));
    if (ticks.length > 8) continue;
    const span = max - min;
    if (!best || span < best.max - best.min - 1e-9 || (Math.abs(span - (best.max - best.min)) < 1e-9 && Math.abs(ticks.length - (count + 1)) < Math.abs(best.ticks.length - (count + 1)))) {
      best = { min, max, step, ticks };
    }
  }
  return best as NiceScale;
};

/** Width needed for the y tick labels. */
export const tickLabelWidth = (ticks: number[], fmt: (v: number) => string): number =>
  Math.max(...ticks.map((t) => numberWidth(fmt(t), theme.fontSizes.caption)));

// ─── Axes ───────────────────────────────────────────────────────────────────

/** Horizontal dashed gridlines with y tick labels on the left; skips the baseline tick. */
export const YGrid: React.FC<{
  ticks: number[];
  yAt: (v: number) => number;
  left: number;
  plotW: number;
  progress: number;
  fmt: (v: number) => string;
  /** Tick value drawn as the solid baseline instead of a dashed gridline. */
  baseline?: number;
}> = ({ ticks, yAt, left, plotW, progress, fmt, baseline }) => {
  const axisFont = theme.fontSizes.caption;
  return (
    <g opacity={progress}>
      {ticks.map((t) => {
        const y = yAt(t);
        return (
          <g key={`yt-${t}`}>
            {t !== baseline && (
              <line
                x1={left}
                x2={left + plotW * progress}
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
    </g>
  );
};

/** Vertical dashed gridlines with x tick labels under the plot (for numeric x axes). */
export const XGrid: React.FC<{
  ticks: number[];
  xAt: (v: number) => number;
  top: number;
  plotH: number;
  progress: number;
  fmt: (v: number) => string;
  skip?: number;
}> = ({ ticks, xAt, top, plotH, progress, fmt, skip }) => {
  const labelFont = theme.fontSizes.caption;
  return (
    <g opacity={progress}>
      {ticks.map((t) => {
        const x = xAt(t);
        return (
          <g key={`xt-${t}`}>
            {t !== skip && (
              <line
                x1={x}
                x2={x}
                y1={top + plotH}
                y2={top + plotH - plotH * progress}
                stroke={theme.colors.border}
                strokeWidth={theme.strokeWidth / 2}
                strokeDasharray={`${theme.strokeWidth} ${theme.strokeWidth * 3}`}
                strokeLinecap={theme.lineCap}
              />
            )}
            <text x={x} y={top + plotH + labelFont * 1.7} textAnchor="middle" fill={theme.colors.textMuted} style={textStyle(labelFont)}>
              {fmt(t)}
            </text>
          </g>
        );
      })}
    </g>
  );
};

/** Solid baseline across the plot. */
export const Baseline: React.FC<{ x: number; y: number; w: number; progress: number; vertical?: boolean }> = ({
  x,
  y,
  w,
  progress,
  vertical = false,
}) =>
  vertical ? (
    <line x1={x} x2={x} y1={y} y2={y + w * progress} stroke={theme.colors.border} strokeWidth={theme.strokeWidth} strokeLinecap={theme.lineCap} />
  ) : (
    <line x1={x} x2={x + w * progress} y1={y} y2={y} stroke={theme.colors.border} strokeWidth={theme.strokeWidth} strokeLinecap={theme.lineCap} />
  );

/** Axis title (e.g. "Height (cm)"). */
export const AxisTitle: React.FC<{ x: number; y: number; text: string; opacity: number; rotate?: boolean; anchor?: 'start' | 'middle' | 'end' }> = ({
  x,
  y,
  text,
  opacity,
  rotate = false,
  anchor = 'middle',
}) => (
  <text
    x={x}
    y={y}
    textAnchor={anchor}
    fill={theme.colors.textMuted}
    opacity={opacity}
    transform={rotate ? `rotate(-90 ${x} ${y})` : undefined}
    style={textStyle(theme.fontSizes.caption, theme.fontWeights.semibold)}
  >
    {text}
  </text>
);

// ─── Legend ─────────────────────────────────────────────────────────────────

export interface LegendItem {
  label: string;
  color: string;
}

/** Vertical room a top legend takes. */
export const LEGEND_H = theme.fontSizes.label * 2;

const legendEntryW = (label: string): number => theme.space(5) + label.length * theme.fontSizes.label * 0.5 + theme.space(6);

/** Estimated full width of a legend row. */
export const legendWidth = (items: LegendItem[]): number => items.reduce((s, it) => s + legendEntryW(it.label), 0) - theme.space(6);

/** One-row legend. `kind` line = short stroke (line charts), square = swatch (bars/areas). */
export const SvgLegend: React.FC<{
  items: LegendItem[];
  x: number;
  y?: number;
  kind?: 'line' | 'square';
  /** Per-item opacity (entrance × dimming). */
  opacityOf: (i: number) => number;
  /** Per-item emphasis (bold white text). */
  emphasized?: (i: number) => boolean;
}> = ({ items, x, y = 0, kind = 'square', opacityOf, emphasized }) => {
  const f = theme.fontSizes.label;
  const midY = y + f * 0.6;
  let cursor = x;
  return (
    <g>
      {items.map((it, i) => {
        const ex = cursor;
        cursor += legendEntryW(it.label);
        const emph = emphasized?.(i) ?? false;
        return (
          <g key={`lg-${it.label}-${i}`} opacity={opacityOf(i)}>
            {kind === 'line' ? (
              <rect x={ex} y={midY - theme.strokeWidth / 2} width={theme.space(4)} height={theme.strokeWidth} rx={theme.strokeWidth / 2} fill={it.color} />
            ) : (
              <rect x={ex + theme.space(0.5)} y={midY - theme.space(1.5)} width={theme.space(3)} height={theme.space(3)} rx={theme.radius / 3} fill={it.color} />
            )}
            <text
              x={ex + theme.space(5)}
              y={midY + f * 0.35}
              fill={emph ? theme.colors.text : theme.colors.textMuted}
              style={{ ...textStyle(f, emph ? theme.fontWeights.semibold : theme.fontWeights.medium), fontVariantNumeric: 'normal' }}
            >
              {it.label}
            </text>
          </g>
        );
      })}
    </g>
  );
};

// ─── Label collision ────────────────────────────────────────────────────────

/**
 * Spread label centers so neighbours sit at least `gap` apart, staying inside
 * [lo, hi]. Returns positions in the input order.
 */
export const spreadLabels = (ys: number[], gap: number, lo: number, hi: number): number[] => {
  const order = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
  const out = order.map((o) => o.y);
  for (let k = 0; k < out.length; k++) {
    out[k] = Math.max(out[k], lo, k > 0 ? out[k - 1] + gap : -Infinity);
  }
  for (let k = out.length - 1; k >= 0; k--) {
    out[k] = Math.min(out[k], hi, k < out.length - 1 ? out[k + 1] - gap : Infinity);
  }
  const res = new Array<number>(ys.length);
  order.forEach((o, k) => {
    res[o.i] = out[k];
  });
  return res;
};

// ─── Shapes ─────────────────────────────────────────────────────────────────

/** Rect path with individually rounded corners [tl, tr, br, bl]. */
export const roundedRectPath = (x: number, y: number, w: number, h: number, r: [number, number, number, number]): string => {
  if (w <= 0 || h <= 0) return '';
  const lim = (v: number): number => Math.max(0, Math.min(v, w / 2, h / 2));
  const [tl, tr, br, bl] = r.map(lim);
  return [
    `M${x + tl},${y}`,
    `L${x + w - tr},${y}`,
    tr ? `A${tr},${tr} 0 0 1 ${x + w},${y + tr}` : '',
    `L${x + w},${y + h - br}`,
    br ? `A${br},${br} 0 0 1 ${x + w - br},${y + h}` : '',
    `L${x + bl},${y + h}`,
    bl ? `A${bl},${bl} 0 0 1 ${x},${y + h - bl}` : '',
    `L${x},${y + tl}`,
    tl ? `A${tl},${tl} 0 0 1 ${x + tl},${y}` : '',
    'Z',
  ].join(' ');
};

// ─── Callout ────────────────────────────────────────────────────────────────

/** Size of a point callout card. */
export const calloutSize = (valueText: string, label: string): { w: number; h: number } => ({
  w: Math.max(numberWidth(valueText, theme.fontSizes.body), textWidth(label, theme.fontSizes.caption)) + theme.space(4),
  h: theme.space(11),
});

/** Card with a bold value and a caption, matching line-graph's mark callout. */
export const Callout: React.FC<{ x: number; y: number; valueText: string; label: string; progress: number; accent?: string }> = ({
  x,
  y,
  valueText,
  label,
  progress,
  accent = theme.colors.text,
}) => {
  const { w, h } = calloutSize(valueText, label);
  return (
    <g opacity={Math.min(1, progress * 2)} transform={`translate(0 ${(1 - Math.min(1, progress)) * 16})`}>
      <rect x={x} y={y} width={w} height={h} rx={theme.radius} fill={theme.colors.surfaceRaised} />
      <text x={x + theme.space(2)} y={y + theme.space(5)} fill={accent} style={textStyle(theme.fontSizes.body, theme.fontWeights.bold)}>
        {valueText}
      </text>
      <text x={x + theme.space(2)} y={y + theme.space(9)} fill={theme.colors.textMuted} style={textStyle(theme.fontSizes.caption)}>
        {label}
      </text>
    </g>
  );
};

/** Root style every chart svg uses: exit = fade + slight drop. */
export const chartRootStyle = (exit: number): React.CSSProperties => ({
  overflow: 'visible',
  opacity: 1 - exit,
  transform: `translateY(${exit * 12}px)`,
});

/** Show every n-th category label so labels never crowd. */
export const labelStride = (labels: string[], slotW: number, size: number = theme.fontSizes.label): number => {
  const longest = Math.max(...labels.map((l) => textWidth(l, size)));
  return Math.max(1, Math.ceil((longest + theme.space(3)) / Math.max(1, slotW)));
};
