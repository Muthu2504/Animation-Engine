import React from 'react';
import { Img, useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { lifecycle, staggerStart, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { mix, popAt, titleText, withAlpha } from '../diagrams/shared';
import { IconDisc, tileBox, toneOf } from './nodeKit';

export const manifest: ComponentManifest = {
  name: 'card-grid',
  group: 'layout',
  oneLine: 'A collection of 2–9 tinted cards of equal weight, each with a glowing icon disc and a label; one can be the hero',
  useWhen: 'listing kinds, types, examples, options or methods that have no order and no ranking',
  notIf: 'ordered steps → process-steps; numbers to compare → bar-chart; one idea with parts → hub-spoke',
  slots: ['cards[{title, text?, icon?, image?}] (2–9)', 'hero? (index, for layout "feature")'],
  options: { layout: ['auto', 'feature', 'strip'] },
  stagings: ['build-up', 'focus-and-fade'],
  cost: '2 per card',
  recall: true,
};

export interface CardItem {
  title: string;
  /** One short line under the title. */
  text?: string;
  /** Lucide icon name. */
  icon?: string;
  /** A picture; without one the icon sits on a glowing disc. */
  image?: string;
}

export interface CardGridProps extends LifecycleProps {
  cards: CardItem[];
  width: number;
  height: number;
  /** auto: equal cards in rows. feature: one big card and 2–4 smaller ones beside it. strip: 2–4 cards in one row. */
  layout?: 'auto' | 'feature' | 'strip';
  /** Index of the big card for layout "feature". Default 0. */
  hero?: number;
  stagger?: number;
}

interface Slot {
  x: number;
  y: number;
  w: number;
  h: number;
  big: boolean;
  idx: number;
}

export const CardGrid: React.FC<CardGridProps> = ({ cards, width, height, layout = 'auto', hero = 0, stagger = 6, startFrame = 0, exitFrame }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const n = Math.min(cards.length, 9);
  if (n === 0) return null;
  const gap = theme.grid.gutter;
  const c = theme.colors;

  const boxes: Slot[] = [];
  if (layout === 'feature' && n >= 3) {
    const rest = Array.from({ length: n }, (_, i) => i).filter((i) => i !== hero);
    const bigW = (width - gap) * 0.55;
    const smallW = width - gap - bigW;
    const smallH = (height - gap * (rest.length - 1)) / rest.length;
    boxes.push({ x: 0, y: 0, w: bigW, h: height, big: true, idx: hero });
    rest.forEach((idx, k) => boxes.push({ x: bigW + gap, y: k * (smallH + gap), w: smallW, h: smallH, big: false, idx }));
  } else {
    const cols = layout === 'strip' ? n : n <= 3 ? n : n === 4 ? 2 : n <= 6 ? 3 : n <= 8 ? 4 : 3;
    const rows = Math.ceil(n / cols);
    const w = (width - gap * (cols - 1)) / cols;
    const h = (height - gap * (rows - 1)) / rows;
    for (let i = 0; i < n; i++) {
      const inRow = Math.min(cols, n - Math.floor(i / cols) * cols);
      const rowShift = ((cols - inRow) * (w + gap)) / 2; // centre a short last row
      boxes.push({ x: (i % cols) * (w + gap) + rowShift, y: Math.floor(i / cols) * (h + gap), w, h, big: false, idx: i });
    }
  }

  return (
    <div style={{ position: 'relative', width, height, opacity: 1 - exit }}>
      {boxes.map((b, order) => {
        const card = cards[b.idx];
        const tone = toneOf(b.idx);
        const at = staggerStart(startFrame, order, stagger);
        const pop = popAt(frame, fps, at);
        const stacked = b.h > 260 || b.big;
        const disc = stacked ? Math.min(b.h * (b.big ? 0.3 : 0.34), theme.space(b.big ? 22 : 16)) : Math.min(b.h - theme.space(5), theme.space(11));
        const breathe = b.big ? 1 + 0.03 * Math.sin((frame / 40) * Math.PI * 2) : 1;
        return (
          <div
            key={b.idx}
            style={{
              ...tileBox(0, { tone, radius: theme.radius * 1.4 }),
              position: 'absolute',
              left: b.x,
              top: b.y,
              width: b.w,
              height: b.h,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: stacked ? 'column' : 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: theme.space(stacked ? 2.5 : 3),
              padding: theme.space(stacked ? 3 : 2.5),
              opacity: pop.opacity,
              transform: `scale(${pop.scale})`,
            }}
          >
            {/* soft glow behind the disc */}
            <div style={{ position: 'absolute', left: stacked ? '50%' : theme.space(2.5) + disc / 2, top: stacked ? '38%' : '50%', width: disc * 2.6, height: disc * 2.6, marginLeft: -disc * 1.3, marginTop: -disc * 1.3, borderRadius: '50%', background: `radial-gradient(circle, ${withAlpha(tone, 0.22)}, ${withAlpha(tone, 0)} 70%)` }} />
            <div style={{ position: 'absolute', left: theme.space(2), top: theme.space(1.75), color: withAlpha(tone, 0.55), fontFamily: theme.fonts.mono, fontSize: theme.fontSizes.caption, fontWeight: theme.fontWeights.semibold }}>{String(b.idx + 1).padStart(2, '0')}</div>
            {card.image ? (
              <div style={{ position: 'relative', flexShrink: 0, ...(stacked ? { flex: 1, alignSelf: 'stretch' } : { width: disc, height: disc }), borderRadius: theme.radius, overflow: 'hidden', boxShadow: theme.shadows.card }}>
                <Img src={card.image} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
            ) : (
              <IconDisc icon={card.icon} size={disc * breathe} tone={tone} />
            )}
            <div style={{ position: 'relative', textAlign: stacked ? 'center' : 'left', minWidth: 0 }}>
              <div style={{ ...titleText, fontSize: b.big ? theme.fontSizes.h2 : stacked ? theme.fontSizes.h3 : theme.fontSizes.body, fontWeight: theme.fontWeights.bold, lineHeight: theme.lineHeights.tight }}>{card.title}</div>
              {card.text && <div style={{ color: mix(c.textMuted, c.text, 0.25), fontFamily: theme.fonts.body, fontSize: b.big ? theme.fontSizes.body : theme.fontSizes.label, lineHeight: theme.lineHeights.snug, marginTop: theme.space(0.75) }}>{card.text}</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default CardGrid;
