import React from 'react';
import { interpolateColors, useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { lifecycle, linearAt, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon } from '../shared/Icon';
import { tabularNums } from './numbers';

export const manifest: ComponentManifest = {
  name: 'unit-pictograph',
  group: 'data',
  oneLine: 'A grid of 10 or 100 icons with some filled in — "3 in 10 people"',
  useWhen: 'making a share feel human, for kids and general audiences',
  notIf: 'precise values or several categories → donut-ring or bar-chart',
  slots: ['filled', 'total (10 | 100)', 'icon?', 'label?'],
  options: { total: ['10', '100'], fillOrder: ['in-order', 'scattered'], headline: ['on', 'off'], layout: ['stacked', 'side'] },
  stagings: ['all-at-once', 'build-up', 'hero-fullbleed'],
  cost: 3,
  recall: true,
};

export interface UnitPictographProps extends LifecycleProps {
  /** How many icons are filled. */
  filled: number;
  total?: 10 | 100;
  /** Lucide icon name (kebab-case). Default "user". */
  icon?: string;
  /** Text after "N in total", e.g. "people lack safe drinking water". */
  label?: string;
  /** Show the "N in 10" headline above the grid. */
  headline?: boolean;
  fillOrder?: 'in-order' | 'scattered';
  /** Headline above the grid (stacked) or to its left (side). Default: side for 100, stacked for 10. */
  layout?: 'stacked' | 'side';
  /** Width available for the icon grid (not counting a side headline). */
  width: number;
  /** Max height available for the icon grid (default: fit width). */
  height?: number;
}

/** Fixed fill phase length (frames) regardless of how many icons fill. */
const FILL_FRAMES = 40;
const APPEAR_FRAMES = 18;

/** Deterministic scatter order: spread picks evenly using a stride coprime to total. */
const scatterOrder = (total: number): number[] => {
  const stride = total === 100 ? 37 : 3;
  return Array.from({ length: total }, (_, i) => (i * stride + 7) % total);
};

export const UnitPictograph: React.FC<UnitPictographProps> = ({
  filled,
  total = 10,
  icon = 'user',
  label,
  headline = true,
  fillOrder = 'in-order',
  layout,
  width,
  height,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });

  const cols = total === 100 ? 10 : 5;
  const rows = total / cols;
  const cell = Math.min(width / cols, height === undefined ? Infinity : height / rows);
  const iconSize = cell * 0.78;
  const n = Math.max(0, Math.min(total, Math.round(filled)));

  const order = fillOrder === 'scattered' ? scatterOrder(total) : Array.from({ length: total }, (_, i) => i);
  const rankOf = new Map(order.map((idx, rank) => [idx, rank] as const));

  const headStart = startFrame;
  const gridStart = startFrame + (headline ? 8 : 0);
  const fillStart = gridStart + APPEAR_FRAMES + 4;
  const perIcon = n > 0 ? Math.min(6, FILL_FRAMES / n) : 0;
  const filledSoFar = n === 0 ? 0 : Math.min(n, Math.max(0, Math.floor((frame - fillStart) / perIcon) + 1));

  const headP = progressAt(frame, fps, headStart);
  const side = (layout ?? (total === 100 ? 'side' : 'stacked')) === 'side';
  const headWidth = side ? theme.grid.spanWidth(4) : width;

  return (
    <div
      style={{
        display: 'inline-flex',
        flexDirection: side ? 'row' : 'column',
        alignItems: side ? 'center' : 'flex-start',
        gap: side ? theme.space(10) : theme.space(4),
        opacity: 1 - exit,
        transform: `translateY(${exit * 12}px)`,
        fontFamily: theme.fonts.heading,
      }}
    >
      {headline && (
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            flexWrap: 'wrap',
            columnGap: theme.space(2),
            width: side ? headWidth : undefined,
            maxWidth: headWidth,
            opacity: headP,
            transform: `translateY(${(1 - headP) * 24}px)`,
          }}
        >
          <span
            style={{
              color: theme.colors.primary,
              fontSize: side ? theme.fontSizes.display : theme.fontSizes.h1,
              fontWeight: theme.fontWeights.bold,
              lineHeight: 1,
              ...tabularNums,
            }}
          >
            {filledSoFar}
          </span>
          <span style={{ color: theme.colors.text, fontSize: theme.fontSizes.h2, fontWeight: theme.fontWeights.bold, lineHeight: 1 }}>
            in {total}
          </span>
          {label && (
            <span
              style={{
                flexBasis: '100%',
                marginTop: theme.space(2),
                color: theme.colors.textMuted,
                fontFamily: theme.fonts.body,
                fontSize: theme.fontSizes.body,
                fontWeight: theme.fontWeights.medium,
                lineHeight: theme.lineHeights.snug,
              }}
            >
              {label}
            </span>
          )}
        </div>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, ${cell}px)`, gridAutoRows: cell, width: cell * cols }}>
        {Array.from({ length: total }, (_, idx) => {
          const r = Math.floor(idx / cols);
          const c = idx % cols;
          // Appear as a diagonal wave.
          const appearAt = gridStart + ((r + c) / (rows + cols - 2 || 1)) * APPEAR_FRAMES;
          const a = linearAt(frame, appearAt, 8);
          const rank = rankOf.get(idx) ?? idx;
          const isFilled = rank < n;
          const fillAt = fillStart + rank * perIcon;
          const f = isFilled ? linearAt(frame, fillAt, 6) : 0;
          const pop = isFilled ? progressAt(frame, fps, fillAt, 'bouncy') : 0;
          const bump = isFilled ? 1 + 0.18 * Math.sin(Math.min(1, pop) * Math.PI) : 1;
          const color = interpolateColors(f, [0, 1], [theme.colors.muted, theme.colors.primary]);
          return (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: a,
                transform: `scale(${(0.6 + 0.4 * a) * bump})`,
              }}
            >
              <Icon name={icon} size={iconSize} color={color} fill={f > 0 ? color : 'none'} fillOpacity={f} />
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default UnitPictograph;
