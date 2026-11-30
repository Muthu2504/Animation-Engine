import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, lifecycle, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import {
  DEFAULT_HEIGHT,
  DEFAULT_WIDTH,
  WORD_STAGGER,
  exitStyle,
  findPhrase,
  splitWords,
  wordRevealLength,
  wordStyle,
} from './textKit';

export const manifest: ComponentManifest = {
  name: 'big-statement',
  group: 'text',
  oneLine: 'One short sentence in huge type, filling the screen',
  useWhen: 'the single idea the viewer must remember; a punchline or takeaway',
  notIf: 'a scene/chapter opener → title-block; several points → key-points; someone said it → quote',
  slots: ['text (≤ 12 words)', 'highlight? (word or short phrase in text)'],
  options: {
    size: ['display', 'h1'],
    emphasis: ['marker', 'color', 'none'],
    accent: ['primary', 'secondary'],
    align: ['center', 'left'],
  },
  stagings: ['big-type', 'hero-fullbleed', 'focus-and-fade'],
  cost: 1,
  recall: true,
};

export interface BigStatementProps extends LifecycleProps {
  text: string;
  /** Word or short phrase inside `text` to emphasise. */
  highlight?: string;
  size?: 'display' | 'h1';
  emphasis?: 'marker' | 'color' | 'none';
  accent?: 'primary' | 'secondary';
  align?: 'center' | 'left';
  width?: number;
  height?: number;
}

const SWEEP_FRAMES = 14;

export const BigStatement: React.FC<BigStatementProps> = ({
  text,
  highlight,
  size = 'display',
  emphasis = 'marker',
  accent = 'primary',
  align = 'center',
  width = DEFAULT_WIDTH,
  height = DEFAULT_HEIGHT,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });

  const words = splitWords(text);
  const range = emphasis === 'none' ? null : findPhrase(words, highlight);
  const fontSize = theme.fontSizes[size];
  const accentColor = theme.colors[accent];
  const stagger = WORD_STAGGER + 1;

  const sweepStart = startFrame + wordRevealLength(words.length, stagger) - 4;
  const sweep = easeAt(frame, sweepStart, SWEEP_FRAMES);

  const renderWord = (w: string, i: number): React.ReactNode => (
    <span key={i} style={{ ...wordStyle(frame, fps, startFrame + i * stagger, fontSize * 0.4), position: 'relative' }}>
      {w}
    </span>
  );

  const nodes: React.ReactNode[] = [];
  let i = 0;
  while (i < words.length) {
    if (i > 0) nodes.push(' ');
    if (range && i === range[0]) {
      const group: React.ReactNode[] = [];
      for (let j = range[0]; j < range[1]; j++) {
        if (j > range[0]) group.push(' ');
        group.push(renderWord(words[j], j));
      }
      nodes.push(
        <span
          key={`hl-${i}`}
          style={{
            position: 'relative',
            display: 'inline-block',
            whiteSpace: 'nowrap',
            color: emphasis === 'color' && sweep > 0.5 ? accentColor : undefined,
          }}
        >
          {emphasis === 'marker' && (
            <span
              style={{
                position: 'absolute',
                left: '-0.12em',
                right: '-0.12em',
                top: '0.06em',
                bottom: '-0.04em',
                borderRadius: theme.radius,
                backgroundColor: accentColor,
                transform: `scaleX(${sweep})`,
                transformOrigin: 'left center',
              }}
            />
          )}
          {emphasis === 'color' && (
            <span
              style={{
                position: 'absolute',
                left: 0,
                bottom: '-0.08em',
                height: theme.strokeWidth * 2,
                width: '100%',
                borderRadius: theme.strokeWidth,
                backgroundColor: accentColor,
                transform: `scaleX(${sweep})`,
                transformOrigin: 'left center',
              }}
            />
          )}
          <span style={{ position: 'relative', color: emphasis === 'marker' && sweep > 0.5 ? theme.colors.onAccent : undefined }}>{group}</span>
        </span>,
      );
      i = range[1];
    } else {
      nodes.push(renderWord(words[i], i));
      i++;
    }
  }

  return (
    <div
      style={{
        width,
        height,
        display: 'flex',
        alignItems: 'center',
        justifyContent: align === 'center' ? 'center' : 'flex-start',
        ...exitStyle(exit),
      }}
    >
      <div
        style={{
          maxWidth: width,
          textAlign: align,
          textWrap: 'balance',
          fontFamily: theme.fonts.heading,
          fontSize,
          fontWeight: theme.fontWeights.bold,
          lineHeight: theme.lineHeights.snug,
          letterSpacing: theme.letterSpacing.tight,
          color: theme.colors.text,
        }}
      >
        {nodes}
      </div>
    </div>
  );
};

export default BigStatement;
