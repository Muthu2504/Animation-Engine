/**
 * Small shared helpers for the Text group (word reveals, exit style, sizing).
 * Not a component — no manifest.
 */
import React from 'react';
import type { CSSProperties } from 'react';
import { progressAt, durations, type SpringName } from '../../motion/motion';
import { theme } from '../../theme/theme';

/** Default frames between consecutive words in a word-by-word reveal. */
export const WORD_STAGGER = 3;

/** Default box for text components: the full grid content area. */
export const DEFAULT_WIDTH = theme.grid.contentWidth;
export const DEFAULT_HEIGHT = theme.grid.contentHeight;

export const splitWords = (text: string): string[] => text.split(/\s+/).filter(Boolean);

/** Frame (relative to the reveal start) when a word-by-word reveal of `count` words has landed. */
export const wordRevealLength = (count: number, stagger: number = WORD_STAGGER): number =>
  Math.max(0, count - 1) * stagger + durations.enter;

/** Whole-component exit: quick fade + slight drop (matches motion.entranceStyle exits). */
export const exitStyle = (exit: number): CSSProperties => ({
  opacity: 1 - exit,
  transform: exit > 0 ? `translateY(${exit * 12}px)` : undefined,
});

/** Style for one word entering at `start`: fade + rise. */
export const wordStyle = (
  frame: number,
  fps: number,
  start: number,
  rise: number = 28,
  springName: SpringName = 'smooth',
): CSSProperties => {
  const p = progressAt(frame, fps, start, springName);
  return {
    display: 'inline-block',
    opacity: p,
    transform: `translateY(${(1 - p) * rise}px)`,
  };
};

export interface WordRevealProps {
  text: string;
  frame: number;
  fps: number;
  startFrame: number;
  stagger?: number;
  rise?: number;
  /** Extra style per word (e.g. colour a key word). */
  styleFor?: (word: string, index: number) => CSSProperties | undefined;
}

/** Splits `text` into words and staggers each word's fade + rise. Wraps naturally. */
export const WordReveal: React.FC<WordRevealProps> = ({
  text,
  frame,
  fps,
  startFrame,
  stagger = WORD_STAGGER,
  rise,
  styleFor,
}) => {
  const words = splitWords(text);
  return (
    <>
      {words.map((w, i) => (
        <React.Fragment key={i}>
          {i > 0 ? ' ' : null}
          <span style={{ ...wordStyle(frame, fps, startFrame + i * stagger, rise), ...styleFor?.(w, i) }}>{w}</span>
        </React.Fragment>
      ))}
    </>
  );
};

/** Lowercase, strip punctuation — for matching key words/phrases. */
export const normalizeWord = (w: string): string => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

/** Index range [from, to) of `phrase` inside `words`, or null. */
export const findPhrase = (words: string[], phrase: string | undefined): [number, number] | null => {
  if (!phrase) return null;
  const target = splitWords(phrase).map(normalizeWord);
  if (target.length === 0) return null;
  for (let i = 0; i + target.length <= words.length; i++) {
    if (target.every((t, j) => normalizeWord(words[i + j]) === t)) return [i, i + target.length];
  }
  return null;
};
