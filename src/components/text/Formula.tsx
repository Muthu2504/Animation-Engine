import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, lifecycle, progressAt, staggerStart, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { DEFAULT_HEIGHT, DEFAULT_WIDTH, exitStyle } from './textKit';

export const manifest: ComponentManifest = {
  name: 'formula',
  group: 'text',
  oneLine: 'An equation or chemical reaction revealed term by term',
  useWhen: 'a maths, physics or chemistry relation; inputs → outputs written as symbols',
  notIf: 'a process with stages → a flow component; a single number → stat-counter',
  slots: ['terms[{text, label?, highlight?}] (operators like + = → are terms too)', 'title?'],
  options: { font: ['mono', 'heading'], reveal: ['term-by-term', 'all'], emphasis: ['highlight-term'] },
  stagings: ['build-up', 'focus-and-fade', 'big-type'],
  cost: 2,
  recall: true,
};

export interface FormulaTerm {
  text: string;
  /** Small caption under the term, e.g. "glucose". */
  label?: string;
  highlight?: boolean;
}

export interface FormulaProps extends LifecycleProps {
  terms: (string | FormulaTerm)[];
  title?: string;
  font?: 'mono' | 'heading';
  reveal?: 'term-by-term' | 'all';
  /** Frames between terms. */
  staggerFrames?: number;
  width?: number;
  height?: number;
}

const OPERATORS = new Set(['+', '-', '−', '=', '→', '⟶', '⇌', '↔', '×', '÷', '·', '<', '>', '≈', '≠', '≤', '≥']);
const isOperator = (t: string): boolean => OPERATORS.has(t.trim());

/** Rough advance width per character, in em, used to auto-fit long formulas (conservative). */
const CHAR_EM = { mono: 0.64, heading: 0.74 } as const;
const SMALL_GLYPHS = /[₀-₉⁰-⁹²³¹⁺⁻]/;
/** Width units of a term: sub/superscript digits count ~60% of a full glyph. */
const termUnits = (t: string): number => Array.from(t).reduce((n, ch) => n + (SMALL_GLYPHS.test(ch) ? 0.6 : 1), 0);

export const Formula: React.FC<FormulaProps> = ({
  terms,
  title,
  font = 'heading',
  reveal = 'term-by-term',
  staggerFrames = 8,
  width = DEFAULT_WIDTH,
  height = DEFAULT_HEIGHT,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });

  const list: FormulaTerm[] = terms.map((t) => (typeof t === 'string' ? { text: t } : t));
  const gap = theme.space(3);
  const termPad = theme.space(2);
  const units = list.reduce((n, t) => n + termUnits(t.text), 0);
  const fitted =
    (width - gap * (list.length - 1) - termPad * 2 * list.length - theme.space(8)) / Math.max(1, units * CHAR_EM[font]);
  const fontSize = Math.max(theme.fontSizes.h3, Math.min(theme.fontSizes.display, fitted));

  const titleP = progressAt(frame, fps, startFrame);
  const firstTerm = startFrame + (title ? 10 : 0);
  const stagger = reveal === 'term-by-term' ? staggerFrames : 2;
  const allIn = staggerStart(firstTerm, list.length - 1, stagger) + 14;
  const hasHighlight = list.some((t) => t.highlight);
  const focus = hasHighlight ? easeAt(frame, allIn + 6, 14) : 0;

  return (
    <div
      style={{
        width,
        height,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: theme.space(6),
        ...exitStyle(exit),
      }}
    >
      {title && (
        <div
          style={{
            fontFamily: theme.fonts.body,
            fontSize: theme.fontSizes.label,
            fontWeight: theme.fontWeights.semibold,
            letterSpacing: theme.letterSpacing.wide,
            textTransform: 'uppercase',
            color: theme.colors.textMuted,
            opacity: titleP,
            transform: `translateY(${(1 - titleP) * 16}px)`,
          }}
        >
          {title}
        </div>
      )}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'center', gap }}>
        {list.map((t, i) => {
          const op = isOperator(t.text);
          const p = progressAt(frame, fps, staggerStart(firstTerm, i, stagger), op ? 'smooth' : 'bouncy');
          const dim = t.highlight ? 1 : 1 - focus * 0.45;
          const hlScale = t.highlight ? 1 + focus * 0.06 : 1;
          return (
            <div
              key={i}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: theme.space(2),
                opacity: Math.min(1, p * 2) * dim,
                transform: `translateY(${(1 - p) * 30}px) scale(${(0.7 + 0.3 * p) * hlScale})`,
              }}
            >
              <div
                style={{
                  position: 'relative',
                  padding: `${theme.space(1)}px ${termPad}px`,
                  fontFamily: font === 'mono' ? theme.fonts.mono : theme.fonts.heading,
                  fontSize,
                  fontWeight: op ? theme.fontWeights.regular : font === 'mono' ? theme.fontWeights.medium : theme.fontWeights.bold,
                  lineHeight: theme.lineHeights.tight,
                  color: op ? theme.colors.textMuted : theme.colors.text,
                  whiteSpace: 'nowrap',
                }}
              >
                {t.highlight && (
                  <>
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        borderRadius: theme.radius,
                        backgroundColor: theme.colors.primary,
                        opacity: focus * 0.18,
                      }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        borderRadius: theme.radius,
                        border: `${theme.strokeWidth}px solid ${theme.colors.primary}`,
                        opacity: focus,
                        transform: `scale(${1.15 - 0.15 * focus})`,
                      }}
                    />
                  </>
                )}
                <span style={{ position: 'relative' }}>{t.text}</span>
              </div>
              {t.label && (
                <div
                  style={{
                    fontFamily: theme.fonts.body,
                    fontSize: theme.fontSizes.label,
                    fontWeight: t.highlight ? theme.fontWeights.semibold : theme.fontWeights.medium,
                    color: t.highlight && focus > 0.5 ? theme.colors.primary : theme.colors.textMuted,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {t.label}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Formula;
