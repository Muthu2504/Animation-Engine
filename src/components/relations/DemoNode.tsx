import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { entranceStyle, lifecycle, type LifecycleProps } from '../../motion/motion';
import { Icon } from '../shared/Icon';
import { toneColor, withAlpha, type Tone } from './geometry';

/**
 * Preview-only helper (no manifest): an icon + label card centred on (x, y),
 * used as the "things" that relation components connect.
 */
export interface DemoNodeProps extends LifecycleProps {
  x: number;
  y: number;
  icon: string;
  label: string;
  tone?: Tone;
  width?: number;
  height?: number;
  /** Stack icon above label (default) or place them side by side. */
  layout?: 'stack' | 'row';
}

export const DemoNode: React.FC<DemoNodeProps> = ({
  x,
  y,
  icon,
  label,
  tone = 'primary',
  width = 220,
  height,
  layout = 'stack',
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame }, 'snappy');
  const color = toneColor(tone);
  const h = height ?? (layout === 'stack' ? 168 : 96);
  if (frame < startFrame) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: x - width / 2,
        top: y - h / 2,
        width,
        height: h,
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: layout === 'stack' ? 'column' : 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: theme.space(layout === 'stack' ? 1.5 : 2),
        background: theme.colors.surface,
        border: `${theme.strokeWidth / 2}px solid ${theme.colors.border}`,
        borderRadius: theme.radius,
        boxShadow: theme.shadows.card,
        ...entranceStyle('pop', enter, exit),
      }}
    >
      <div
        style={{
          width: 72,
          height: 72,
          borderRadius: theme.radius,
          background: withAlpha(color, 0.16),
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <Icon name={icon} size={44} color={color} />
      </div>
      <div
        style={{
          fontFamily: theme.fonts.body,
          fontSize: theme.fontSizes.label,
          fontWeight: theme.fontWeights.semibold,
          color: theme.colors.text,
          whiteSpace: 'nowrap',
        }}
      >
        {label}
      </div>
    </div>
  );
};

export default DemoNode;
