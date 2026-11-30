import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { entranceStyle, lifecycle, progressAt, staggerStart, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon } from '../shared/Icon';
import { cardStyle, clamp01, mixHex, withAlpha } from './uiKit';

export const manifest: ComponentManifest = {
  name: 'quiz-card',
  group: 'ui',
  oneLine: 'Multiple-choice question: one option gets picked, then right/wrong is revealed with a reason',
  useWhen: 'testing the viewer, a common misconception, "which one is it?", recap questions in a lesson',
  notIf: 'term on one side, answer on the other → flashcard; two sides of an argument → pros-cons',
  slots: ['question', 'options[2–4]', 'correctIndex', 'selectedIndex?', 'explanation?', 'kicker?'],
  options: { columns: ['1', '2'], pick: ['correct', 'wrong-then-correct', 'none'] },
  stagings: ['all-at-once', 'build-up', 'focus-and-fade'],
  cost: 3,
  recall: false,
};

export interface QuizCardProps extends LifecycleProps {
  question: string;
  options: string[];
  correctIndex: number;
  /** Option that gets "clicked" at `selectAt`. Omit to skip straight to the reveal. */
  selectedIndex?: number;
  /** Frames after startFrame when the option is picked. Default 50. */
  selectAt?: number;
  /** Frames after startFrame when right/wrong is revealed. Default selectAt + 26. */
  revealAt?: number;
  explanation?: string;
  /** Small uppercase line above the question. */
  kicker?: string;
  width?: number;
  columns?: 1 | 2;
}

const LETTERS = ['A', 'B', 'C', 'D'];

export const QuizCard: React.FC<QuizCardProps> = ({
  question,
  options,
  correctIndex,
  selectedIndex,
  selectAt = 50,
  revealAt,
  explanation,
  kicker,
  width = 880,
  columns = 1,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame }, 'snappy');
  const opts = options.slice(0, 4);
  const sw = theme.strokeWidth;
  const pickFrame = startFrame + selectAt;
  const revealFrame = startFrame + (revealAt ?? selectAt + 26);
  const picked = selectedIndex === undefined ? 0 : clamp01(progressAt(frame, fps, pickFrame, 'snappy'));
  const press = selectedIndex === undefined ? 0 : Math.sin(Math.min(1, Math.max(0, (frame - pickFrame) / 8)) * Math.PI);
  const reveal = clamp01(progressAt(frame, fps, revealFrame, 'snappy'));
  const revealPop = progressAt(frame, fps, revealFrame, 'bouncy');
  const explainP = progressAt(frame, fps, revealFrame + 12, 'smooth');
  const chip = theme.space(6);

  return (
    <div style={{ ...cardStyle, width, padding: theme.space(5), display: 'flex', flexDirection: 'column', gap: theme.space(3), ...entranceStyle('rise', enter, exit) }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space(1) }}>
        {kicker && (
          <div
            style={{
              color: theme.colors.primary,
              fontFamily: theme.fonts.heading,
              fontSize: theme.fontSizes.caption,
              fontWeight: theme.fontWeights.bold,
              letterSpacing: theme.letterSpacing.wide,
              textTransform: 'uppercase',
            }}
          >
            {kicker}
          </div>
        )}
        <div style={{ color: theme.colors.text, fontFamily: theme.fonts.heading, fontSize: theme.fontSizes.h3, fontWeight: theme.fontWeights.bold, lineHeight: theme.lineHeights.snug }}>
          {question}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${columns}, 1fr)`, gap: theme.space(2) }}>
        {opts.map((o, i) => {
          const p = progressAt(frame, fps, staggerStart(startFrame + 10, i, 5), 'snappy');
          const isCorrect = i === correctIndex;
          const isPicked = i === selectedIndex;
          const pick = isPicked ? picked : 0;
          const verdict = isCorrect ? theme.colors.positive : isPicked ? theme.colors.negative : undefined;
          // Outline: neutral → primary when picked → verdict color at reveal.
          let outline = mixHex(theme.colors.border, theme.colors.primary, pick);
          if (verdict) outline = mixHex(outline, verdict, reveal);
          const tint = verdict ? withAlpha(verdict, 0.14 * reveal) : withAlpha(theme.colors.primary, 0.1 * pick * (1 - reveal));
          const dim = !verdict ? reveal * 0.55 : 0;
          const scale = 1 - (isPicked ? press * 0.025 : 0) + (isCorrect ? (revealPop - reveal) * 0.04 : 0);
          const chipColor = verdict && reveal > 0.5 ? verdict : pick > 0.5 ? theme.colors.primary : undefined;
          return (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: theme.space(2),
                padding: `${theme.space(1.75)}px ${theme.space(2.5)}px`,
                borderRadius: theme.radius,
                backgroundColor: theme.colors.surfaceRaised,
                backgroundImage: `linear-gradient(${tint}, ${tint})`,
                boxShadow: `inset 0 0 0 ${sw}px ${outline}`,
                opacity: Math.min(1, p * 1.5) * (1 - dim),
                transform: `translateY(${(1 - p) * 24}px) scale(${scale})`,
              }}
            >
              <div
                style={{
                  width: chip,
                  height: chip,
                  flexShrink: 0,
                  borderRadius: theme.radius * 0.75,
                  backgroundColor: chipColor ?? theme.colors.surface,
                  color: chipColor ? theme.colors.background : theme.colors.textMuted,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: theme.fonts.mono,
                  fontSize: theme.fontSizes.label,
                  fontWeight: theme.fontWeights.bold,
                }}
              >
                {LETTERS[i]}
              </div>
              <div style={{ flex: 1, color: theme.colors.text, fontFamily: theme.fonts.body, fontSize: theme.fontSizes.label, fontWeight: theme.fontWeights.medium, lineHeight: theme.lineHeights.snug }}>
                {o}
              </div>
              <div style={{ width: theme.space(4.5), height: theme.space(4.5), flexShrink: 0, transform: `scale(${verdict ? revealPop : 0})` }}>
                {verdict && <Icon name={isCorrect ? 'circle-check' : 'circle-x'} size={theme.space(4.5)} color={verdict} />}
              </div>
            </div>
          );
        })}
      </div>

      {explanation && (
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: theme.space(1.5),
            paddingTop: theme.space(2.5),
            borderTop: `${sw / 2}px solid ${theme.colors.border}`,
            ...entranceStyle('rise', explainP),
          }}
        >
          <div style={{ flexShrink: 0, display: 'flex', paddingTop: theme.space(0.25) }}>
            <Icon name="lightbulb" size={theme.space(3.5)} color={theme.colors.positive} />
          </div>
          <div style={{ color: theme.colors.textMuted, fontFamily: theme.fonts.body, fontSize: theme.fontSizes.label, lineHeight: theme.lineHeights.snug }}>
            {explanation}
          </div>
        </div>
      )}
    </div>
  );
};

export default QuizCard;
