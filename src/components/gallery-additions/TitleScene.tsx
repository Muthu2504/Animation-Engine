import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { staggerStart, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { TitleBlock } from '../text/TitleBlock';
import { splitWords, wordRevealLength } from '../text/textKit';
import { popAt, riseAt, titleText, withAlpha } from '../diagrams/shared';
import { IconDisc, toneOf } from './nodeKit';

export const manifest: ComponentManifest = {
  name: 'title-scene',
  group: 'text',
  oneLine: 'The opening scene: a big title block with a soft glow and up to three glowing labelled icon discs',
  useWhen: 'the first scene of a video: say what it is about, with at most three small visuals',
  notIf: 'a closing takeaway → big-statement or callout; a chapter break → chapter-card; a title with no visuals → title-block',
  slots: ['title', 'subtitle?', 'kicker?', 'items[{icon, label}] (0–3)'],
  options: { layout: ['center', 'left', 'split'] },
  stagings: ['build-up'],
  cost: 2,
  recall: true,
};

export interface TitleSceneItem {
  icon: string;
  label: string;
}

export interface TitleSceneProps extends LifecycleProps {
  title: string;
  subtitle?: string;
  kicker?: string;
  items?: TitleSceneItem[];
  /** center: title with the icons in a row below. left: title left, icons stacked beside it. split: title and icons in equal halves. */
  layout?: 'center' | 'left' | 'split';
  width: number;
  height: number;
}

const TitleIcon: React.FC<{ item: TitleSceneItem; index: number; size: number; at: number }> = ({ item, index, size, at }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = popAt(frame, fps, at);
  const r = riseAt(frame, fps, at + 5);
  const tone = toneOf(index);
  const breathe = 1 + 0.03 * Math.sin(((frame - at) / 40 + index) * Math.PI * 2);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: theme.space(2), opacity: pop.opacity, transform: `scale(${pop.scale * breathe})` }}>
      <div style={{ position: 'relative' }}>
        <div style={{ position: 'absolute', left: '50%', top: '50%', width: size * 1.9, height: size * 1.9, marginLeft: -size * 0.95, marginTop: -size * 0.95, borderRadius: '50%', background: `radial-gradient(circle, ${withAlpha(tone, 0.22)}, ${withAlpha(tone, 0)} 70%)` }} />
        <IconDisc icon={item.icon} size={size} tone={tone} />
      </div>
      <div style={{ ...titleText, fontSize: theme.fontSizes.body, fontWeight: theme.fontWeights.bold, opacity: r.opacity, transform: `translateY(${r.shift * 10}px)` }}>{item.label}</div>
    </div>
  );
};

export const TitleScene: React.FC<TitleSceneProps> = ({ title, subtitle, kicker, items = [], layout = 'center', width, height, startFrame = 0, exitFrame }) => {
  const list = items.slice(0, 3);
  const centered = layout === 'center';
  // Icons come in once the headline has landed.
  const iconsAt = startFrame + (kicker ? 8 : 0) + wordRevealLength(splitWords(title).length) + 10;
  const headW = centered ? width : layout === 'split' ? width / 2 : width * 0.58;
  const headH = centered ? (list.length ? height * 0.6 : height) : height;
  const disc = theme.space(centered ? 14 : 12);

  const icons =
    list.length > 0 ? (
      <div style={{ display: 'flex', flexDirection: centered ? 'row' : 'column', gap: theme.space(centered ? 12 : 6), alignItems: 'center', justifyContent: 'center' }}>
        {list.map((it, i) => (
          <TitleIcon key={i} item={it} index={i} size={disc} at={staggerStart(iconsAt, i, 8)} />
        ))}
      </div>
    ) : null;

  return (
    <div style={{ position: 'relative', width, height, display: 'flex', flexDirection: centered ? 'column' : 'row', alignItems: 'center', justifyContent: centered ? 'center' : 'space-between', gap: centered ? theme.space(8) : 0 }}>
      <div style={{ position: 'absolute', left: centered ? width * 0.15 : -width * 0.05, top: -height * 0.1, width: width * 0.7, height: height * 0.8, borderRadius: '50%', background: `radial-gradient(ellipse, ${withAlpha(theme.colors.primary, 0.1)}, ${withAlpha(theme.colors.primary, 0)} 68%)`, pointerEvents: 'none' }} />
      <TitleBlock headline={title} subtitle={subtitle} kicker={kicker} align={centered ? 'center' : 'left'} size={centered ? 'hero' : 'scene'} width={headW} height={headH} startFrame={startFrame} exitFrame={exitFrame} />
      {icons && <div style={centered ? { position: 'relative' } : { position: 'relative', width: width - headW, display: 'flex', justifyContent: 'center' }}>{icons}</div>}
    </div>
  );
};

export default TitleScene;
