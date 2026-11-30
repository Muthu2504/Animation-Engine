import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon } from '../shared/Icon';
import { WordReveal } from '../text/textKit';
import { DiagramBox, mix, popAt, titleText, useDiagram, withAlpha } from '../diagrams/shared';
import { IconDisc, pillBox, tileBox, toneOf } from './nodeKit';

export const manifest: ComponentManifest = {
  name: 'compare',
  group: 'diagram',
  oneLine: 'Two things contrasted: each side a big card with an icon disc, a heading and a short sentence, joined by a glowing VS badge',
  useWhen: 'exactly two things are set against each other: A vs B, old vs new, problem vs solution',
  notIf: 'a slider reveal of the same picture → before-after; many features across options → comparison-table; pros and cons lists → pros-cons; three or more things → hub-spoke or card-grid',
  slots: ['left{title, text, icon?}', 'right{title, text, icon?}', 'winner?'],
  options: { layout: ['vs', 'side', 'stacked', 'diagonal'] },
  stagings: ['build-up', 'focus-and-fade'],
  cost: 3,
  recall: true,
};

export interface CompareSide {
  /** Short heading, e.g. "GET" or "Before". */
  title: string;
  /** What makes this side different: one sentence. */
  text: string;
  /** Lucide icon name shown on the disc. */
  icon?: string;
}

export interface CompareProps extends LifecycleProps {
  left: CompareSide;
  right: CompareSide;
  width: number;
  height: number;
  /** vs: two cards side by side with a VS badge. side: two open columns split by a divider. stacked: one above the other. diagonal: offset corner to corner. */
  layout?: 'vs' | 'side' | 'stacked' | 'diagonal';
  /** Marks one side as the better one: it glows and carries a pill, the other recedes. */
  winner?: 'left' | 'right';
  /** Text on the badge. Default "VS". */
  badge?: string;
  /** Text on the winner pill. Default "Better choice". */
  winnerLabel?: string;
}

const c = theme.colors;
type Box = [number, number, number, number];

export const Compare: React.FC<CompareProps> = ({ left, right, width, height, layout = 'vs', winner, badge = 'VS', winnerLabel = 'Better choice', ...rest }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit, start } = useDiagram(rest);
  const gap = theme.space(layout === 'side' ? 0 : 7);
  const badgeSize = theme.space(12);
  const cap = theme.space(54);

  let boxL: Box;
  let boxR: Box;
  if (layout === 'stacked') {
    const h = Math.min((height - gap) / 2, theme.space(32));
    const y0 = (height - (2 * h + gap)) / 2;
    boxL = [0, y0, width, h];
    boxR = [0, y0 + h + gap, width, h];
  } else if (layout === 'diagonal') {
    const w = width * 0.6;
    const h = height * 0.52;
    boxL = [0, 0, w, h];
    boxR = [width - w, height - h, w, h];
  } else if (layout === 'side') {
    const h = Math.min(height, cap);
    const y0 = (height - h) / 2;
    boxL = [0, y0, width / 2, h];
    boxR = [width / 2, y0, width / 2, h];
  } else {
    const w = (width - gap) / 2;
    const h = Math.min(height, cap);
    const y0 = (height - h) / 2;
    boxL = [0, y0, w, h];
    boxR = [w + gap, y0, w, h];
  }

  const side = (s: CompareSide, box: Box, isLeft: boolean, delay: number): React.ReactNode => {
    const tone = isLeft ? toneOf(0) : toneOf(1);
    const won = winner === (isLeft ? 'left' : 'right');
    const lost = winner !== undefined && !won;
    const pop = popAt(frame, fps, start + delay);
    const ghost = layout === 'side';
    const compact = box[3] < theme.space(36);
    const disc = compact ? theme.space(9) : theme.space(12);
    return (
      <div
        key={isLeft ? 'l' : 'r'}
        style={{
          ...(ghost ? { boxSizing: 'border-box' as const } : tileBox(won ? 1 : 0, { tone, accent: tone, radius: theme.radius * 1.5 })),
          ...(won ? { transform: 'none' } : { transform: 'none' }),
          position: 'absolute',
          left: box[0],
          top: box[1],
          width: box[2],
          height: box[3],
          overflow: 'hidden',
          padding: `${theme.space(compact ? 4 : 6)}px ${theme.space(6)}px`,
          ...(layout === 'vs' ? (isLeft ? { paddingRight: theme.space(6) + badgeSize / 2 - gap / 2 } : { paddingLeft: theme.space(6) + badgeSize / 2 - gap / 2 }) : {}),
          display: 'flex',
          flexDirection: 'column',
          gap: theme.space(compact ? 2 : 3),
          opacity: pop.opacity * (lost ? 0.62 : 1),
          transform: `scale(${pop.scale})`,
        }}
      >
        <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: theme.space(1.25), backgroundImage: `linear-gradient(90deg, ${tone}, ${mix(tone, c.tertiary, 0.55)})`, opacity: won ? 0.0 : 1 }} />
        <div style={{ position: 'absolute', right: -theme.space(5), bottom: -theme.space(6), opacity: 0.07 }}>
          {s.icon && <Icon name={s.icon} size={theme.space(34)} color={won ? c.onAccent : tone} />}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: theme.space(3), position: 'relative' }}>
          <IconDisc icon={s.icon} size={disc} tone={won ? c.onAccent : tone} solid={!won} style={won ? { backgroundColor: withAlpha(c.onAccent, 0.2), boxShadow: 'none', border: `${theme.strokeWidth}px solid ${withAlpha(c.onAccent, 0.5)}` } : undefined} />
          <div style={{ ...titleText, fontSize: theme.fontSizes.h2, fontWeight: theme.fontWeights.bold, lineHeight: theme.lineHeights.tight, letterSpacing: theme.letterSpacing.tight, color: won ? c.onAccent : c.text }}>{s.title}</div>
          {won && (
            <div style={{ ...pillBox(c.surface), marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: theme.space(1), padding: `${theme.space(0.75)}px ${theme.space(2)}px`, color: tone, fontFamily: theme.fonts.heading, fontSize: theme.fontSizes.label, fontWeight: theme.fontWeights.bold }}>
              <Icon name="badge-check" size={theme.fontSizes.label} color={tone} />
              {winnerLabel}
            </div>
          )}
        </div>
        <div style={{ position: 'relative', color: won ? c.onAccent : c.text, fontFamily: theme.fonts.body, fontSize: compact ? theme.fontSizes.body : theme.fontSizes.h3, fontWeight: theme.fontWeights.medium, lineHeight: theme.lineHeights.snug, textWrap: 'pretty' }}>
          <WordReveal text={s.text} frame={frame} fps={fps} startFrame={start + delay + 10} />
        </div>
      </div>
    );
  };

  const bp = popAt(frame, fps, start + 16);
  const bx = layout === 'stacked' ? width / 2 : layout === 'diagonal' ? boxL[0] + boxL[2] - badgeSize * 0.15 : boxR[0] - (layout === 'side' ? 0 : gap / 2);
  const by = layout === 'stacked' ? boxL[1] + boxL[3] + gap / 2 : layout === 'diagonal' ? (boxL[1] + boxL[3] + boxR[1]) / 2 : height / 2;
  const breathe = 1 + 0.05 * Math.sin((frame / 36) * Math.PI * 2);

  return (
    <DiagramBox width={width} height={height} exit={exit}>
      {side(left, boxL, true, 0)}
      {side(right, boxR, false, 6)}
      {layout === 'side' && (
        <div style={{ position: 'absolute', left: width / 2 - theme.strokeWidth / 2, top: height * 0.06, width: theme.strokeWidth, height: height * 0.88 * Math.min(1, bp.opacity), background: c.border, borderRadius: theme.strokeWidth }} />
      )}
      <div
        style={{
          ...titleText,
          position: 'absolute',
          left: bx - badgeSize / 2,
          top: by - badgeSize / 2,
          width: badgeSize,
          height: badgeSize,
          boxSizing: 'border-box',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundImage: `linear-gradient(135deg, ${c.primary}, ${mix(c.primary, c.tertiary, 0.55)})`,
          boxShadow: `${theme.shadows.raised}, 0 0 0 ${theme.space(1.25) * breathe}px ${withAlpha(c.primary, 0.2)}, 0 0 0 ${theme.space(2.75) * breathe}px ${withAlpha(c.primary, 0.09)}`,
          color: theme.onFill(c.primary),
          fontSize: theme.fontSizes.h3,
          fontWeight: theme.fontWeights.bold,
          letterSpacing: theme.letterSpacing.wide,
          opacity: bp.opacity,
          transform: `scale(${bp.scale})`,
        }}
      >
        {badge}
      </div>
    </DiagramBox>
  );
};

export default Compare;
