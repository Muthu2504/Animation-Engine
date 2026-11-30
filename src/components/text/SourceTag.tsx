import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon } from '../shared/Icon';

export const manifest: ComponentManifest = {
  name: 'source-tag',
  group: 'text',
  oneLine: 'Small citation label ("Source: WHO, 2024") with an icon',
  useWhen: 'a number, chart or claim on screen needs its source cited; quiet and small, never the focus',
  notIf: 'explaining a term → definition; a side remark → note; a quote with attribution → quote',
  slots: ['source', 'label? (default "Source")', 'detail?', 'icon?'],
  options: {
    variant: ['inline', 'corner', 'footnote'],
    corner: ['bottom-right', 'bottom-left', 'top-right'],
  },
  stagings: ['all-at-once', 'build-up'],
  cost: 0,
  recall: false,
};

export type SourceTagVariant = 'inline' | 'corner' | 'footnote';

export interface SourceTagProps extends LifecycleProps {
  /** e.g. "WHO, 2024" */
  source: string;
  label?: string;
  /** Optional second bit, e.g. a report title or URL (shown muted). */
  detail?: string;
  /** Lucide icon name. */
  icon?: string;
  variant?: SourceTagVariant;
  /** corner variant: which corner of the frame. */
  corner?: 'bottom-right' | 'bottom-left' | 'top-right';
}

const C = theme.colors;

export const SourceTag: React.FC<SourceTagProps> = ({
  source,
  label = 'Source',
  detail,
  icon = 'book-open',
  variant = 'inline',
  corner = 'bottom-right',
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const p = progressAt(frame, fps, startFrame, 'smooth');
  const out = 1 - exit;
  const iconSize = 22;

  const text = (
    <span style={{ whiteSpace: 'nowrap' }}>
      <span style={{ color: C.textMuted, fontWeight: theme.fontWeights.medium }}>{label}: </span>
      <span style={{ color: C.text, fontWeight: theme.fontWeights.semibold }}>{source}</span>
      {detail && <span style={{ color: C.textMuted }}> · {detail}</span>}
    </span>
  );

  const font: React.CSSProperties = {
    fontFamily: theme.fonts.body,
    fontSize: theme.fontSizes.caption,
    lineHeight: theme.lineHeights.snug,
  };

  if (variant === 'footnote') {
    const line = progressAt(frame, fps, startFrame, 'smooth');
    return (
      <div
        style={{
          position: 'absolute',
          left: theme.grid.marginX,
          right: theme.grid.marginX,
          bottom: theme.space(5),
          ...font,
          opacity: p * out,
          transform: `translateY(${(1 - p) * 10 + exit * 6}px)`,
        }}
      >
        <div style={{ height: 2, width: theme.space(20), backgroundColor: C.border, transform: `scaleX(${line})`, transformOrigin: 'left center', marginBottom: theme.space(1.5) }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: theme.space(1.5) }}>
          <Icon name={icon} size={iconSize - 2} color={C.textMuted} />
          {text}
        </div>
      </div>
    );
  }

  const pill = (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: theme.space(1.5),
        padding: `${theme.space(1)}px ${theme.space(2)}px`,
        borderRadius: theme.radius,
        backgroundColor: variant === 'corner' ? C.scrim : C.surface,
        border: `2px solid ${C.border}`,
        ...font,
      }}
    >
      <Icon name={icon} size={iconSize} color={C.primary} />
      {text}
    </div>
  );

  if (variant === 'corner') {
    const right = corner !== 'bottom-left';
    const top = corner === 'top-right';
    return (
      <div
        style={{
          position: 'absolute',
          [right ? 'right' : 'left']: theme.space(5),
          [top ? 'top' : 'bottom']: theme.space(5),
          opacity: p * out,
          transform: `translateX(${(1 - p) * (right ? 24 : -24)}px)`,
        }}
      >
        {pill}
      </div>
    );
  }

  return (
    <div style={{ display: 'inline-block', opacity: p * out, transform: `translateY(${(1 - p) * 12 + exit * 6}px)` }}>{pill}</div>
  );
};

export default SourceTag;
