import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { entranceStyle, lifecycle, linearAt, progressAt, staggerStart, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon } from '../shared/Icon';
import { cardStyle, easeOut, tabularNums, withAlpha } from './uiKit';

export const manifest: ComponentManifest = {
  name: 'key-value-list',
  group: 'ui',
  oneLine: 'A fact file: label–value rows revealing one by one with dotted leaders',
  useWhen: 'quick facts, a spec sheet, a profile, vital statistics — several named values about ONE thing',
  notIf: 'comparing two or more things across rows → comparison-table; bullet sentences → key-points',
  slots: ['rows[{label, value, icon?, highlight?}] (3–7)', 'title?', 'icon?'],
  options: { leaders: ['dots', 'line', 'none'], frame: ['card', 'bare'] },
  stagings: ['build-up', 'all-at-once', 'split-reveal'],
  cost: '1 per 2 rows',
  recall: true,
};

export interface KeyValueRow {
  label: string;
  value: string;
  /** Lucide icon, kebab-case. */
  icon?: string;
  highlight?: boolean;
}

export interface KeyValueListProps extends LifecycleProps {
  rows: KeyValueRow[];
  title?: string;
  /** Lucide icon next to the title. */
  icon?: string;
  width: number;
  leaders?: 'dots' | 'line' | 'none';
  /** Wrap in a card (default) or draw bare rows. */
  bare?: boolean;
  /** Delay between rows (frames). */
  staggerFrames?: number;
}

export const KeyValueList: React.FC<KeyValueListProps> = ({
  rows,
  title,
  icon,
  width,
  leaders = 'dots',
  bare = false,
  staggerFrames = 9,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame }, 'snappy');
  const sw = theme.strokeWidth;
  const rowsStart = startFrame + (title ? 12 : 4);
  const iconBox = theme.space(6);
  const anyIcon = rows.some((r) => r.icon);

  return (
    <div
      style={{
        ...(bare ? {} : cardStyle),
        boxSizing: 'border-box',
        width,
        padding: bare ? 0 : theme.space(5),
        display: 'flex',
        flexDirection: 'column',
        gap: theme.space(2.5),
        ...entranceStyle('rise', enter, exit),
      }}
    >
      {title && (
        <div style={{ display: 'flex', alignItems: 'center', gap: theme.space(2), paddingBottom: theme.space(2.5), borderBottom: `${sw / 2}px solid ${theme.colors.border}` }}>
          {icon && <Icon name={icon} size={theme.space(5)} color={theme.colors.primary} />}
          <div style={{ color: theme.colors.text, fontFamily: theme.fonts.heading, fontSize: theme.fontSizes.h3, fontWeight: theme.fontWeights.bold, lineHeight: theme.lineHeights.tight }}>
            {title}
          </div>
        </div>
      )}
      {rows.map((r, i) => {
        const at = staggerStart(rowsStart, i, staggerFrames);
        const p = progressAt(frame, fps, at, 'snappy');
        const lead = easeOut(linearAt(frame, at + 3, 12));
        const valueP = progressAt(frame, fps, at + 9, 'snappy');
        const accent = r.highlight ? theme.colors.primary : theme.colors.textMuted;
        return (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: theme.space(2) }}>
            {anyIcon && (
              <div
                style={{
                  width: iconBox,
                  height: iconBox,
                  flexShrink: 0,
                  borderRadius: theme.radius,
                  backgroundColor: withAlpha(accent, 0.14),
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transform: `scale(${progressAt(frame, fps, at, 'bouncy')})`,
                }}
              >
                {r.icon && <Icon name={r.icon} size={iconBox * 0.55} color={accent} />}
              </div>
            )}
            <div
              style={{
                color: theme.colors.textMuted,
                fontFamily: theme.fonts.body,
                fontSize: theme.fontSizes.label,
                fontWeight: theme.fontWeights.medium,
                lineHeight: theme.lineHeights.snug,
                whiteSpace: 'nowrap',
                opacity: Math.min(1, p * 1.5),
                transform: `translateX(${-(1 - p) * 24}px)`,
              }}
            >
              {r.label}
            </div>
            <div style={{ flex: 1, minWidth: theme.space(4), alignSelf: 'flex-end', paddingBottom: theme.fontSizes.label * 0.38 }}>
              {leaders !== 'none' && (
                <div
                  style={{
                    width: `${lead * 100}%`,
                    borderBottom: `${leaders === 'dots' ? sw : sw / 2}px ${leaders === 'dots' ? 'dotted' : 'solid'} ${theme.colors.border}`,
                  }}
                />
              )}
            </div>
            <div
              style={{
                ...tabularNums,
                color: r.highlight ? theme.colors.primary : theme.colors.text,
                fontFamily: theme.fonts.heading,
                fontSize: theme.fontSizes.body,
                fontWeight: theme.fontWeights.bold,
                lineHeight: theme.lineHeights.snug,
                whiteSpace: 'nowrap',
                opacity: Math.min(1, valueP * 1.5),
                transform: `translateX(${(1 - valueP) * 24}px)`,
              }}
            >
              {r.value}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default KeyValueList;
