import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { durations, easeAt, linearAt, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { accentColor, clamp01, withAlpha, type AccentName } from './helpers';

export const manifest: ComponentManifest = {
  name: 'caption-bar',
  group: 'layout',
  oneLine: 'Subtitle strip for the narration, with the word being spoken highlighted',
  useWhen: 'the narration should be readable on screen, word by word, at the bottom of the frame',
  notIf: 'naming a person or topic → lower-third; a designed headline → title-block',
  slots: ['text | words[{text, frame?}]'],
  options: {
    variant: ['pill', 'plain', 'karaoke'],
    color: ['primary', 'secondary', 'positive', 'negative', 'neutral'],
  },
  stagings: ['all-at-once', 'build-up', 'hero-fullbleed'],
  cost: 1,
  recall: false,
};

export type CaptionBarVariant = 'pill' | 'plain' | 'karaoke';

export interface CaptionWord {
  text: string;
  /** Frame (relative to `startFrame`) this word is spoken. Omit on all words for even spacing. */
  frame?: number;
}

export interface CaptionBarProps extends LifecycleProps {
  /** Plain sentence — split on spaces and evenly spaced. */
  text?: string;
  /** Words with optional frame timings. Wins over `text`. */
  words?: (string | CaptionWord)[];
  /** Spacing used when words carry no timings. */
  framesPerWord?: number;
  /** Words shown at once; the strip pages forward as narration moves on. */
  wordsPerLine?: number;
  variant?: CaptionBarVariant;
  color?: AccentName;
  /** Pin to the bottom-center of the nearest positioned parent (default). False = flow inline. */
  anchored?: boolean;
}

const C = theme.colors;
const PAGE_FADE = 4;

export const CaptionBar: React.FC<CaptionBarProps> = ({
  text,
  words,
  framesPerWord = 9,
  wordsPerLine = 7,
  variant = 'pill',
  color = 'primary',
  anchored = true,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const accent = accentColor(color);

  const raw: CaptionWord[] = (words ?? (text ?? '').split(/\s+/).filter(Boolean)).map((w) => (typeof w === 'string' ? { text: w } : w));
  const timed = raw.length > 0 && raw.every((w) => w.frame !== undefined);
  const times = raw.map((w, i) => (timed ? (w.frame ?? 0) : i * framesPerWord));
  const endTime = (i: number): number => times[i + 1] ?? (times[i] ?? 0) + framesPerWord;

  const rel = frame - startFrame;
  let current = -1;
  times.forEach((t, i) => {
    if (t <= rel) current = i;
  });
  const perPage = Math.max(1, wordsPerLine);
  const page = Math.floor(Math.max(0, current) / perPage);
  const pageStart = page * perPage;
  const pageWords = raw.slice(pageStart, pageStart + perPage);
  const pageIn = page === 0 ? 1 : linearAt(rel, times[pageStart] ?? 0, PAGE_FADE);

  const enter = progressAt(frame, fps, startFrame);
  const x = exitFrame === undefined ? 0 : easeAt(frame, exitFrame, durations.exit);

  const big = variant !== 'pill';
  const fontSize = big ? theme.fontSizes.h3 : theme.fontSizes.body;
  const chipPadX = theme.space(1.25);
  const chipPadY = theme.space(0.5);
  // Soft dark halo so un-boxed captions stay readable on any backdrop.
  const halo = `0 2px 12px ${withAlpha(C.background, 0.9)}, 0 0 2px ${withAlpha(C.background, 0.9)}`;

  const root: React.CSSProperties = anchored
    ? { position: 'absolute', left: 0, right: 0, bottom: theme.grid.marginY, display: 'flex', justifyContent: 'center' }
    : { position: 'relative', display: 'flex', justifyContent: 'center' };

  return (
    <div style={root}>
      <div
        style={{
          opacity: enter * (1 - x),
          transform: `translateY(${(1 - enter) * 32 + x * 12}px)`,
          display: 'inline-flex',
          alignItems: 'center',
          maxWidth: theme.grid.contentWidth,
          boxSizing: 'border-box',
          padding: variant === 'pill' ? `${theme.space(1.5)}px ${theme.space(3.5)}px` : 0,
          borderRadius: variant === 'pill' ? theme.space(6) : 0,
          backgroundColor: variant === 'pill' ? C.scrim : undefined,
          border: variant === 'pill' ? `${theme.strokeWidth / 2}px solid ${C.border}` : undefined,
          fontFamily: theme.fonts.body,
          fontSize,
          fontWeight: big ? theme.fontWeights.bold : theme.fontWeights.semibold,
          lineHeight: theme.lineHeights.snug,
          whiteSpace: 'nowrap',
        }}
      >
        <div style={{ display: 'flex', gap: big ? theme.space(1) : 0, opacity: pageIn }}>
          {pageWords.map((w, j) => {
            const i = pageStart + j;
            const t = times[i] ?? 0;
            const isCurrent = i === current;
            const spoken = i <= current;
            const hit = progressAt(frame, fps, startFrame + t, 'snappy');
            const fade = linearAt(rel, endTime(i), 3);

            if (variant === 'pill') {
              const chip = spoken ? (isCurrent ? linearAt(rel, t, 3) : 1 - fade) : 0;
              return (
                <span key={i} style={{ position: 'relative', padding: `${chipPadY}px ${chipPadX}px`, color: spoken ? C.text : C.textMuted }}>
                  <span style={{ position: 'absolute', inset: 0, borderRadius: theme.radius, backgroundColor: accent, opacity: chip }} />
                  <span style={{ position: 'relative', color: chip > 0.5 ? C.onAccent : undefined }}>{w.text}</span>
                </span>
              );
            }

            if (variant === 'plain') {
              const lift = isCurrent ? hit : 1 - fade;
              return (
                <span
                  key={i}
                  style={{
                    display: 'inline-block',
                    padding: `0 ${theme.space(0.5)}px`,
                    color: isCurrent ? accent : C.text,
                    opacity: spoken ? 1 : 0.55,
                    textShadow: halo,
                    transform: spoken ? `translateY(${-4 * lift}px) scale(${1 + 0.07 * lift})` : undefined,
                  }}
                >
                  {w.text}
                </span>
              );
            }

            // karaoke: the accent color sweeps through each word as it is sung.
            const fill = clamp01((rel - t) / Math.max(1, endTime(i) - t));
            return (
              <span key={i} style={{ position: 'relative', display: 'inline-block', padding: `0 ${theme.space(0.5)}px`, color: withAlpha(C.text, 0.62), textShadow: halo }}>
                {w.text}
                <span
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    padding: `0 ${theme.space(0.5)}px`,
                    color: accent,
                    textShadow: 'none',
                    clipPath: `inset(-10% ${(1 - fill) * 100}% -10% 0)`,
                  }}
                >
                  {w.text}
                </span>
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default CaptionBar;
