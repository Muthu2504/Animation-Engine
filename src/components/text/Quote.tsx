import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { DEFAULT_HEIGHT, DEFAULT_WIDTH, WordReveal, exitStyle, findPhrase, splitWords, wordRevealLength } from './textKit';

export const manifest: ComponentManifest = {
  name: 'quote',
  group: 'text',
  oneLine: 'A quotation with its source and a large quote mark',
  useWhen: 'citing an authority, an expert, or a memorable line someone said',
  notIf: 'nobody said it → big-statement; a definition → definition',
  slots: ['quote (≤ 30 words)', 'source', 'role?', 'highlight? (phrase in quote)'],
  options: { size: ['large', 'medium'], mark: ['quote-mark', 'bar'] },
  stagings: ['hero-fullbleed', 'big-type', 'focus-and-fade'],
  cost: 2,
  recall: true,
};

export interface QuoteProps extends LifecycleProps {
  quote: string;
  source: string;
  role?: string;
  /** Phrase inside the quote to colour with the accent. */
  highlight?: string;
  size?: 'large' | 'medium';
  mark?: 'quote-mark' | 'bar';
  width?: number;
  height?: number;
}

export const Quote: React.FC<QuoteProps> = ({
  quote,
  source,
  role,
  highlight,
  size = 'large',
  mark = 'quote-mark',
  width = DEFAULT_WIDTH,
  height = DEFAULT_HEIGHT,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });

  const words = splitWords(quote);
  const hl = findPhrase(words, highlight);
  const fontSize = size === 'large' ? theme.fontSizes.h2 : theme.fontSizes.h3;
  const markW = theme.fontSizes.display;

  const markP = progressAt(frame, fps, startFrame, 'bouncy');
  const bar = easeAt(frame, startFrame, 18);
  const textStart = startFrame + 8;
  const sourceStart = textStart + wordRevealLength(words.length, 2) - 2;
  const sourceP = progressAt(frame, fps, sourceStart);
  const sourceLine = easeAt(frame, sourceStart, 14);

  const indent = mark === 'quote-mark' ? 0 : theme.space(6);

  return (
    <div style={{ width, height, display: 'flex', alignItems: 'center', ...exitStyle(exit) }}>
      <div style={{ position: 'relative', paddingLeft: indent, maxWidth: width, boxSizing: 'border-box' }}>
        {mark === 'quote-mark' ? (
          <svg
            width={markW}
            height={markW * 0.8}
            viewBox="0 0 100 80"
            style={{
              display: 'block',
              marginBottom: theme.space(3),
              opacity: Math.min(1, markP * 1.5),
              transform: `scale(${0.4 + 0.6 * markP}) rotate(${(1 - markP) * -12}deg)`,
              transformOrigin: 'left bottom',
              overflow: 'visible',
            }}
          >
            {[0, 54].map((dx) => (
              <path
                key={dx}
                transform={`translate(${dx} 0)`}
                fill={theme.colors.primary}
                d="M23 80 C10 80 0 70 0 57 C0 38 10 18 34 2 L40 9 C27 20 21 31 21 37 C34 37 45 46 45 58 C45 70 35 80 23 80 Z"
              />
            ))}
          </svg>
        ) : (
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: theme.strokeWidth * 2,
              borderRadius: theme.strokeWidth,
              backgroundColor: theme.colors.primary,
              transform: `scaleY(${bar})`,
              transformOrigin: 'top',
            }}
          />
        )}
        <div
          style={{
            fontFamily: theme.fonts.heading,
            fontSize,
            fontWeight: theme.fontWeights.medium,
            lineHeight: theme.lineHeights.snug,
            letterSpacing: theme.letterSpacing.tight,
            color: theme.colors.text,
            maxWidth: theme.grid.spanWidth(10),
          }}
        >
          <WordReveal
            text={quote}
            frame={frame}
            fps={fps}
            startFrame={textStart}
            stagger={2}
            rise={18}
            styleFor={(_, i) =>
              hl && i >= hl[0] && i < hl[1] ? { color: theme.colors.primary, fontWeight: theme.fontWeights.bold } : undefined
            }
          />
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: theme.space(3),
            marginTop: theme.space(6),
            opacity: sourceP,
            transform: `translateY(${(1 - sourceP) * 16}px)`,
          }}
        >
          <div
            style={{
              width: theme.space(6) * sourceLine,
              height: theme.strokeWidth,
              borderRadius: theme.strokeWidth,
              backgroundColor: theme.colors.secondary,
            }}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space(0.5) }}>
            <span
              style={{
                fontFamily: theme.fonts.body,
                fontSize: theme.fontSizes.body,
                fontWeight: theme.fontWeights.semibold,
                color: theme.colors.text,
              }}
            >
              {source}
            </span>
            {role && (
              <span style={{ fontFamily: theme.fonts.body, fontSize: theme.fontSizes.label, color: theme.colors.textMuted }}>
                {role}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Quote;
