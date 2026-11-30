import React from 'react';
import { interpolateColors, useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, entranceStyle, lifecycle, linearAt, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { DEFAULT_HEIGHT, DEFAULT_WIDTH, WordReveal, exitStyle, splitWords, wordRevealLength } from './textKit';

export const manifest: ComponentManifest = {
  name: 'title-block',
  group: 'text',
  oneLine: 'Kicker + big headline + subtitle',
  useWhen: 'opening a scene or chapter; naming the topic',
  notIf: 'one idea to remember → big-statement; introducing a word → definition',
  slots: ['headline', 'kicker?', 'subtitle?'],
  options: {
    align: ['left', 'center'],
    size: ['hero', 'scene'],
    entrance: ['write', 'word-by-word', 'slam'],
  },
  stagings: ['hero-fullbleed', 'big-type', 'all-at-once'],
  cost: '1–3 (1 per line)',
  recall: true,
};

export type TitleEntrance = 'write' | 'word-by-word' | 'slam';

export interface TitleBlockProps extends LifecycleProps {
  headline: string;
  kicker?: string;
  subtitle?: string;
  align?: 'left' | 'center';
  /** hero = display type, scene = h1. */
  size?: 'hero' | 'scene';
  entrance?: TitleEntrance;
  width?: number;
  height?: number;
}

/** Frames between written characters, capped so long headlines still finish in ~1.2s. */
const writeRate = (chars: number): number => Math.min(1.2, 36 / Math.max(1, chars));
const CHAR_FADE = 6;

/** Headline that "writes" itself character by character; fresh characters flash the accent colour. */
const WrittenText: React.FC<{ text: string; frame: number; start: number }> = ({ text, frame, start }) => {
  const rate = writeRate(text.length);
  let charIndex = 0;
  const words = splitWords(text);
  return (
    <>
      {words.map((w, wi) => {
        const wordStart = charIndex;
        charIndex += w.length + 1;
        return (
          <React.Fragment key={wi}>
            {wi > 0 ? ' ' : null}
            <span style={{ whiteSpace: 'nowrap' }}>
              {Array.from(w).map((ch, ci) => {
                const t = linearAt(frame, start + (wordStart + ci) * rate, CHAR_FADE);
                return (
                  <span
                    key={ci}
                    style={{
                      opacity: t,
                      color: interpolateColors(t, [0, 0.5, 1], [theme.colors.primary, theme.colors.primary, theme.colors.text]),
                    }}
                  >
                    {ch}
                  </span>
                );
              })}
            </span>
          </React.Fragment>
        );
      })}
    </>
  );
};

export const TitleBlock: React.FC<TitleBlockProps> = ({
  headline,
  kicker,
  subtitle,
  align = 'left',
  size = 'scene',
  entrance = 'word-by-word',
  width = DEFAULT_WIDTH,
  height = DEFAULT_HEIGHT,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });

  const centered = align === 'center';
  const headlineSize = size === 'hero' ? theme.fontSizes.display : theme.fontSizes.h1;

  // ── Timeline (fixed lengths; only the hold stretches) ──
  const kickerStart = startFrame;
  const headlineStart = startFrame + (kicker ? 8 : 0);
  const headlineLength =
    entrance === 'write'
      ? headline.length * writeRate(headline.length) + CHAR_FADE
      : entrance === 'word-by-word'
        ? wordRevealLength(splitWords(headline).length)
        : 12;
  const subtitleStart = headlineStart + headlineLength - 4;

  const kickerP = progressAt(frame, fps, kickerStart);
  const kickerBar = easeAt(frame, kickerStart, 14);
  const subtitleP = progressAt(frame, fps, subtitleStart);

  let headlineBody: React.ReactNode;
  let headlineStyle: React.CSSProperties = {};
  if (entrance === 'write') {
    headlineBody = <WrittenText text={headline} frame={frame} start={headlineStart} />;
  } else if (entrance === 'word-by-word') {
    headlineBody = <WordReveal text={headline} frame={frame} fps={fps} startFrame={headlineStart} rise={headlineSize * 0.35} />;
  } else {
    const p = progressAt(frame, fps, headlineStart, 'snappy');
    headlineBody = headline;
    // tiny decaying shake right after impact
    const since = frame - headlineStart - 6;
    const shake = since > 0 && since < 14 ? Math.sin(since * 2.4) * (14 - since) * 0.6 : 0;
    const base = entranceStyle('slam', p);
    headlineStyle = {
      ...base,
      transform: `${base.transform ?? ''} translateX(${shake}px)`,
      transformOrigin: centered ? 'center' : 'left center',
    };
  }

  return (
    <div
      style={{
        width,
        height,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: centered ? 'center' : 'flex-start',
        textAlign: centered ? 'center' : 'left',
        gap: theme.space(3),
        ...exitStyle(exit),
      }}
    >
      {kicker && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: theme.space(2),
            opacity: kickerP,
            transform: `translateY(${(1 - kickerP) * 16}px)`,
          }}
        >
          <div
            style={{
              width: theme.space(6) * kickerBar,
              height: theme.strokeWidth,
              borderRadius: theme.strokeWidth,
              backgroundColor: theme.colors.primary,
            }}
          />
          <span
            style={{
              fontFamily: theme.fonts.body,
              fontSize: theme.fontSizes.label,
              fontWeight: theme.fontWeights.semibold,
              letterSpacing: theme.letterSpacing.wide,
              textTransform: 'uppercase',
              color: theme.colors.primary,
            }}
          >
            {kicker}
          </span>
          {centered && (
            <div
              style={{
                width: theme.space(6) * kickerBar,
                height: theme.strokeWidth,
                borderRadius: theme.strokeWidth,
                backgroundColor: theme.colors.primary,
              }}
            />
          )}
        </div>
      )}
      <div
        style={{
          fontFamily: theme.fonts.heading,
          fontSize: headlineSize,
          fontWeight: theme.fontWeights.bold,
          lineHeight: theme.lineHeights.tight,
          letterSpacing: theme.letterSpacing.tight,
          color: theme.colors.text,
          maxWidth: width,
          textWrap: 'balance',
          ...headlineStyle,
        }}
      >
        {headlineBody}
      </div>
      {subtitle && (
        <div
          style={{
            fontFamily: theme.fonts.body,
            fontSize: size === 'hero' ? theme.fontSizes.h3 : theme.fontSizes.body,
            fontWeight: theme.fontWeights.regular,
            lineHeight: theme.lineHeights.normal,
            color: theme.colors.textMuted,
            maxWidth: Math.min(width, theme.grid.spanWidth(9)),
            textWrap: 'balance',
            marginTop: theme.space(1),
            opacity: subtitleP,
            transform: `translateY(${(1 - subtitleP) * 20}px)`,
          }}
        >
          {subtitle}
        </div>
      )}
    </div>
  );
};

export default TitleBlock;
