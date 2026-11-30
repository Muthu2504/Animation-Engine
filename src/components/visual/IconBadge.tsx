import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon } from '../shared/Icon';
import { accentColor, withAlpha, type AccentName } from './helpers';

export const manifest: ComponentManifest = {
  name: 'icon-badge',
  group: 'visual',
  oneLine: 'An icon with a short label that pops in',
  useWhen: 'naming a thing simply: a concept, tool, step or category in one word or two',
  notIf: 'one subject deserves the whole screen → hero-visual; a real photo → media-frame',
  slots: ['icon', 'label?'],
  options: {
    shape: ['circle', 'rounded', 'none'],
    style: ['line', 'duotone'],
    color: ['primary', 'secondary'],
  },
  stagings: ['all-at-once', 'build-up', 'focus-and-fade', 'card-deck'],
  cost: 1,
  recall: true,
};

export type IconBadgeShape = 'circle' | 'rounded' | 'none';
export type IconBadgeStyle = 'line' | 'duotone';

export interface IconBadgeProps extends LifecycleProps {
  /** Lucide icon name, kebab-case ("sun", "shield-check"). */
  icon: string;
  label?: string;
  shape?: IconBadgeShape;
  style?: IconBadgeStyle;
  color?: AccentName;
  /** Size of the badge shape in px. The icon is ~half of it. */
  size?: number;
}

export const IconBadge: React.FC<IconBadgeProps> = ({
  icon,
  label,
  shape = 'circle',
  style = 'duotone',
  color = 'primary',
  size = 168,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const pop = progressAt(frame, fps, startFrame, 'bouncy');
  const iconIn = progressAt(frame, fps, startFrame + 4, 'bouncy');
  const labelIn = progressAt(frame, fps, startFrame + 8, 'smooth');
  const glowIn = progressAt(frame, fps, startFrame + 2, 'smooth');

  const accent = accentColor(color);
  const iconSize = Math.round(shape === 'none' ? size * 0.72 : size * 0.48);
  const borderRadius = shape === 'circle' ? '50%' : shape === 'rounded' ? theme.radius * 2.5 : 0;
  const duo = style === 'duotone';

  const shapeStyle: React.CSSProperties =
    shape === 'none'
      ? {}
      : duo
        ? {
            background: `linear-gradient(145deg, ${withAlpha(accent, 0.32)}, ${withAlpha(accent, 0.14)})`,
            border: `${theme.strokeWidth / 2}px solid ${withAlpha(accent, 0.45)}`,
            boxShadow: `${theme.shadows.card}, 0 0 ${size * 0.4}px ${withAlpha(accent, 0.28 * glowIn)}, inset 0 2px 0 ${withAlpha(theme.colors.text, 0.08)}`,
          }
        : {
            background: `linear-gradient(160deg, ${theme.colors.surfaceRaised}, ${theme.colors.surface})`,
            border: `${theme.strokeWidth}px solid ${accent}`,
            boxShadow: `${theme.shadows.card}, 0 0 ${size * 0.3}px ${withAlpha(accent, 0.22 * glowIn)}`,
          };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: theme.space(3),
        opacity: 1 - exit,
        transform: `translateY(${exit * 12}px) scale(${1 - exit * 0.05})`,
      }}
    >
      <div
        style={{
          position: 'relative',
          width: size,
          height: size,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius,
          opacity: Math.min(1, pop * 2.5),
          transform: `scale(${Math.max(0, pop)})`,
          ...shapeStyle,
        }}
      >
        {shape === 'none' && duo && (
          <div
            style={{
              position: 'absolute',
              width: size * 0.62,
              height: size * 0.62,
              left: size * 0.26,
              top: size * 0.24,
              borderRadius: '50%',
              background: withAlpha(accent, 0.3),
              filter: 'blur(2px)',
            }}
          />
        )}
        {shape === 'none' && (
          <div
            style={{
              position: 'absolute',
              inset: -size * 0.1,
              borderRadius: '50%',
              background: `radial-gradient(circle, ${withAlpha(accent, 0.22 * glowIn)}, transparent 65%)`,
            }}
          />
        )}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            opacity: Math.min(1, iconIn * 2),
            transform: `scale(${0.4 + 0.6 * iconIn}) rotate(${(1 - iconIn) * -18}deg)`,
          }}
        >
          <Icon name={icon} size={iconSize} color={duo && shape !== 'none' ? theme.colors.text : accent} />
          {duo && shape !== 'none' && (
            // Accent echo of the icon, offset for a two-tone look.
            <div style={{ position: 'absolute', inset: 0, transform: 'translate(4px, 4px)', opacity: 0.55, zIndex: -1 }}>
              <Icon name={icon} size={iconSize} color={accent} />
            </div>
          )}
        </div>
      </div>
      {label && (
        <div
          style={{
            fontFamily: theme.fonts.heading,
            fontSize: size >= 200 ? theme.fontSizes.body : theme.fontSizes.label,
            fontWeight: theme.fontWeights.semibold,
            color: theme.colors.text,
            textAlign: 'center',
            whiteSpace: 'nowrap',
            opacity: labelIn,
            transform: `translateY(${(1 - labelIn) * 16}px)`,
          }}
        >
          {label}
        </div>
      )}
    </div>
  );
};

export default IconBadge;
