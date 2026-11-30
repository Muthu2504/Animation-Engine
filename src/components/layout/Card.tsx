import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { durations, easeAt, linearAt, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon } from '../shared/Icon';
import { accentColor, HAIRLINE, withAlpha, type AccentName } from './helpers';

export const manifest: ComponentManifest = {
  name: 'card',
  group: 'layout',
  oneLine: 'Standard container: a framed panel with an optional icon + title header',
  useWhen: 'content needs a frame to group it, lift it off the background, or sit beside other panels',
  notIf: 'one statement alone on screen → title-block; side remark → note',
  slots: ['children', 'title?', 'icon?'],
  options: {
    variant: ['surface', 'outlined', 'glass', 'accent-top', 'accent-left', 'elevated', 'ghost'],
    entrance: ['rise', 'pop', 'slide', 'flip', 'unfold'],
    padding: ['sm', 'md', 'lg'],
    color: ['primary', 'secondary', 'positive', 'negative', 'neutral'],
  },
  stagings: ['all-at-once', 'build-up', 'card-deck', 'carousel', 'focus-and-fade'],
  cost: 1,
  recall: true,
};

export type CardVariant = 'surface' | 'outlined' | 'glass' | 'accent-top' | 'accent-left' | 'elevated' | 'ghost';
export type CardEntrance = 'rise' | 'pop' | 'slide' | 'flip' | 'unfold';
export type CardPadding = 'sm' | 'md' | 'lg';

export interface CardProps extends LifecycleProps {
  children?: React.ReactNode;
  title?: string;
  /** Lucide icon name shown in the header. */
  icon?: string;
  variant?: CardVariant;
  entrance?: CardEntrance;
  padding?: CardPadding;
  color?: AccentName;
  /** Fixed size in px. Omit to size to the content / parent. */
  width?: number | string;
  height?: number | string;
  style?: React.CSSProperties;
}

const PADDING: Record<CardPadding, number> = { sm: theme.space(3), md: theme.space(4), lg: theme.space(6) };
const ACCENT_BAR = (): number => theme.strokeWidth * 2;
const C = theme.colors;

interface Plate {
  background: string;
  border: string;
  shadow?: string;
  blur?: boolean;
}

const plateOf = (variant: CardVariant, accent: string): Plate => {
  switch (variant) {
    case 'surface':
      return { background: C.surface, border: `${HAIRLINE()}px solid ${C.border}`, shadow: theme.shadows.card };
    case 'outlined':
      return { background: withAlpha(C.background, 0.4), border: `${theme.strokeWidth}px solid ${accent}` };
    case 'glass':
      return {
        // Dark tint under a light sheen: frosted, but text stays readable over bright shapes.
        background: `linear-gradient(135deg, ${withAlpha(C.text, 0.12)} 0%, ${withAlpha(C.text, 0.03)} 100%), ${withAlpha(C.surface, 0.55)}`,
        border: `${HAIRLINE()}px solid ${withAlpha(C.text, 0.22)}`,
        shadow: theme.shadows.card,
        blur: true,
      };
    case 'accent-top':
    case 'accent-left':
      return { background: C.surface, border: `${HAIRLINE()}px solid ${C.border}`, shadow: theme.shadows.card };
    case 'elevated':
      return { background: C.surfaceRaised, border: `${HAIRLINE()}px solid ${withAlpha(C.text, 0.1)}`, shadow: theme.shadows.raised };
    case 'ghost':
      return { background: withAlpha(C.surface, 0.35), border: `${HAIRLINE()}px dashed ${C.muted}` };
  }
};

export const Card: React.FC<CardProps> = ({
  children,
  title,
  icon,
  variant = 'surface',
  entrance = 'rise',
  padding = 'md',
  color = 'primary',
  width,
  height,
  style,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const accent = accentColor(color);
  const plate = plateOf(variant, accent);
  const pad = PADDING[padding];

  const p = progressAt(frame, fps, startFrame, entrance === 'pop' ? 'bouncy' : 'smooth');
  const x = exitFrame === undefined ? 0 : easeAt(frame, exitFrame, durations.exit);
  const out = 1 - x;
  // Opacity lives on the plate and the content (not the wrapper) so that the
  // glass variant's backdrop blur keeps working while the card animates.
  const fadeIn = linearAt(frame, startFrame, entrance === 'unfold' ? 6 : 10);
  const contentIn = entrance === 'unfold' ? linearAt(frame, startFrame + 8, 10) : fadeIn;
  const unfold = easeAt(frame, startFrame, durations.enter);

  let transform: string;
  switch (entrance) {
    case 'rise':
      transform = `translateY(${(1 - p) * 48 + x * 12}px)`;
      break;
    case 'pop':
      transform = `scale(${0.7 + 0.3 * p - x * 0.05})`;
      break;
    case 'slide':
      transform = `translateX(${-(1 - p) * 80}px) translateY(${x * 12}px)`;
      break;
    case 'flip':
      transform = `perspective(1400px) rotateY(${(1 - p) * -80}deg) translateY(${x * 12}px)`;
      break;
    case 'unfold':
      transform = `translateY(${x * 12}px)`;
      break;
  }
  const unfolding = entrance === 'unfold' && unfold < 1;
  const cut = (1 - unfold) * 100;
  // Negative insets on the other three sides keep the shadow visible.
  const plateClip = unfolding ? `inset(-80px -80px ${cut}% -80px)` : undefined;
  const clipPath = unfolding ? `inset(0 0 ${cut}% 0)` : undefined;

  // Accent bar grows once the card has mostly arrived.
  const barP = easeAt(frame, startFrame + 6, durations.enter);
  const hasHeader = Boolean(title || icon);
  const iconBox = theme.space(7);

  return (
    <div style={{ position: 'relative', width, height, transform, boxSizing: 'border-box', ...style }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: theme.radius,
          background: plate.background,
          border: plate.border,
          boxShadow: plate.shadow,
          boxSizing: 'border-box',
          opacity: fadeIn * out,
          clipPath: plateClip,
          overflow: 'hidden',
          ...(plate.blur ? { backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)' } : null),
        }}
      >
        {variant === 'accent-top' && (
          <div style={{ position: 'absolute', left: 0, top: 0, right: 0, height: ACCENT_BAR(), backgroundColor: accent, transform: `scaleX(${barP})`, transformOrigin: 'left center' }} />
        )}
        {variant === 'accent-left' && (
          <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: ACCENT_BAR(), backgroundColor: accent, transform: `scaleY(${barP})`, transformOrigin: 'center top' }} />
        )}
      </div>
      <div
        style={{
          position: 'relative',
          boxSizing: 'border-box',
          height: height === undefined ? undefined : '100%',
          padding: pad,
          paddingTop: variant === 'accent-top' ? pad + ACCENT_BAR() / 2 : pad,
          paddingLeft: variant === 'accent-left' ? pad + ACCENT_BAR() / 2 : pad,
          display: 'flex',
          flexDirection: 'column',
          gap: theme.space(2),
          opacity: contentIn * out,
          clipPath,
          color: C.text,
          fontFamily: theme.fonts.body,
          fontSize: theme.fontSizes.label,
          lineHeight: theme.lineHeights.normal,
        }}
      >
        {hasHeader && (
          <div style={{ display: 'flex', alignItems: 'center', gap: theme.space(2) }}>
            {icon && (
              <div
                style={{
                  flexShrink: 0,
                  width: iconBox,
                  height: iconBox,
                  borderRadius: theme.radius,
                  backgroundColor: withAlpha(accent, 0.16),
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name={icon} size={iconBox * 0.56} color={accent} />
              </div>
            )}
            {title && (
              <div
                style={{
                  fontFamily: theme.fonts.heading,
                  fontSize: theme.fontSizes.body,
                  fontWeight: theme.fontWeights.semibold,
                  lineHeight: theme.lineHeights.snug,
                  letterSpacing: theme.letterSpacing.tight,
                }}
              >
                {title}
              </div>
            )}
          </div>
        )}
        {children}
      </div>
    </div>
  );
};

export default Card;
