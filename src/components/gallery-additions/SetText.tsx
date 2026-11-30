import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, lifecycle, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { mix, withAlpha } from '../diagrams/shared';
import { accentColor, type AccentColor } from '../focus/util';

export const manifest: ComponentManifest = {
  name: 'set-text',
  group: 'focus',
  oneLine: 'A value changes in place: the old text lifts away, the new one drops in with a flash',
  useWhen: 'a status, a number or a word updates in the same spot (pending → paid, v1 → v2, 3 → 4)',
  notIf: 'a number that counts up smoothly → stat-counter; a word that is crossed out → strike; one text replaced by a whole new layout → scene-transition',
  slots: ['changes[{text, at}] (first one is shown from the start)'],
  options: { color: ['primary', 'secondary', 'positive', 'negative', 'text'], size: ['h2', 'h3', 'body', 'label'] },
  stagings: ['focus-and-fade'],
  cost: 1,
  recall: false,
};

export interface SetTextChange {
  text: string;
  /** Frame this value takes over. The first change is the starting value (its `at` is ignored). */
  at: number;
}

export interface SetTextProps extends LifecycleProps {
  changes: SetTextChange[];
  /** Colour of the flash and underline when the value changes. */
  color?: AccentColor;
  size?: 'h2' | 'h3' | 'body' | 'label';
  mono?: boolean;
}

export const SetText: React.FC<SetTextProps> = ({ changes, color = 'primary', size = 'h3', mono = false, startFrame = 0, exitFrame }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  if (changes.length === 0 || frame < startFrame) return null;
  const tone = accentColor(color);
  const fs = theme.fontSizes[size];
  const sorted = changes.map((c, i) => ({ ...c, at: i === 0 ? startFrame : c.at })).sort((a, b) => a.at - b.at);
  let k = 0;
  sorted.forEach((c, i) => {
    if (frame >= c.at) k = i;
  });
  const cur = sorted[k];
  const prev = k > 0 ? sorted[k - 1] : undefined;
  const e = prev ? easeAt(frame, cur.at, 14) : easeAt(frame, startFrame, 10);
  const flash = prev ? Math.max(0, 1 - (frame - cur.at) / 28) : 0;
  const widest = sorted.reduce((m, c) => Math.max(m, c.text.length), 0);
  const lift = fs * 0.7;
  const base: React.CSSProperties = {
    position: 'absolute',
    left: 0,
    top: 0,
    whiteSpace: 'nowrap',
    fontFamily: mono ? theme.fonts.mono : theme.fonts.heading,
    fontSize: fs,
    fontWeight: theme.fontWeights.bold,
    lineHeight: theme.lineHeights.tight,
  };

  const c = theme.colors;
  const hot = Math.min(1, flash * 2);
  const pillTop = mix(mix(c.surface, tone, 0.18), tone, hot);
  const pillBottom = mix(mix(c.surface, tone, 0.05), mix(tone, c.tertiary, 0.45), hot);
  const ink = hot > 0.6 ? theme.onFill(tone) : c.text;
  return (
    <div
      style={{
        position: 'relative',
        display: 'inline-block',
        boxSizing: 'border-box',
        padding: `${fs * 0.22}px ${fs * 0.55}px`,
        borderRadius: 999,
        backgroundImage: `linear-gradient(165deg, ${pillTop}, ${pillBottom})`,
        border: `${theme.strokeWidth / 2}px solid ${mix(mix(c.border, tone, 0.6), tone, hot)}`,
        boxShadow: `${theme.shadows.card}, 0 ${fs * 0.12 * hot}px ${fs * 0.5 * hot}px ${withAlpha(tone, 0.45 * hot)}, 0 0 0 ${fs * 0.14 * hot}px ${withAlpha(tone, 0.2 * hot)}`,
        opacity: 1 - exit,
        transform: `scale(${1 + 0.05 * Math.sin(hot * Math.PI)})`,
      }}
    >
      <div style={{ position: 'relative', minWidth: widest * 0.62 * fs, height: fs * 1.3, overflow: 'hidden' }}>
        {prev && e < 1 && <div style={{ ...base, color: c.textMuted, opacity: 1 - e, transform: `translateY(${-lift * e}px)` }}>{prev.text}</div>}
        <div style={{ ...base, color: prev ? ink : c.text, opacity: e, transform: `translateY(${prev ? lift * (1 - e) : 0}px)` }}>{cur.text}</div>
      </div>
    </div>
  );
};

export default SetText;
