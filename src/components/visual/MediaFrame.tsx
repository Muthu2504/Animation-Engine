import React from 'react';
import { Img, useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { accentColor, kenBurnsTransform, withAlpha, type AccentName, type KenBurnsMove } from './helpers';

export const manifest: ComponentManifest = {
  name: 'media-frame',
  group: 'visual',
  oneLine: 'A framed photo or video still with a slow Ken Burns move',
  useWhen: 'showing real-world evidence: a place, a person, an object, a screenshot of something real',
  notIf: 'an abstract idea → hero-visual or icon-badge; an app or website → device-frame',
  slots: ['src?', 'caption?'],
  options: {
    frame: ['plain', 'polaroid', 'circle'],
    kenBurns: ['zoom-in', 'zoom-out', 'pan-left', 'pan-right', 'none'],
    placeholder: ['landscape', 'dusk', 'night'],
  },
  stagings: ['all-at-once', 'card-deck', 'carousel', 'split-reveal', 'zoom-into'],
  cost: 2,
  recall: true,
};

export type MediaFrameStyle = 'plain' | 'polaroid' | 'circle';
export type PlaceholderScene = 'landscape' | 'dusk' | 'night';

export interface MediaFrameProps extends LifecycleProps {
  /** Image URL / staticFile() path. Without it a generated scene is shown. */
  src?: string;
  caption?: string;
  frame?: MediaFrameStyle;
  kenBurns?: KenBurnsMove;
  /** Generated scene used when there is no `src`. */
  placeholder?: PlaceholderScene;
  /** Width of the picture area in px (circle uses it as diameter). */
  width?: number;
  /** Height of the picture area in px (ignored for circle). */
  height?: number;
  /** Resting tilt in degrees. Defaults to -3 for polaroid, 0 otherwise. */
  tilt?: number;
  /** Accent for the circle ring. */
  color?: AccentName;
}

// ─── Generated placeholder scene ────────────────────────────────────────────

const PlaceholderArt: React.FC<{ scene: PlaceholderScene; id: string }> = ({ scene, id }) => {
  const c = theme.colors;
  const palettes = {
    landscape: { skyTop: c.primary, skyBottom: c.surfaceRaised, sun: c.text, sunGlow: c.primary, far: c.muted, mid: c.border, near: c.surface, ground: c.background },
    dusk: { skyTop: c.surface, skyBottom: c.secondary, sun: c.secondary, sunGlow: c.secondary, far: c.muted, mid: c.border, near: c.surface, ground: c.background },
    night: { skyTop: c.background, skyBottom: c.surfaceRaised, sun: c.text, sunGlow: c.primary, far: c.border, mid: c.surface, near: c.background, ground: c.background },
  } as const;
  const p = palettes[scene];
  const g = (name: string) => `${id}-${name}`;
  return (
    <svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" style={{ display: 'block' }}>
      <defs>
        <linearGradient id={g('sky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.skyTop} stopOpacity={scene === 'landscape' ? 0.75 : 1} />
          <stop offset="1" stopColor={p.skyBottom} />
        </linearGradient>
        <radialGradient id={g('glow')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={p.sunGlow} stopOpacity="0.7" />
          <stop offset="1" stopColor={p.sunGlow} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={g('mist')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c.text} stopOpacity="0" />
          <stop offset="1" stopColor={c.text} stopOpacity="0.14" />
        </linearGradient>
        <linearGradient id={g('lake')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.skyBottom} stopOpacity="0.55" />
          <stop offset="1" stopColor={c.background} stopOpacity="0.95" />
        </linearGradient>
      </defs>
      <rect width="800" height="500" fill={c.background} />
      <rect width="800" height="500" fill={`url(#${g('sky')})`} />
      {scene === 'night' &&
        Array.from({ length: 40 }, (_, i) => (
          <circle key={i} cx={(i * 197) % 800} cy={(i * 83) % 230} r={i % 5 === 0 ? 2.2 : 1.2} fill={c.text} opacity={0.35 + ((i * 37) % 50) / 100} />
        ))}
      <circle cx="560" cy="200" r="150" fill={`url(#${g('glow')})`} />
      <circle cx="560" cy="200" r={scene === 'night' ? 34 : 46} fill={p.sun} opacity={scene === 'dusk' ? 1 : 0.95} />
      <path d="M0 300 L90 220 L170 270 L260 170 L360 260 L440 210 L540 280 L640 190 L730 250 L800 220 L800 500 L0 500 Z" fill={p.far} opacity="0.75" />
      <rect y="200" width="800" height="140" fill={`url(#${g('mist')})`} />
      <path d="M0 340 L120 270 L210 320 L330 240 L450 330 L560 280 L680 330 L800 290 L800 500 L0 500 Z" fill={p.mid} />
      <path d="M0 395 C140 360 260 380 400 370 C540 360 660 385 800 365 L800 500 L0 500 Z" fill={p.near} />
      <rect y="410" width="800" height="90" fill={`url(#${g('lake')})`} />
      <path d="M520 430 L600 430 M500 450 L620 450 M540 470 L580 470" stroke={p.sun} strokeOpacity="0.35" strokeWidth={theme.strokeWidth} strokeLinecap={theme.lineCap} />
    </svg>
  );
};

// ─── Component ──────────────────────────────────────────────────────────────

export const MediaFrame: React.FC<MediaFrameProps> = ({
  src,
  caption,
  frame: frameStyle = 'plain',
  kenBurns = 'zoom-in',
  placeholder = 'landscape',
  width = 720,
  height = 480,
  tilt,
  color = 'primary',
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const enter = progressAt(frame, fps, startFrame, 'snappy');
  const captionIn = progressAt(frame, fps, startFrame + 10, 'smooth');
  const accent = accentColor(color);
  const idBase = React.useId().replace(/:/g, '');

  const isCircle = frameStyle === 'circle';
  const isPolaroid = frameStyle === 'polaroid';
  const picW = width;
  const picH = isCircle ? width : height;
  const restTilt = tilt ?? (isPolaroid ? -3 : 0);
  const rot = restTilt + (1 - enter) * (isPolaroid ? -8 : 0);

  const picture = (
    <div
      style={{
        position: 'relative',
        width: picW,
        height: picH,
        overflow: 'hidden',
        borderRadius: isCircle ? '50%' : isPolaroid ? theme.radius / 3 : theme.radius,
        background: theme.colors.surface,
      }}
    >
      <div style={{ position: 'absolute', inset: 0, transform: kenBurnsTransform(frame, startFrame, kenBurns) }}>
        {src ? (
          <Img src={src} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        ) : (
          <PlaceholderArt scene={placeholder} id={idBase} />
        )}
      </div>
      {/* Inner shading for depth. */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: 'inherit',
          boxShadow: `inset 0 0 ${Math.round(picW * 0.08)}px ${withAlpha(theme.colors.background, 0.55)}`,
        }}
      />
      {frameStyle === 'plain' && caption && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            padding: `${theme.space(6)}px ${theme.space(3)}px ${theme.space(2.5)}px`,
            background: `linear-gradient(to top, ${withAlpha(theme.colors.background, 0.9)}, transparent)`,
            color: theme.colors.text,
            fontFamily: theme.fonts.body,
            fontSize: theme.fontSizes.label,
            fontWeight: theme.fontWeights.medium,
            opacity: captionIn,
            transform: `translateY(${(1 - captionIn) * 12}px)`,
          }}
        >
          {caption}
        </div>
      )}
    </div>
  );

  const pad = theme.space(2.5);
  let framed: React.ReactNode;
  if (isPolaroid) {
    framed = (
      <div
        style={{
          padding: pad,
          paddingBottom: caption ? pad : pad * 4,
          background: theme.colors.text,
          borderRadius: theme.radius / 2,
          boxShadow: `${theme.shadows.raised}, 0 2px 0 ${withAlpha(theme.colors.background, 0.2)}`,
        }}
      >
        {picture}
        {caption && (
          <div
            style={{
              height: pad * 3,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: theme.colors.background,
              fontFamily: theme.fonts.body,
              fontSize: theme.fontSizes.label,
              fontWeight: theme.fontWeights.medium,
              opacity: captionIn,
            }}
          >
            {caption}
          </div>
        )}
      </div>
    );
  } else if (isCircle) {
    framed = (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: theme.space(3) }}>
        <div
          style={{
            position: 'relative',
            borderRadius: '50%',
            padding: theme.space(1.5),
            background: `linear-gradient(145deg, ${theme.colors.surfaceRaised}, ${theme.colors.background})`,
            boxShadow: `${theme.shadows.raised}, 0 0 ${picW * 0.25}px ${withAlpha(accent, 0.3)}`,
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: -theme.strokeWidth * 2,
              borderRadius: '50%',
              border: `${theme.strokeWidth}px solid ${accent}`,
              clipPath: `inset(0 0 ${100 - 100 * enter}% 0)`,
            }}
          />
          {picture}
        </div>
        {caption && (
          <div
            style={{
              color: theme.colors.text,
              fontFamily: theme.fonts.heading,
              fontSize: theme.fontSizes.body,
              fontWeight: theme.fontWeights.semibold,
              textAlign: 'center',
              opacity: captionIn,
              transform: `translateY(${(1 - captionIn) * 12}px)`,
            }}
          >
            {caption}
          </div>
        )}
      </div>
    );
  } else {
    framed = (
      <div
        style={{
          borderRadius: theme.radius,
          boxShadow: `${theme.shadows.raised}, 0 0 0 ${theme.strokeWidth / 2}px ${theme.colors.border}`,
        }}
      >
        {picture}
      </div>
    );
  }

  return (
    <div
      style={{
        display: 'inline-block',
        opacity: Math.min(1, enter * 1.8) * (1 - exit),
        transform: `translateY(${(1 - enter) * 50 + exit * 12}px) scale(${0.92 + 0.08 * enter}) rotate(${rot}deg)`,
      }}
    >
      {framed}
    </div>
  );
};

export default MediaFrame;
