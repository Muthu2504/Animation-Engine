import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { lifecycle, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { toneColor, type Tone } from './geometry';

export const manifest: ComponentManifest = {
  name: 'link-label',
  group: 'relation',
  oneLine: 'Small pill that names a connection',
  useWhen: 'saying what an arrow means: "converts to", "sends", "causes"',
  notIf: 'naming a part of a picture → callout-label; a long sentence → caption text',
  slots: ['text', 'x', 'y', 'rotation?'],
  options: { tone: ['primary', 'secondary', 'positive', 'negative', 'neutral'], rotation: ['flat', 'along-line'] },
  stagings: ['all-at-once', 'build-up', 'focus-and-fade'],
  cost: 1,
  recall: true,
};

export interface LinkLabelProps extends LifecycleProps {
  text: string;
  /** Centre of the pill, in px of the positioned parent (usually the connector midpoint). */
  x: number;
  y: number;
  /** Rotation in degrees (e.g. to sit along a diagonal connector). */
  rotation?: number;
  tone?: Tone;
  /** Optional Lucide icon before the text. */
  icon?: React.ReactNode;
}

/**
 * Pill label for a connector midpoint. Its opaque background "cuts" the line so
 * the label reads cleanly. Pops in with a snappy spring.
 */
export const LinkLabel: React.FC<LinkLabelProps> = ({
  text,
  x,
  y,
  rotation = 0,
  tone = 'primary',
  icon,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame }, 'snappy');
  if (frame < startFrame) return null;
  const color = toneColor(tone);
  const scale = 0.7 + 0.3 * enter - exit * 0.05;

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `translate(-50%, -50%) rotate(${rotation}deg) scale(${scale})`,
        opacity: Math.min(1, enter * 1.6) * (1 - exit),
        display: 'flex',
        alignItems: 'center',
        gap: theme.space(1),
        padding: `${theme.space(1)}px ${theme.space(2.5)}px`,
        borderRadius: 999,
        background: theme.colors.background,
        border: `${theme.strokeWidth / 2}px solid ${color}`,
        boxShadow: theme.shadows.card,
        color: theme.colors.text,
        fontFamily: theme.fonts.body,
        fontSize: theme.fontSizes.label,
        fontWeight: theme.fontWeights.semibold,
        lineHeight: theme.lineHeights.tight,
        whiteSpace: 'nowrap',
        pointerEvents: 'none',
      }}
    >
      {icon}
      {text}
    </div>
  );
};

export default LinkLabel;
