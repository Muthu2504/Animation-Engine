import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { lifecycle, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { WordReveal, findPhrase, splitWords } from '../text/textKit';
import { mix, popAt, titleText, withAlpha } from '../diagrams/shared';
import { IconDisc, tileBox } from './nodeKit';

export const manifest: ComponentManifest = {
  name: 'callout',
  group: 'text',
  oneLine: 'A key takeaway on a tinted card with a glowing icon disc and an accent bar; the sentence reveals word by word',
  useWhen: 'one sentence the viewer must remember, set apart from the rest of the scene',
  notIf: 'a full-screen statement → big-statement; a small side remark → note; a quote with a source → quote',
  slots: ['text', 'label? (e.g. "Key takeaway")', 'icon?', 'keyPhrase?'],
  options: { tone: ['primary', 'secondary', 'positive', 'negative'] },
  stagings: ['all-at-once'],
  cost: 1,
  recall: true,
};

export interface CalloutProps extends LifecycleProps {
  text: string;
  /** Small heading above the sentence. */
  label?: string;
  /** Icon on the disc. Default a lightbulb. */
  icon?: string;
  tone?: 'primary' | 'secondary' | 'positive' | 'negative';
  /** Phrase inside `text` highlighted with the accent. */
  keyPhrase?: string;
  width?: number;
}

export const Callout: React.FC<CalloutProps> = ({ text, label, icon = 'lightbulb', tone = 'primary', keyPhrase, width = theme.grid.spanWidth(9), startFrame = 0, exitFrame }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const key = findPhrase(splitWords(text), keyPhrase);
  const accent = theme.colors[tone];
  const pop = popAt(frame, fps, startFrame);
  return (
    <div
      style={{
        ...tileBox(0, { tone: accent, radius: theme.radius * 1.5 }),
        position: 'relative',
        width,
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        gap: theme.space(4),
        padding: `${theme.space(5)}px ${theme.space(6)}px ${theme.space(5)}px ${theme.space(5)}px`,
        opacity: pop.opacity * (1 - exit),
        transform: `scale(${0.97 + 0.03 * pop.scale}) translateY(${exit * 12}px)`,
      }}
    >
      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: theme.space(1.25), backgroundImage: `linear-gradient(180deg, ${accent}, ${mix(accent, theme.colors.tertiary, 0.5)})` }} />
      <div style={{ position: 'absolute', right: -theme.space(4), top: -theme.space(5), width: theme.space(26), height: theme.space(26), borderRadius: '50%', background: `radial-gradient(circle, ${withAlpha(accent, 0.18)}, ${withAlpha(accent, 0)} 70%)` }} />
      <IconDisc icon={icon} size={theme.space(10)} tone={accent} />
      <div style={{ position: 'relative', minWidth: 0 }}>
        {label && (
          <div style={{ ...titleText, color: accent, fontSize: theme.fontSizes.label, fontWeight: theme.fontWeights.bold, letterSpacing: theme.letterSpacing.wide, textTransform: 'uppercase', marginBottom: theme.space(1.25) }}>{label}</div>
        )}
        <div style={{ ...titleText, color: theme.colors.text, fontSize: theme.fontSizes.h3, fontWeight: theme.fontWeights.semibold, lineHeight: theme.lineHeights.snug, textWrap: 'pretty' }}>
          <WordReveal
            text={text}
            frame={frame}
            fps={fps}
            startFrame={startFrame + 8}
            styleFor={(_, i) => (key && i >= key[0] && i < key[1] ? { color: accent, fontWeight: theme.fontWeights.bold, textDecoration: 'underline', textDecorationColor: withAlpha(accent, 0.35), textDecorationThickness: '0.14em', textUnderlineOffset: '0.12em' } : undefined)}
          />
        </div>
      </div>
    </div>
  );
};

export default Callout;
