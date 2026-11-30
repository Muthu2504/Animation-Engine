/**
 * The look of a diagram node, shared by the newer diagrams so they sit with decision-tree, swimlane and roadmap:
 *  - a node is TINTED by its category colour (`tone`): pale fill, tone border, tone icon;
 *  - the focused node turns solid primary (or its own tone) with a soft glow ring, everything else dims;
 *  - labels on lines are coloured pills; lines are grey and turn primary when focused;
 *  - one focus walk runs through the items by itself unless the caller drives `active` / `activeAt`.
 */
import React from 'react';
import { theme } from '../../theme/theme';
import { liveObject } from '../../theme/live';
import { Icon } from '../shared/Icon';
import { colorOf, detailText, hairline, mix, titleText, withAlpha, type ActiveProps } from '../diagrams/shared';

const c = theme.colors;

/** Category colour for item `i` (primary, secondary, positive, violet, teal, negative). */
export const toneOf = (i: number): string => colorOf(undefined, i);

export interface NodeBoxOptions {
  /** Category colour. Default primary. */
  tone?: string;
  /** What a focused node fills with. Default primary. */
  accent?: string;
  radius?: number;
}

/** Card chrome for a node. `w` is the 0→1 focus strength. */
export const nodeBox = (w = 0, o: NodeBoxOptions = {}): React.CSSProperties => {
  const tone = o.tone ?? c.primary;
  const accent = o.accent ?? c.primary;
  const rest = mix(c.surface, tone, 0.09);
  return {
    boxSizing: 'border-box',
    backgroundColor: mix(rest, accent, w),
    border: `${hairline()}px solid ${mix(mix(c.border, tone, 0.65), accent, w)}`,
    borderRadius: o.radius ?? theme.radius,
    boxShadow: `${theme.shadows.card}, 0 0 0 ${theme.space(1) * w}px ${withAlpha(accent, 0.28)}`,
    color: mix(c.text, theme.onFill(accent), w),
  };
};

/** A solid pill (pointer tags, branch tags). */
export const pillBox = (fill: string = c.primary): React.CSSProperties => ({
  boxSizing: 'border-box',
  backgroundColor: fill,
  color: theme.onFill(fill),
  borderRadius: 999,
  boxShadow: theme.shadows.card,
});

/** Icon + title (+ detail) laid out the way hub-spoke / swimlane nodes do it; colours follow the focus. */
export const NodeLabel: React.FC<{
  icon?: string;
  title: React.ReactNode;
  detail?: React.ReactNode;
  w?: number;
  tone?: string;
  accent?: string;
  center?: boolean;
  titleSize?: number;
}> = ({ icon, title, detail, w = 0, tone = c.primary, accent = c.primary, center, titleSize }) => {
  const on = theme.onFill(accent);
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: center ? 'center' : undefined, gap: theme.space(1.5), minWidth: 0 }}>
      {icon && <Icon name={icon} size={theme.space(4.5)} color={mix(tone, on, w)} style={{ flexShrink: 0 }} />}
      <div style={{ minWidth: 0, textAlign: center ? 'center' : undefined }}>
        <div style={{ ...titleText, lineHeight: theme.lineHeights.tight, color: mix(c.text, on, w), ...(titleSize ? { fontSize: titleSize } : {}) }}>{title}</div>
        {detail && <div style={{ ...detailText, marginTop: theme.space(0.5), color: mix(c.textMuted, on, w * 0.85) }}>{detail}</div>}
      </div>
    </div>
  );
};

/** Small primary pill used to name a pointer (i, head, top, lo…). */
export const pointerTag: React.CSSProperties = liveObject<React.CSSProperties>(() => ({
  ...pillBox(),
  fontFamily: theme.fonts.heading,
  fontSize: theme.fontSizes.caption,
  fontWeight: theme.fontWeights.semibold,
  lineHeight: theme.lineHeights.tight,
  padding: `${theme.space(0.5)}px ${theme.space(1.5)}px`,
  whiteSpace: 'nowrap',
}));

/** Colour of a connector: grey at rest, primary when focused. */
export const lineTone = (w: number): string => mix(c.muted, c.primary, w);

/** A label on a line (event, message, link): a small coloured pill like the Yes / No tags. Solid when focused. */
export const edgePill = (tone: string = c.primary, w = 0): React.CSSProperties => ({
  boxSizing: 'border-box',
  fontFamily: theme.fonts.heading,
  fontSize: theme.fontSizes.caption,
  fontWeight: theme.fontWeights.semibold,
  lineHeight: theme.lineHeights.tight,
  whiteSpace: 'nowrap',
  padding: `${theme.space(0.5)}px ${theme.space(1.25)}px`,
  borderRadius: theme.radius / 2,
  backgroundColor: mix(mix(c.surface, tone, 0.16), c.primary, w),
  border: `${hairline()}px solid ${mix(tone, c.primary, w)}`,
  color: mix(mix(c.text, tone, 0.35), theme.onFill(c.primary), w),
});

/**
 * Focus walk: when the caller gave neither `active` nor `activeAt`, move the focus through `count` items
 * one by one starting at `firstAt`, `per` frames apart. Pass the result to `useDiagram`.
 */
export const withWalk = <P extends ActiveProps & { startFrame?: number }>(p: P, count: number, firstAt: number, per = 30): P => {
  if (p.active !== undefined || (p.activeAt && p.activeAt.length > 0) || count < 1) return p;
  const base = p.startFrame ?? 0;
  return { ...p, activeAt: Array.from({ length: count }, (_, k) => ({ index: k, at: base + firstAt + k * per })) };
};

/**
 * A richer tile than `nodeBox`: a soft top-to-bottom tint, and when focused it turns into a solid gradient,
 * lifts, and throws a coloured glow. Use for cells, states and cards that are the main thing on screen.
 */
export const tileBox = (w = 0, o: NodeBoxOptions = {}): React.CSSProperties => {
  const tone = o.tone ?? c.primary;
  const accent = o.accent ?? c.primary;
  const accent2 = mix(accent, c.tertiary, 0.4);
  const top = mix(mix(c.surface, tone, 0.2), accent, w);
  const bottom = mix(mix(c.surface, tone, 0.06), accent2, w);
  return {
    boxSizing: 'border-box',
    backgroundImage: `linear-gradient(165deg, ${top}, ${bottom})`,
    border: `${hairline()}px solid ${mix(mix(c.border, tone, 0.7), accent, w)}`,
    borderRadius: o.radius ?? theme.radius,
    boxShadow: `${theme.shadows.card}, 0 ${theme.space(1.5) * w}px ${theme.space(3) * w}px ${withAlpha(accent, 0.35 * w)}, 0 0 0 ${theme.space(1) * w}px ${withAlpha(accent, 0.22)}`,
    color: mix(c.text, theme.onFill(accent), w),
    transform: `translateY(${-theme.space(1) * w}px)`,
  };
};

/** A glowing dot that rides along an SVG path (`d` is in the parent's coordinates). `t` runs 0→1. */
export const PathDot: React.FC<{ d: string; t: number; tone: string; size?: number; opacity?: number }> = ({ d, t, tone, size = theme.space(1.75), opacity = 1 }) => (
  <div
    style={{
      position: 'absolute',
      left: 0,
      top: 0,
      width: size,
      height: size,
      marginLeft: -size / 2,
      marginTop: -size / 2,
      borderRadius: '50%',
      backgroundColor: tone,
      boxShadow: `0 0 0 ${size * 0.55}px ${withAlpha(tone, 0.25)}`,
      offsetPath: `path('${d}')`,
      offsetDistance: `${Math.min(1, Math.max(0, t)) * 100}%`,
      offsetRotate: '0deg',
      opacity,
      pointerEvents: 'none',
    }}
  />
);

/**
 * A round icon badge in the same look as our cards: a soft tinted disc with an outline icon in the tone colour.
 * `strong` gives the accent badge instead (solid gradient, icon in the on-fill colour) for packets, pins and verdict marks.
 * `solid={false}` is the on-a-solid-tile variant (a ring; callers pass their own translucent fill).
 */
export const IconDisc: React.FC<{ icon?: string; size: number; tone?: string; solid?: boolean; strong?: boolean; style?: React.CSSProperties }> = ({ icon, size, tone = c.primary, solid = true, strong = false, style }) => (
  <div
    style={{
      flexShrink: 0,
      width: size,
      height: size,
      boxSizing: 'border-box',
      borderRadius: '50%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      ...(strong
        ? { backgroundImage: `linear-gradient(135deg, ${tone}, ${mix(tone, c.tertiary, 0.45)})`, boxShadow: `${theme.shadows.card}, 0 0 0 ${size * 0.1}px ${withAlpha(tone, 0.16)}` }
        : solid
          ? { backgroundColor: mix(c.surface, tone, 0.14) }
          : { backgroundColor: mix(c.surface, tone, 0.14), border: `${theme.strokeWidth}px solid ${tone}`, boxShadow: theme.shadows.card }),
      ...style,
    }}
  >
    {icon && <Icon name={icon} size={size * 0.5} color={strong ? theme.onFill(tone) : tone} />}
  </div>
);
