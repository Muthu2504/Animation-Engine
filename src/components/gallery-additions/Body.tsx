import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, lifecycle, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { WordReveal, exitStyle, findPhrase, splitWords } from '../text/textKit';
import { mix, titleText, withAlpha } from '../diagrams/shared';

export const manifest: ComponentManifest = {
  name: 'body',
  group: 'text',
  oneLine: 'A short paragraph with an accent bar and an optional kicker; it reveals word by word, with one key phrase highlighted',
  useWhen: 'two or three sentences of plain explanation that need no heading or box',
  notIf: 'one key sentence → big-statement or callout; a list → key-points; a term and meaning → definition',
  slots: ['text (1–4 sentences)', 'keyPhrase? (words to highlight)', 'kicker?'],
  options: { size: ['body', 'h3'], align: ['left', 'center'] },
  stagings: ['all-at-once', 'focus-and-fade'],
  cost: 1,
  recall: true,
};

export interface BodyProps extends LifecycleProps {
  text: string;
  /** Phrase inside `text` highlighted with the accent once revealed. */
  keyPhrase?: string;
  /** Small uppercase label above the paragraph. */
  kicker?: string;
  size?: 'body' | 'h3';
  align?: 'left' | 'center';
  width?: number;
}

export const Body: React.FC<BodyProps> = ({ text, keyPhrase, kicker, size = 'h3', align = 'left', width = theme.grid.spanWidth(8), startFrame = 0, exitFrame }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const key = findPhrase(splitWords(text), keyPhrase);
  const c = theme.colors;
  const bar = easeAt(frame, startFrame, 16);
  const left = align === 'left';
  return (
    <div style={{ width, display: 'flex', gap: theme.space(3.5), alignItems: 'stretch', justifyContent: left ? 'flex-start' : 'center', ...exitStyle(exit) }}>
      {left && <div style={{ flexShrink: 0, width: theme.space(1), borderRadius: theme.space(0.5), backgroundImage: `linear-gradient(180deg, ${c.primary}, ${mix(c.primary, c.tertiary, 0.5)})`, transform: `scaleY(${bar})`, transformOrigin: 'top' }} />}
      <div style={{ minWidth: 0, textAlign: align }}>
        {kicker && (
          <div style={{ ...titleText, color: c.primary, fontSize: theme.fontSizes.label, fontWeight: theme.fontWeights.bold, letterSpacing: theme.letterSpacing.wide, textTransform: 'uppercase', marginBottom: theme.space(1.5), opacity: bar }}>{kicker}</div>
        )}
        <div
          style={{
            color: c.text,
            fontFamily: theme.fonts.body,
            fontSize: size === 'h3' ? theme.fontSizes.h3 : theme.fontSizes.body,
            fontWeight: theme.fontWeights.regular,
            lineHeight: theme.lineHeights.normal,
            textWrap: 'pretty',
          }}
        >
          <WordReveal
            text={text}
            frame={frame}
            fps={fps}
            startFrame={startFrame + 4}
            styleFor={(_, i) => (key && i >= key[0] && i < key[1] ? { color: c.primary, fontWeight: theme.fontWeights.bold, textDecoration: 'underline', textDecorationColor: withAlpha(c.primary, 0.35), textDecorationThickness: '0.14em', textUnderlineOffset: '0.12em' } : undefined)}
          />
        </div>
      </div>
    </div>
  );
};

export default Body;
