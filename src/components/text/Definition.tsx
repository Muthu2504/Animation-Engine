import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { DEFAULT_HEIGHT, DEFAULT_WIDTH, WordReveal, exitStyle, findPhrase, splitWords, wordRevealLength } from './textKit';

export const manifest: ComponentManifest = {
  name: 'definition',
  group: 'text',
  oneLine: 'A new term and its plain-language meaning',
  useWhen: 'introducing a word the viewer may not know',
  notIf: 'comparing two terms → pros-cons or a comparison; a takeaway sentence → big-statement',
  slots: ['term', 'meaning', 'partOfSpeech?', 'pronunciation?', 'example?', 'keyPhrase? (words in meaning to colour)'],
  options: { layout: ['card', 'open'], reveal: ['term-first', 'together'] },
  stagings: ['all-at-once', 'focus-and-fade', 'card-deck'],
  cost: 2,
  recall: true,
};

export interface DefinitionProps extends LifecycleProps {
  term: string;
  meaning: string;
  partOfSpeech?: string;
  pronunciation?: string;
  example?: string;
  /** Phrase inside `meaning` coloured with the accent once revealed. */
  keyPhrase?: string;
  layout?: 'card' | 'open';
  reveal?: 'term-first' | 'together';
  width?: number;
  height?: number;
}

export const Definition: React.FC<DefinitionProps> = ({
  term,
  meaning,
  partOfSpeech,
  pronunciation,
  example,
  keyPhrase,
  layout = 'card',
  reveal = 'term-first',
  width = DEFAULT_WIDTH,
  height = DEFAULT_HEIGHT,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });

  const cardP = progressAt(frame, fps, startFrame);
  const termStart = startFrame + 4;
  const termP = progressAt(frame, fps, termStart, 'snappy');
  const underline = easeAt(frame, termStart + 8, 16);
  const metaP = progressAt(frame, fps, termStart + 10);
  const meaningStart = reveal === 'term-first' ? termStart + 26 : termStart + 6;
  const meaningWords = splitWords(meaning);
  const keyRange = findPhrase(meaningWords, keyPhrase);
  const exampleP = progressAt(frame, fps, meaningStart + wordRevealLength(meaningWords.length, 2));

  const isCard = layout === 'card';
  const pad = isCard ? theme.space(8) : 0;

  return (
    <div
      style={{
        width,
        height,
        display: 'flex',
        alignItems: 'center',
        ...exitStyle(exit),
      }}
    >
      <div
        style={{
          width: '100%',
          boxSizing: 'border-box',
          padding: pad,
          display: 'flex',
          flexDirection: 'column',
          gap: theme.space(4),
          position: 'relative',
          overflow: 'hidden',
          ...(isCard
            ? {
                backgroundColor: theme.colors.surface,
                borderRadius: theme.radius,
                boxShadow: theme.shadows.card,
                opacity: cardP,
                transform: `translateY(${(1 - cardP) * 30}px)`,
              }
            : {}),
        }}
      >
        {isCard && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: theme.strokeWidth * 2,
              backgroundColor: theme.colors.primary,
              transform: `scaleY(${cardP})`,
              transformOrigin: 'top',
            }}
          />
        )}
        {/* Term + meta */}
        <div style={{ display: 'flex', alignItems: 'baseline', gap: theme.space(4), flexWrap: 'wrap' }}>
          <div
            style={{
              position: 'relative',
              fontFamily: theme.fonts.heading,
              fontSize: theme.fontSizes.h1,
              fontWeight: theme.fontWeights.bold,
              lineHeight: theme.lineHeights.tight,
              letterSpacing: theme.letterSpacing.tight,
              color: theme.colors.text,
              opacity: Math.min(1, termP * 2),
              transform: `translateX(${(1 - termP) * -40}px)`,
              paddingBottom: theme.space(2),
            }}
          >
            {term}
            <div
              style={{
                position: 'absolute',
                left: 0,
                bottom: 0,
                height: theme.strokeWidth * 2,
                width: '100%',
                borderRadius: theme.strokeWidth,
                backgroundColor: theme.colors.primary,
                transform: `scaleX(${underline})`,
                transformOrigin: 'left',
              }}
            />
          </div>
          {(partOfSpeech || pronunciation) && (
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                gap: theme.space(2),
                opacity: metaP,
                transform: `translateY(${(1 - metaP) * 12}px)`,
              }}
            >
              {partOfSpeech && (
                <span
                  style={{
                    fontFamily: theme.fonts.body,
                    fontSize: theme.fontSizes.label,
                    fontStyle: 'italic',
                    fontWeight: theme.fontWeights.medium,
                    color: theme.colors.secondary,
                  }}
                >
                  {partOfSpeech}
                </span>
              )}
              {pronunciation && (
                <span style={{ fontFamily: theme.fonts.body, fontSize: theme.fontSizes.label, color: theme.colors.textMuted }}>
                  {pronunciation}
                </span>
              )}
            </div>
          )}
        </div>
        {/* Meaning */}
        <div
          style={{
            fontFamily: theme.fonts.body,
            fontSize: theme.fontSizes.h3,
            fontWeight: theme.fontWeights.regular,
            lineHeight: theme.lineHeights.snug,
            color: theme.colors.text,
            maxWidth: theme.grid.spanWidth(10),
          }}
        >
          <WordReveal
            text={meaning}
            frame={frame}
            fps={fps}
            startFrame={meaningStart}
            stagger={2}
            rise={16}
            styleFor={(_, i) =>
              keyRange && i >= keyRange[0] && i < keyRange[1]
                ? { color: theme.colors.primary, fontWeight: theme.fontWeights.semibold }
                : undefined
            }
          />
        </div>
        {example && (
          <div
            style={{
              fontFamily: theme.fonts.body,
              fontSize: theme.fontSizes.body,
              fontStyle: 'italic',
              lineHeight: theme.lineHeights.normal,
              color: theme.colors.textMuted,
              opacity: exampleP,
              transform: `translateY(${(1 - exampleP) * 16}px)`,
            }}
          >
            <span style={{ fontStyle: 'normal', fontWeight: theme.fontWeights.semibold, color: theme.colors.textMuted }}>
              e.g.{' '}
            </span>
            {example}
          </div>
        )}
      </div>
    </div>
  );
};

export default Definition;
