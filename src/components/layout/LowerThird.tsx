import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { accentColor, type AccentName } from './helpers';

export const manifest: ComponentManifest = {
  name: 'lower-third',
  group: 'layout',
  oneLine: 'Name / topic bar at the bottom-left: an accent bar grows, then title and subtitle slide out',
  useWhen: 'naming who or what is on screen, a source, a place or the current topic, without covering the scene',
  notIf: 'narration subtitles → caption-bar; a scene headline → title-block',
  slots: ['title', 'subtitle?'],
  options: {
    variant: ['bar', 'boxed', 'minimal', 'tag'],
    color: ['primary', 'secondary', 'positive', 'negative', 'neutral'],
  },
  stagings: ['all-at-once', 'hero-fullbleed', 'zoom-into'],
  cost: 1,
  recall: false,
};

export type LowerThirdVariant = 'bar' | 'boxed' | 'minimal' | 'tag';

export interface LowerThirdProps extends LifecycleProps {
  title: string;
  subtitle?: string;
  variant?: LowerThirdVariant;
  color?: AccentName;
  /** Pin to the bottom-left of the nearest positioned parent (default). False = flow inline. */
  anchored?: boolean;
}

const C = theme.colors;
const BAR = (): number => theme.strokeWidth * 2;
/** Fixed beats (frames) inside the entrance. */
const BAR_FRAMES = 8;
const TITLE_DELAY = 6;
const SUBTITLE_DELAY = 10;
const EXIT_TEXT = 8;
const EXIT_BAR_DELAY = 4;

/** Clips a child that slides in from one side, so it appears to come from behind an edge. */
const SlideOut: React.FC<{ p: number; from: 'left' | 'top' | 'bottom'; children: React.ReactNode; style?: React.CSSProperties }> = ({
  p,
  from,
  children,
  style,
}) => {
  const rest = (1 - p) * 100;
  const transform =
    from === 'left' ? `translateX(${-rest}%)` : from === 'top' ? `translateY(${-rest}%)` : `translateY(${rest}%)`;
  return (
    <div style={{ overflow: 'hidden', ...style }}>
      <div style={{ transform, opacity: p <= 0.001 ? 0 : 1 }}>{children}</div>
    </div>
  );
};

export const LowerThird: React.FC<LowerThirdProps> = ({
  title,
  subtitle,
  variant = 'bar',
  color = 'primary',
  anchored = true,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const accent = accentColor(color);

  const textOut = exitFrame === undefined ? 0 : easeAt(frame, exitFrame, EXIT_TEXT);
  const barOut = exitFrame === undefined ? 0 : easeAt(frame, exitFrame + EXIT_BAR_DELAY, EXIT_TEXT);
  const bar = easeAt(frame, startFrame, BAR_FRAMES) * (1 - barOut);
  const titleP = progressAt(frame, fps, startFrame + TITLE_DELAY) * (1 - textOut);
  const subP = progressAt(frame, fps, startFrame + SUBTITLE_DELAY) * (1 - textOut);

  const titleStyle: React.CSSProperties = {
    fontFamily: theme.fonts.heading,
    fontSize: theme.fontSizes.h3,
    fontWeight: theme.fontWeights.bold,
    lineHeight: theme.lineHeights.snug,
    letterSpacing: theme.letterSpacing.tight,
    color: C.text,
    whiteSpace: 'nowrap',
  };
  const subStyle: React.CSSProperties = {
    fontFamily: theme.fonts.body,
    fontSize: theme.fontSizes.label,
    fontWeight: theme.fontWeights.medium,
    lineHeight: theme.lineHeights.snug,
    color: C.textMuted,
    whiteSpace: 'nowrap',
  };
  const root: React.CSSProperties = anchored
    ? { position: 'absolute', left: theme.grid.marginX, bottom: theme.grid.marginY }
    : { position: 'relative' };

  if (variant === 'minimal') {
    return (
      <div style={{ ...root, display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-start' }}>
        <SlideOut p={titleP} from="bottom">
          <div style={{ ...titleStyle, fontSize: theme.fontSizes.body, fontWeight: theme.fontWeights.semibold, paddingBottom: theme.space(1) }}>{title}</div>
        </SlideOut>
        <div style={{ alignSelf: 'stretch', minWidth: theme.space(20), height: theme.strokeWidth, borderRadius: theme.radius, backgroundColor: accent, transform: `scaleX(${bar})`, transformOrigin: 'left center' }} />
        {subtitle && (
          <SlideOut p={subP} from="top">
            <div style={{ ...subStyle, fontFamily: theme.fonts.mono, fontSize: theme.fontSizes.caption, letterSpacing: theme.letterSpacing.wide, textTransform: 'uppercase', paddingTop: theme.space(1) }}>{subtitle}</div>
          </SlideOut>
        )}
      </div>
    );
  }

  if (variant === 'tag') {
    return (
      <div style={{ ...root, display: 'inline-flex', alignItems: 'stretch' }}>
        <div
          style={{
            position: 'relative',
            zIndex: 1,
            padding: `${theme.space(1.5)}px ${theme.space(3)}px`,
            borderRadius: theme.radius,
            backgroundColor: accent,
            boxShadow: theme.shadows.card,
            transform: `scaleX(${bar})`,
            transformOrigin: 'left center',
          }}
        >
          <div style={{ ...titleStyle, fontSize: theme.fontSizes.body, color: C.onAccent, opacity: titleP }}>{title}</div>
        </div>
        {subtitle && (
          <SlideOut p={subP} from="left" style={{ marginLeft: -theme.radius, display: 'flex' }}>
            <div
              style={{
                ...subStyle,
                height: '100%',
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'center',
                padding: `0 ${theme.space(3)}px 0 ${theme.space(3) + theme.radius}px`,
                borderRadius: `0 ${theme.radius}px ${theme.radius}px 0`,
                backgroundColor: C.surface,
                color: C.text,
              }}
            >
              {subtitle}
            </div>
          </SlideOut>
        )}
      </div>
    );
  }

  const boxed = variant === 'boxed';
  const text = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space(0.5) }}>
      <SlideOut p={boxed ? 1 : titleP} from="left">
        <div style={{ ...titleStyle, opacity: boxed ? titleP : 1 }}>{title}</div>
      </SlideOut>
      {subtitle && (
        <SlideOut p={boxed ? 1 : subP} from="left">
          <div style={{ ...subStyle, opacity: boxed ? subP : 1 }}>{subtitle}</div>
        </SlideOut>
      )}
    </div>
  );

  return (
    <div style={{ ...root, display: 'inline-flex', alignItems: 'stretch' }}>
      <div
        style={{
          flexShrink: 0,
          width: BAR(),
          borderRadius: boxed ? `${theme.radius}px 0 0 ${theme.radius}px` : theme.radius,
          backgroundColor: accent,
          transform: `scaleY(${bar})`,
          transformOrigin: 'center bottom',
        }}
      />
      {boxed ? (
        <SlideOut p={titleP} from="left">
          <div
            style={{
              padding: `${theme.space(2)}px ${theme.space(4)}px ${theme.space(2)}px ${theme.space(3)}px`,
              backgroundColor: C.surface,
              borderRadius: `0 ${theme.radius}px ${theme.radius}px 0`,
            }}
          >
            {text}
          </div>
        </SlideOut>
      ) : (
        <div style={{ paddingLeft: theme.space(2.5), paddingTop: theme.space(0.5), paddingBottom: theme.space(0.5) }}>{text}</div>
      )}
    </div>
  );
};

export default LowerThird;
