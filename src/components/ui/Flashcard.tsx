import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, entranceStyle, lifecycle, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon } from '../shared/Icon';
import { withAlpha } from './uiKit';

export const manifest: ComponentManifest = {
  name: 'flashcard',
  group: 'ui',
  oneLine: 'A study card that flips in 3D from a term or question to its answer',
  useWhen: 'term → meaning, question → answer, myth → fact, before → after as a reveal',
  notIf: 'several answer choices → quiz-card; a formal definition with no reveal → definition',
  slots: ['front{text, label?, icon?}', 'back{text, label?, detail?}'],
  options: { axis: ['y', 'x'], flipBack: ['off', 'on'] },
  stagings: ['all-at-once', 'card-deck', 'focus-and-fade'],
  cost: 2,
  recall: false,
};

export interface FlashcardFace {
  text: string;
  /** Small uppercase tag, e.g. "Term" / "Answer". */
  label?: string;
  /** Lucide icon above the text. */
  icon?: string;
  /** Smaller supporting line under the text. */
  detail?: string;
}

export interface FlashcardProps extends LifecycleProps {
  front: FlashcardFace;
  back: FlashcardFace;
  /** Frames after startFrame when the card flips to the back. Default 50. */
  flipAt?: number;
  /** Frames after startFrame when it flips back to the front (optional). */
  flipBackAt?: number;
  width?: number;
  height?: number;
  /** Flip around the vertical (y) or horizontal (x) axis. */
  axis?: 'y' | 'x';
}

/** Fixed flip length (frames). */
export const FLIP_FRAMES = 22;

const Face: React.FC<{ face: FlashcardFace; isBack: boolean; width: number; height: number }> = ({ face, isBack, width, height }) => {
  const accent = isBack ? theme.colors.positive : theme.colors.primary;
  const long = face.text.length > 28;
  return (
    <div
      style={{
        width,
        height,
        boxSizing: 'border-box',
        borderRadius: theme.radius * 2,
        backgroundColor: isBack ? theme.colors.surfaceRaised : theme.colors.surface,
        border: `${theme.strokeWidth}px solid ${isBack ? accent : theme.colors.border}`,
        boxShadow: theme.shadows.raised,
        padding: theme.space(5),
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: theme.space(2),
        textAlign: 'center',
        position: 'relative',
      }}
    >
      {face.label && (
        <div
          style={{
            position: 'absolute',
            top: theme.space(3),
            left: theme.space(3.5),
            color: accent,
            fontFamily: theme.fonts.heading,
            fontSize: theme.fontSizes.caption,
            fontWeight: theme.fontWeights.bold,
            letterSpacing: theme.letterSpacing.wide,
            textTransform: 'uppercase',
          }}
        >
          {face.label}
        </div>
      )}
      <div style={{ position: 'absolute', top: theme.space(3), right: theme.space(3.5), display: 'flex' }}>
        <Icon name={isBack ? 'circle-check' : 'rotate-cw'} size={theme.space(3.5)} color={isBack ? accent : theme.colors.muted} />
      </div>
      {face.icon && (
        <div
          style={{
            width: theme.space(10),
            height: theme.space(10),
            borderRadius: theme.radius,
            backgroundColor: withAlpha(accent, 0.16),
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name={face.icon} size={theme.space(5.5)} color={accent} />
        </div>
      )}
      <div
        style={{
          color: theme.colors.text,
          fontFamily: theme.fonts.heading,
          fontSize: long ? theme.fontSizes.h3 : theme.fontSizes.h2,
          fontWeight: theme.fontWeights.bold,
          lineHeight: theme.lineHeights.snug,
          letterSpacing: theme.letterSpacing.tight,
        }}
      >
        {face.text}
      </div>
      {face.detail && (
        <div style={{ color: theme.colors.textMuted, fontFamily: theme.fonts.body, fontSize: theme.fontSizes.label, lineHeight: theme.lineHeights.snug }}>
          {face.detail}
        </div>
      )}
    </div>
  );
};

export const Flashcard: React.FC<FlashcardProps> = ({
  front,
  back,
  flipAt = 50,
  flipBackAt,
  width = 600,
  height = 380,
  axis = 'y',
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame }, 'snappy');

  const flip = easeAt(frame, startFrame + flipAt, FLIP_FRAMES);
  const unflip = flipBackAt === undefined ? 0 : easeAt(frame, startFrame + flipBackAt, FLIP_FRAMES);
  const turn = flip - unflip; // 0 = front, 1 = back
  const angle = turn * 180;
  const showBack = angle > 90;
  // Past 90° the back is drawn un-mirrored by rotating it the rest of the way from −180°.
  const faceAngle = showBack ? angle - 180 : angle;
  const lift = Math.sin(turn * Math.PI);
  const rotate = axis === 'y' ? `rotateY(${faceAngle}deg)` : `rotateX(${-faceAngle}deg)`;

  return (
    <div style={{ width, height, perspective: width * 2.4, ...entranceStyle('rise', enter, exit) }}>
      <div style={{ width, height, transform: `${rotate} scale(${1 + lift * 0.06})`, transformStyle: 'preserve-3d' }}>
        <Face face={showBack ? back : front} isBack={showBack} width={width} height={height} />
      </div>
    </div>
  );
};

export default Flashcard;
