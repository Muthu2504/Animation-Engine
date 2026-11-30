import React from 'react';
import { theme } from '../../theme/theme';
import { linearAt, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon, type IconName } from '../shared/Icon';
import { colorOf, DiagramBox, hairline, mix, riseAt, titleText, useDiagram, withAlpha, type ActiveProps, type DiagramColor } from './shared';
import { inkOn, textWidth } from './paths';

export const manifest: ComponentManifest = {
  name: 'tier-list',
  group: 'diagram',
  oneLine: 'Ranked rows (S/A/B/C/D) with icon chips dropping into their tier one by one',
  useWhen: 'ranking options into quality bands: best to worst choices, ratings of tools, foods, energy sources (4–15 items)',
  notIf: 'an exact numeric ranking → bar chart; two axes of comparison → matrix-2x2; just good vs bad → before-after',
  slots: ['items[{label, tier (index or label), icon?}]', 'tiers?[{label, color?}]', 'active? (item index)', 'activeAt?[{index, at}]'],
  options: { color: ['primary', 'secondary', 'positive', 'negative', 'violet', 'teal', 'muted'] },
  stagings: ['build-up', 'focus-and-fade'],
  cost: 4,
  recall: true,
};

export interface TierRow {
  label: string;
  color?: DiagramColor;
}

export interface TierItem {
  label: string;
  /** Tier index (0 = top) or tier label ("S"). */
  tier: number | string;
  icon?: IconName;
}

export interface TierListProps extends LifecycleProps, ActiveProps {
  /** Dropped in this order. */
  items: TierItem[];
  width: number;
  height: number;
  /** Default S / A / B / C / D. */
  tiers?: TierRow[];
  /** Frames between one item dropping and the next. */
  stagger?: number;
}

const c = theme.colors;

export const defaultTiers: TierRow[] = [
  { label: 'S', color: 'secondary' },
  { label: 'A', color: 'violet' },
  { label: 'B', color: 'primary' },
  { label: 'C', color: 'teal' },
  { label: 'D', color: 'muted' },
];

export const TierList: React.FC<TierListProps> = ({ items, width, height, tiers = defaultTiers, stagger = 10, ...rest }) => {
  const { frame, fps, exit, act, start } = useDiagram(rest);
  const n = tiers.length;
  if (n === 0) return null;

  const gap = theme.space(1);
  const rowH = (height - gap * (n - 1)) / n;
  const tierW = Math.min(rowH * 1.15, theme.space(16));
  const laneX = tierW + gap;
  const laneW = width - laneX;
  const pad = theme.space(1.5);
  const chipGap = theme.space(2.5);

  const tierOf = (it: TierItem): number => {
    if (typeof it.tier === 'number') return Math.min(n - 1, Math.max(0, it.tier));
    const k = tiers.findIndex((t) => t.label.toLowerCase() === String(it.tier).toLowerCase());
    return k < 0 ? n - 1 : k;
  };
  const slotInTier = items.map((it, i) => items.slice(0, i).filter((o) => tierOf(o) === tierOf(it)).length);
  const perTier = tiers.map((_t, k) => items.filter((it) => tierOf(it) === k).length);
  const maxPer = Math.max(1, ...perTier);
  const chipH = Math.min(rowH - pad * 2, theme.space(10));
  const font = chipH < theme.space(7) ? theme.fontSizes.caption : theme.fontSizes.label;
  const iconSize = Math.round(font * 1.3);
  const natural = Math.max(...items.map((it) => textWidth(it.label, font) + (it.icon ? iconSize + theme.space(1) : 0) + theme.space(4)));
  const chipW = Math.min(natural, theme.space(34), (laneW - pad * 2 - chipGap * (maxPer - 1)) / maxPer);

  const rowAt = (k: number): number => start + k * 4;
  const itemAt = (i: number): number => start + n * 4 + 8 + i * stagger;
  const tierColor = (k: number): string => colorOf(tiers[k].color, k);

  return (
    <DiagramBox width={width} height={height} exit={exit}>
      {tiers.map((t, k) => {
        const r = riseAt(frame, fps, rowAt(k));
        const color = tierColor(k);
        const y = k * (rowH + gap);
        return (
          <div key={k} style={{ opacity: r.opacity, transform: `translateX(${-r.shift * 60}px)` }}>
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: y,
                width: tierW,
                height: rowH,
                borderRadius: theme.radius,
                backgroundColor: color,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: inkOn(color),
                fontFamily: theme.fonts.heading,
                fontSize: Math.min(theme.fontSizes.h2, rowH * 0.5, (tierW / Math.max(1, t.label.length)) * 1.2),
                fontWeight: theme.fontWeights.bold,
                lineHeight: 1,
              }}
            >
              {t.label}
            </div>
            <div
              style={{
                position: 'absolute',
                left: laneX,
                top: y,
                width: laneW,
                height: rowH,
                boxSizing: 'border-box',
                borderRadius: theme.radius,
                backgroundColor: c.surface,
                border: `${hairline()}px solid ${withAlpha(color, 0.35)}`,
              }}
            />
          </div>
        );
      })}

      {items.map((it, i) => {
        const k = tierOf(it);
        const p = progressAt(frame, fps, itemAt(i), 'bouncy');
        const o = linearAt(frame, itemAt(i), 5);
        const w = act.weight(i);
        const color = tierColor(k);
        const x = laneX + pad + slotInTier[i] * (chipW + chipGap);
        const y = k * (rowH + gap) + (rowH - chipH) / 2;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x,
              top: y,
              width: chipW,
              height: chipH,
              boxSizing: 'border-box',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: theme.space(1),
              padding: `0 ${theme.space(1.5)}px`,
              borderRadius: theme.radius,
              backgroundColor: mix(c.surfaceRaised, c.primary, w),
              border: `${hairline()}px solid ${mix(mix(c.border, color, 0.6), c.onAccent, w)}`,
              boxShadow: `${theme.shadows.card}, 0 0 0 ${theme.space(0.75) * w}px ${withAlpha(c.primary, 0.3)}`,
              opacity: o * act.dim(i),
              transform: `translateY(${(1 - p) * -rowH * 0.9}px) scale(${1 + 0.04 * w})`,
              zIndex: w > 0 ? 2 : 1,
            }}
          >
            {it.icon && <Icon name={it.icon} size={iconSize} color={mix(color, c.onAccent, w)} style={{ flexShrink: 0 }} />}
            <span
              style={{
                ...titleText,
                fontSize: font,
                lineHeight: theme.lineHeights.tight,
                color: mix(c.text, c.onAccent, w),
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {it.label}
            </span>
          </div>
        );
      })}
    </DiagramBox>
  );
};

export default TierList;
