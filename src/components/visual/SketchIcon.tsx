import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { durations, easeAt, linearAt, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { toneColor, type ToneName } from './helpers';
import { DrawnIcon } from './iconStrokes';

export const manifest: ComponentManifest = {
  name: 'sketch-icon',
  group: 'visual',
  oneLine: 'An icon drawn on stroke by stroke, like a pen sketching it',
  useWhen: 'introducing a thing as if drawing it live: whiteboard feel, "picture this", building an idea',
  notIf: 'the icon should just appear → icon-badge or styled-icon; the motion itself has meaning → animated-icon',
  slots: ['icon', 'label?'],
  options: {
    style: ['clean', 'sketchy'],
    fillAfter: ['true', 'false'],
    pen: ['true', 'false'],
    erase: ['true', 'false'],
    color: ['primary', 'secondary', 'text', 'positive', 'negative'],
  },
  stagings: ['all-at-once', 'build-up', 'focus-and-fade', 'hero-fullbleed'],
  cost: 2,
  recall: true,
};

export type SketchIconStyle = 'clean' | 'sketchy';

/** Fixed frames for the un-draw on exit. */
const ERASE_FRAMES = durations.exit + 4;
const FILL_FRAMES = 14;

export interface SketchIconProps extends LifecycleProps {
  /** Any lucide icon name, kebab-case ("sun", "shield-check"). */
  icon: string;
  label?: string;
  /** clean = crisp vector line; sketchy = wobbly, gone-over-twice pencil line. */
  style?: SketchIconStyle;
  /** A soft tinted fill fades in once the outline is finished. */
  fillAfter?: boolean;
  /** A small pen-tip dot follows the stroke being drawn. */
  pen?: boolean;
  /** On exit, un-draw the strokes (last first) instead of fading. */
  erase?: boolean;
  /** Sketchy only: the line keeps wobbling slightly while it holds. */
  boil?: boolean;
  color?: ToneName;
  /** Icon size in px. */
  size?: number;
  /** Fixed length of the draw, in frames. */
  drawFrames?: number;
}

export const SketchIcon: React.FC<SketchIconProps> = ({
  icon,
  label,
  style = 'clean',
  fillAfter = false,
  pen = false,
  erase = false,
  boil = false,
  color = 'primary',
  size = 200,
  drawFrames = 36,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const draw = linearAt(frame, startFrame, drawFrames);
  const exiting = exitFrame !== undefined && frame >= exitFrame;
  const eraseP = exitFrame !== undefined && erase ? linearAt(frame, exitFrame, ERASE_FRAMES) : 0;
  const fadeP = exitFrame !== undefined && !erase ? easeAt(frame, exitFrame, durations.exit) : 0;

  const fillIn = fillAfter ? easeAt(frame, startFrame + drawFrames, FILL_FRAMES) : 0;
  // The fill leaves first so the erase reads as a line being un-drawn.
  const fillOut = exitFrame !== undefined && erase ? linearAt(frame, exitFrame, 5) : 0;

  const labelIn = progressAt(frame, fps, startFrame + Math.round(drawFrames * 0.6), 'smooth');
  const labelOut = exitFrame === undefined ? 0 : easeAt(frame, exitFrame, durations.exit);

  const tone = toneColor(color);
  const wobbleSeed = boil ? 3 + (Math.floor(Math.max(0, frame - startFrame) / 5) % 3) : 3;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: theme.space(3),
        opacity: frame < startFrame ? 0 : 1 - fadeP,
        transform: `translateY(${fadeP * 12}px)`,
      }}
    >
      <DrawnIcon
        icon={icon}
        size={size}
        color={tone}
        progress={draw * (1 - eraseP)}
        sketchy={style === 'sketchy'}
        wobbleSeed={wobbleSeed}
        fill={fillIn * (1 - fillOut)}
        pen={pen && !(exiting && !erase)}
      />
      {label && (
        <div
          style={{
            fontFamily: theme.fonts.heading,
            fontSize: size >= 240 ? theme.fontSizes.body : theme.fontSizes.label,
            fontWeight: theme.fontWeights.semibold,
            color: theme.colors.text,
            textAlign: 'center',
            whiteSpace: 'nowrap',
            opacity: labelIn * (1 - labelOut),
            transform: `translateY(${(1 - labelIn) * 16}px)`,
          }}
        >
          {label}
        </div>
      )}
    </div>
  );
};

export default SketchIcon;
