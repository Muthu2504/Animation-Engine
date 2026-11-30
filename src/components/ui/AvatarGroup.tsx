import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { lifecycle, progressAt, staggerStart, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { accentPalette, Avatar, clamp01, mixHex, withAlpha } from './uiKit';

export const manifest: ComponentManifest = {
  name: 'avatar-group',
  group: 'ui',
  oneLine: 'People as initials circles in a row, overlapping stack or grid, with some highlighted',
  useWhen: 'a team, a group of users, "3 out of 5 people", who is involved, a crowd with one singled out',
  notIf: 'large counts or exact ratios → unit-pictograph; one person with a quote → testimonial',
  slots: ['people[{name, color?}] (2–16)', 'highlight? (index or indexes)', 'caption?'],
  options: { layout: ['row', 'stack', 'grid'], names: ['off', 'on'], overflow: ['+N chip'] },
  stagings: ['all-at-once', 'build-up', 'focus-and-fade'],
  cost: 2,
  recall: true,
};

export interface AvatarPerson {
  name: string;
  color?: string;
}

export interface AvatarGroupProps extends LifecycleProps {
  people: AvatarPerson[];
  layout?: 'row' | 'stack' | 'grid';
  /** Index(es) to single out; the rest fade to neutral. */
  highlight?: number | number[];
  /** Frames after startFrame when the highlight happens. Default 34. */
  highlightAt?: number;
  highlightColor?: string;
  /** Show at most this many avatars, then a "+N" chip. */
  max?: number;
  /** Avatar diameter. */
  size?: number;
  /** Grid columns. Default 4. */
  columns?: number;
  /** Show first names under avatars (row and grid). */
  showNames?: boolean;
  /** Line under the group, e.g. "3 out of 5 people". */
  caption?: string;
}

export const AvatarGroup: React.FC<AvatarGroupProps> = ({
  people,
  layout = 'row',
  highlight,
  highlightAt = 34,
  highlightColor = theme.colors.primary,
  max,
  size = 104,
  columns = 4,
  showNames = false,
  caption,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const shown = max !== undefined && people.length > max ? people.slice(0, max) : people;
  const extra = people.length - shown.length;
  const hlSet = highlight === undefined ? [] : Array.isArray(highlight) ? highlight : [highlight];
  const hasHl = hlSet.length > 0;
  const hlFrame = startFrame + highlightAt;
  const sw = theme.strokeWidth;
  const isStack = layout === 'stack';
  const gap = isStack ? 0 : theme.space(3);
  const names = showNames && !isStack;

  const cells = shown.map((person, i) => {
    const p = progressAt(frame, fps, staggerStart(startFrame, i, 3), 'bouncy');
    const isHl = hlSet.includes(i);
    // Highlighted avatars light up one after another; the rest fade together.
    const order = hlSet.indexOf(i);
    const hlRaw = isHl ? progressAt(frame, fps, hlFrame + order * 4, 'bouncy') : 0;
    const hl = clamp01(hlRaw);
    const dim = hasHl && !isHl ? clamp01(progressAt(frame, fps, hlFrame, 'smooth')) * 0.9 : 0;
    const base = person.color ?? accentPalette[i % accentPalette.length];
    const color = mixHex(base, highlightColor, hl);
    return (
      <div
        key={i}
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: theme.space(1),
          marginLeft: isStack && i > 0 ? -size * 0.26 : 0,
          zIndex: isHl ? shown.length + 1 : i,
          position: 'relative',
          opacity: Math.min(1, p * 2),
          transform: `scale(${p * (1 + hlRaw * (isStack ? 0.12 : 0.06))}) translateY(${isStack ? -hlRaw * size * 0.14 : 0}px)`,
        }}
      >
        <div style={{ borderRadius: '50%', boxShadow: `0 0 0 ${hl * sw * 2}px ${withAlpha(highlightColor, 0.3)}` }}>
          <Avatar name={person.name} size={size} color={color} dim={dim} ring={isStack ? theme.colors.background : undefined} />
        </div>
        {names && (
          <div
            style={{
              maxWidth: size + gap,
              color: mixHex(theme.colors.textMuted, theme.colors.text, hl),
              opacity: 1 - dim * 0.5,
              fontFamily: theme.fonts.body,
              fontSize: theme.fontSizes.caption,
              fontWeight: isHl ? theme.fontWeights.bold : theme.fontWeights.medium,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {person.name.split(' ')[0]}
          </div>
        )}
      </div>
    );
  });

  if (extra > 0) {
    const p = progressAt(frame, fps, staggerStart(startFrame, shown.length, 3), 'bouncy');
    cells.push(
      <div
        key="extra"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: theme.space(1),
          marginLeft: isStack ? -size * 0.26 : 0,
          zIndex: shown.length,
          position: 'relative',
          opacity: Math.min(1, p * 2),
          transform: `scale(${p})`,
        }}
      >
        <Avatar name="" text={`+${extra}`} size={size} color={theme.colors.muted} ring={isStack ? theme.colors.background : undefined} />
        {names && <div style={{ fontSize: theme.fontSizes.caption, visibility: 'hidden' }}>more</div>}
      </div>,
    );
  }

  const captionP = progressAt(frame, fps, hasHl ? hlFrame + 6 : startFrame + 14, 'smooth');
  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: theme.space(3.5), opacity: 1 - exit }}>
      <div
        style={
          layout === 'grid'
            ? { display: 'grid', gridTemplateColumns: `repeat(${columns}, ${size}px)`, gap, justifyItems: 'center' }
            : { display: 'flex', gap, alignItems: 'flex-start', paddingTop: isStack ? size * 0.14 : 0 }
        }
      >
        {cells}
      </div>
      {caption && (
        <div
          style={{
            color: theme.colors.text,
            fontFamily: theme.fonts.heading,
            fontSize: theme.fontSizes.body,
            fontWeight: theme.fontWeights.semibold,
            textAlign: 'center',
            opacity: captionP,
            transform: `translateY(${(1 - captionP) * 16}px)`,
          }}
        >
          {caption}
        </div>
      )}
    </div>
  );
};

export default AvatarGroup;
