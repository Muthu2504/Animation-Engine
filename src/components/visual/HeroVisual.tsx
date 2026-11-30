import React from 'react';
import { AbsoluteFill, Img, useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon } from '../shared/Icon';
import { accentColor, kenBurnsTransform, withAlpha, type AccentName, type KenBurnsMove } from './helpers';

export const manifest: ComponentManifest = {
  name: 'hero-visual',
  group: 'visual',
  oneLine: 'One huge icon or image fills the screen, with a small caption',
  useWhen: 'one subject deserves the whole screen: introducing the topic, a key object, a turning point',
  notIf: 'several things side by side → icon-badge row; a real photo with a frame → media-frame',
  slots: ['icon | src', 'caption?', 'kicker?'],
  options: {
    layout: ['full-bleed', 'framed'],
    kenBurns: ['zoom-in', 'zoom-out', 'pan-left', 'pan-right', 'none'],
    color: ['primary', 'secondary'],
  },
  stagings: ['hero-fullbleed', 'zoom-into', 'big-type'],
  cost: '2–3',
  recall: true,
};

export interface HeroVisualProps extends LifecycleProps {
  /** Lucide icon name. Ignored when `src` is given. */
  icon?: string;
  /** Image URL / staticFile() path. Shown cover-fit instead of the icon. */
  src?: string;
  caption?: string;
  /** Small uppercase line above the caption. */
  kicker?: string;
  layout?: 'full-bleed' | 'framed';
  kenBurns?: KenBurnsMove;
  color?: AccentName;
}

const { width: W, height: H } = theme.video;

export const HeroVisual: React.FC<HeroVisualProps> = ({
  icon = 'sparkles',
  src,
  caption,
  kicker,
  layout = 'full-bleed',
  kenBurns = 'zoom-in',
  color = 'primary',
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const iconIn = progressAt(frame, fps, startFrame + 3, 'snappy');
  const captionIn = progressAt(frame, fps, startFrame + 12, 'smooth');
  const accent = accentColor(color);
  const framed = layout === 'framed';

  // Stage rect: whole canvas, or an inset card.
  const inset = framed ? { x: theme.grid.marginX, y: theme.grid.marginY + theme.space(2) } : { x: 0, y: 0 };
  const stageW = W - inset.x * 2;
  const stageH = H - inset.y * 2;
  const iconSize = Math.round(Math.min(stageW, stageH) * (framed ? 0.42 : 0.46));
  const hasCaption = Boolean(caption || kicker);
  // Lift the subject when a caption sits under it.
  const subjectShiftY = hasCaption && !src ? -stageH * 0.07 : 0;

  // Slow breathing on the glow during the hold.
  const t = Math.max(0, frame - startFrame);
  const breathe = 1 + 0.04 * Math.sin(t / 28);
  const camera = kenBurnsTransform(frame, startFrame, kenBurns, { amount: framed ? 0.7 : 1 });

  const stageStyle: React.CSSProperties = {
    position: 'absolute',
    left: inset.x,
    top: inset.y,
    width: stageW,
    height: stageH,
    overflow: 'hidden',
    borderRadius: framed ? theme.radius * 2 : 0,
    background: `radial-gradient(ellipse at 50% 42%, ${theme.colors.surfaceRaised} 0%, ${theme.colors.surface} 38%, ${theme.colors.background} 100%)`,
    boxShadow: framed ? `${theme.shadows.raised}, 0 0 0 ${theme.strokeWidth / 2}px ${theme.colors.border}` : undefined,
    opacity: Math.min(1, enter * 1.6) * (1 - exit),
    transform: framed ? `scale(${0.94 + 0.06 * enter - exit * 0.03})` : `scale(${1 + exit * 0.04})`,
  };

  return (
    <AbsoluteFill>
      <div style={stageStyle}>
        {/* Camera layer: everything inside drifts together (Ken Burns). */}
        <div style={{ position: 'absolute', inset: 0, transform: camera, transformOrigin: '50% 45%' }}>
          {src ? (
            <Img src={src} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <>
              {/* Big soft radial glow for depth. */}
              <div
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: `calc(50% + ${subjectShiftY}px)`,
                  width: iconSize * 3.2,
                  height: iconSize * 3.2,
                  marginLeft: -iconSize * 1.6,
                  marginTop: -iconSize * 1.6,
                  borderRadius: '50%',
                  background: `radial-gradient(circle, ${withAlpha(accent, 0.42)} 0%, ${withAlpha(accent, 0.14)} 32%, transparent 66%)`,
                  opacity: enter,
                  transform: `scale(${(0.6 + 0.4 * enter) * breathe})`,
                }}
              />
              {/* Concentric rings, layered surfaces. */}
              {[1.25, 1.75, 2.35].map((r, i) => {
                const ringIn = progressAt(frame, fps, startFrame + 6 + i * 4, 'smooth');
                return (
                  <div
                    key={r}
                    style={{
                      position: 'absolute',
                      left: '50%',
                      top: `calc(50% + ${subjectShiftY}px)`,
                      width: iconSize * r,
                      height: iconSize * r,
                      marginLeft: (-iconSize * r) / 2,
                      marginTop: (-iconSize * r) / 2,
                      borderRadius: '50%',
                      border: `${theme.strokeWidth / 2}px solid ${withAlpha(accent, 0.28 - i * 0.07)}`,
                      background: i === 0 ? withAlpha(accent, 0.08) : undefined,
                      opacity: ringIn,
                      transform: `scale(${0.7 + 0.3 * ringIn})`,
                    }}
                  />
                );
              })}
              <div
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: `calc(50% + ${subjectShiftY}px)`,
                  width: iconSize,
                  height: iconSize,
                  marginLeft: -iconSize / 2,
                  marginTop: -iconSize / 2,
                  display: 'flex',
                  opacity: Math.min(1, iconIn * 2),
                  transform: `scale(${0.55 + 0.45 * iconIn})`,
                  filter: `drop-shadow(0 0 ${iconSize * 0.12}px ${withAlpha(accent, 0.75)}) blur(${(1 - Math.min(1, iconIn)) * 10}px)`,
                }}
              >
                <Icon name={icon} size={iconSize} color={theme.colors.text} strokeWidth={theme.strokeWidth * 2} />
              </div>
            </>
          )}
        </div>
        {/* Vignette + bottom scrim keep the caption readable. */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(ellipse at 50% 45%, transparent 55%, ${withAlpha(theme.colors.background, 0.7)} 100%)`,
          }}
        />
        {hasCaption && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: stageH * 0.38,
              background: `linear-gradient(to top, ${withAlpha(theme.colors.background, src ? 0.92 : 0.6)}, transparent)`,
            }}
          />
        )}
        {hasCaption && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: framed ? theme.space(7) : theme.grid.marginY,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: theme.space(1.5),
              opacity: captionIn,
              transform: `translateY(${(1 - captionIn) * 24}px)`,
            }}
          >
            {kicker && (
              <div
                style={{
                  fontFamily: theme.fonts.heading,
                  fontSize: theme.fontSizes.label,
                  fontWeight: theme.fontWeights.semibold,
                  letterSpacing: theme.letterSpacing.wide,
                  textTransform: 'uppercase',
                  color: accent,
                }}
              >
                {kicker}
              </div>
            )}
            {caption && (
              <div
                style={{
                  fontFamily: theme.fonts.heading,
                  fontSize: theme.fontSizes.h3,
                  fontWeight: theme.fontWeights.semibold,
                  lineHeight: theme.lineHeights.snug,
                  color: theme.colors.text,
                  textAlign: 'center',
                  maxWidth: stageW * 0.7,
                }}
              >
                {caption}
              </div>
            )}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

export default HeroVisual;
