/* theme-lint-ignore-file hard-coded: black/white here are SVG mask values (not drawn colours) */
import React, { useId, useMemo } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { lifecycle, linearAt, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { accentColor, withAlpha, type AccentName } from './helpers';
import { Icon } from '../shared/Icon';
import { FillLayer, getIconStrokes, ICON_GRID, StrokeLayer, strokeProgress, WobbleFilter } from './iconStrokes';

export const manifest: ComponentManifest = {
  name: 'styled-icon',
  group: 'visual',
  oneLine: 'One icon in a chosen visual style: line, solid, neon, tile, stamp, sticker…',
  useWhen: 'an icon needs a specific look or mood, or several icons must share one consistent treatment',
  notIf: 'the plain default badge is fine → icon-badge; the icon should be sketched live → sketch-icon',
  slots: ['icon', 'label?'],
  options: {
    style: ['line', 'duotone', 'solid', 'glow', 'outline-badge', 'gradient-tile', 'stamp', 'sticker'],
    entrance: ['pop', 'spin-in', 'drop', 'flip', 'draw'],
    color: ['primary', 'secondary'],
  },
  stagings: ['all-at-once', 'build-up', 'focus-and-fade', 'card-deck'],
  cost: 1,
  recall: true,
};

export type StyledIconStyle =
  | 'line'
  | 'duotone'
  | 'solid'
  | 'glow'
  | 'outline-badge'
  | 'gradient-tile'
  | 'stamp'
  | 'sticker';
export type StyledIconEntrance = 'pop' | 'spin-in' | 'drop' | 'flip' | 'draw';

/** Fixed length of the `draw` entrance. */
const DRAW_FRAMES = 26;

export interface StyledIconProps extends LifecycleProps {
  /** Any lucide icon name, kebab-case. */
  icon: string;
  label?: string;
  style?: StyledIconStyle;
  entrance?: StyledIconEntrance;
  color?: AccentName;
  /** Overall box in px (badge/tile size; bare styles fill ~3/4 of it). */
  size?: number;
}

/** Styles that sit inside a container shape (icon is about half the box). */
const CONTAINED: readonly StyledIconStyle[] = ['solid', 'outline-badge', 'gradient-tile', 'stamp'];

export const StyledIcon: React.FC<StyledIconProps> = ({
  icon,
  label,
  style = 'line',
  entrance = 'pop',
  color = 'primary',
  size = 168,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const strokes = useMemo(() => getIconStrokes(icon), [icon]);
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });

  const accent = accentColor(color);
  const c = theme.colors;
  const contained = CONTAINED.includes(style);
  const iconPx = size * (contained ? 0.5 : 0.74);
  const k = iconPx / size; // icon scale inside the box
  // Everything is drawn in one 24-grid <svg> the size of the box; the icon is
  // scaled around the centre.
  const G = ICON_GRID;
  const iconTransform = `translate(${(G * (1 - k)) / 2} ${(G * (1 - k)) / 2}) scale(${k})`;
  const sw = (theme.strokeWidth * G) / iconPx; // theme stroke, in icon-grid units
  const boxSw = (theme.strokeWidth * G) / size; // theme stroke, in box-grid units

  // ── entrance ──
  const isDraw = entrance === 'draw';
  const pBounce = progressAt(frame, fps, startFrame, 'bouncy');
  const pSnap = progressAt(frame, fps, startFrame, 'snappy');
  const pSmooth = progressAt(frame, fps, startFrame, 'smooth');
  const drawT = isDraw ? linearAt(frame, startFrame + 4, DRAW_FRAMES) : 1;
  const per = strokeProgress(strokes, drawT);
  const labelIn = progressAt(frame, fps, startFrame + 8, 'smooth');

  let opacity = 1;
  let transform = '';
  switch (entrance) {
    case 'pop':
      opacity = Math.min(1, pBounce * 2.5);
      transform = `scale(${Math.max(0, pBounce)})`;
      break;
    case 'spin-in':
      opacity = Math.min(1, pSnap * 2);
      transform = `rotate(${(1 - pSnap) * -200}deg) scale(${Math.max(0, 0.3 + 0.7 * pSnap)})`;
      break;
    case 'drop':
      opacity = Math.min(1, pBounce * 3);
      transform = `translateY(${(1 - pBounce) * -110}px)`;
      break;
    case 'flip':
      opacity = Math.min(1, pSnap * 3);
      transform = `perspective(${size * 4}px) rotateY(${(1 - pSnap) * 100}deg)`;
      break;
    case 'draw':
      // The container eases in; the icon itself is drawn.
      opacity = contained ? pSmooth : 1;
      transform = contained ? `scale(${0.9 + 0.1 * pSmooth})` : '';
      break;
  }
  if (frame < startFrame) opacity = 0;

  const mid = G / 2;
  const glowPulse = 0.85 + 0.15 * Math.sin((frame - startFrame) / 9);

  let art: React.ReactNode;
  let svgFilter: string | undefined;
  let wrapperRotate = 0;

  switch (style) {
    case 'line':
      art = <StrokeLayer strokes={strokes} progress={per} color={accent} strokeWidth={sw} transform={iconTransform} />;
      break;

    case 'duotone':
      art = (
        <>
          <FillLayer strokes={strokes} color={accent} opacity={0.38 * drawT} transform={iconTransform} />
          <StrokeLayer
            strokes={strokes}
            progress={per}
            color={accent}
            strokeWidth={sw}
            opacity={0.6}
            transform={`translate(${sw * 0.9} ${sw * 0.9}) ${iconTransform}`}
          />
          <StrokeLayer strokes={strokes} progress={per} color={c.text} strokeWidth={sw} transform={iconTransform} />
        </>
      );
      break;

    case 'solid':
      // Accent disc with the icon knocked out (the background shows through).
      art = (
        <>
          <defs>
            <mask id={`knock-${uid}`} maskUnits="userSpaceOnUse" x={-1} y={-1} width={G + 2} height={G + 2}>
              <rect x={-1} y={-1} width={G + 2} height={G + 2} fill="white" />
              <StrokeLayer strokes={strokes} progress={per} color="black" strokeWidth={sw * 1.15} transform={iconTransform} />
            </mask>
          </defs>
          <circle cx={mid} cy={mid} r={mid} fill={accent} mask={`url(#knock-${uid})`} />
        </>
      );
      svgFilter = `drop-shadow(0 ${theme.space(1)}px ${theme.space(2)}px rgba(0, 0, 0, 0.35))`;
      break;

    case 'glow':
      art = (
        <>
          <StrokeLayer strokes={strokes} progress={per} color={accent} strokeWidth={sw * 1.5} transform={iconTransform} />
          <StrokeLayer strokes={strokes} progress={per} color={c.text} strokeWidth={sw * 0.45} transform={iconTransform} />
        </>
      );
      svgFilter = `drop-shadow(0 0 ${theme.space(1)}px ${withAlpha(accent, 0.95 * glowPulse)}) drop-shadow(0 0 ${theme.space(3.5)}px ${withAlpha(accent, 0.75 * glowPulse)})`;
      break;

    case 'outline-badge':
      art = (
        <>
          <circle cx={mid} cy={mid} r={mid - boxSw / 2} fill={withAlpha(accent, 0.1)} stroke={accent} strokeWidth={boxSw} />
          <StrokeLayer strokes={strokes} progress={per} color={c.text} strokeWidth={sw} transform={iconTransform} />
        </>
      );
      break;

    case 'gradient-tile': {
      const r = (theme.radius * 2.5 * G) / size;
      art = (
        <>
          <defs>
            <linearGradient id={`tile-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor={color === 'secondary' ? c.secondary : c.primary} />
              <stop offset="1" stopColor={color === 'secondary' ? c.primary : c.secondary} />
            </linearGradient>
          </defs>
          <rect x={0} y={0} width={G} height={G} rx={r} fill={`url(#tile-${uid})`} />
          <rect
            x={boxSw / 4}
            y={boxSw / 4}
            width={G - boxSw / 2}
            height={G - boxSw / 2}
            rx={r}
            fill="none"
            stroke={withAlpha(c.onAccent, 0.22)}
            strokeWidth={boxSw / 2}
          />
          <StrokeLayer strokes={strokes} progress={per} color={c.onAccent} strokeWidth={sw} transform={iconTransform} />
        </>
      );
      svgFilter = `drop-shadow(0 ${theme.space(1.5)}px ${theme.space(3)}px rgba(0, 0, 0, 0.4))`;
      break;
    }

    case 'stamp':
      // Rubber stamp: rough double ring, slightly rotated, a touch uneven.
      wrapperRotate = -11;
      art = (
        <>
          <defs>
            <WobbleFilter id={`rough-${uid}`} seed={7} amount={0.55} frequency={0.5} />
          </defs>
          <g filter={`url(#rough-${uid})`} opacity={0.92}>
            <circle cx={mid} cy={mid} r={mid - boxSw * 0.75} fill={withAlpha(accent, 0.08)} stroke={accent} strokeWidth={boxSw * 1.5} />
            <circle
              cx={mid}
              cy={mid}
              r={mid - boxSw * 3.2}
              fill="none"
              stroke={accent}
              strokeWidth={boxSw * 0.6}
              strokeDasharray={`${boxSw * 0.4} ${boxSw * 1.6}`}
              strokeLinecap={theme.lineCap}
            />
            <StrokeLayer strokes={strokes} progress={per} color={accent} strokeWidth={sw * 1.1} transform={iconTransform} />
          </g>
        </>
      );
      break;

    case 'sticker': {
      const outline = sw * 3.4;
      art = (
        <>
          {/* white die-cut border */}
          <g transform={iconTransform}>
            <g fill={c.onAccent} stroke={c.onAccent} strokeWidth={outline} strokeLinejoin={theme.lineJoin}>
              {strokes.map((s, i) =>
                s.closed && !s.dot && (per[i] ?? 0) > 0 ? React.createElement(s.tag, { ...s.attrs, key: i }) : null,
              )}
            </g>
          </g>
          <StrokeLayer strokes={strokes} progress={per} color={c.onAccent} strokeWidth={outline} transform={iconTransform} />
          <FillLayer strokes={strokes} color={accent} opacity={0.3 * drawT} transform={iconTransform} />
          <StrokeLayer strokes={strokes} progress={per} color={accent} strokeWidth={sw} transform={iconTransform} />
        </>
      );
      svgFilter = `drop-shadow(0 ${theme.space(1)}px ${theme.space(1.5)}px rgba(0, 0, 0, 0.5))`;
      wrapperRotate = 5;
      break;
    }
  }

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
      <div style={{ position: 'relative', width: size, height: size, opacity, transform: transform || undefined }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${G} ${G}`}
          style={{
            display: 'block',
            overflow: 'visible',
            filter: svgFilter,
            transform: wrapperRotate ? `rotate(${wrapperRotate}deg)` : undefined,
          }}
        >
          {art}
        </svg>
        {strokes.length === 0 && (
          // Stroke data unavailable → plain icon on top of the container shape.
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={icon} size={iconPx} color={contained && style !== 'outline-badge' ? c.onAccent : accent} />
          </div>
        )}
      </div>
      {label && (
        <div
          style={{
            fontFamily: theme.fonts.heading,
            fontSize: size >= 200 ? theme.fontSizes.body : theme.fontSizes.label,
            fontWeight: theme.fontWeights.semibold,
            color: c.text,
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

export default StyledIcon;
