/**
 * Focus scenes — a template with four variations, built ONLY from existing components: DemoCardRow (focus/demo),
 * Spotlight, Loupe, MarkerSweep, PulseRing and Accent (focus/). One item = one card; the focus visits them in turn.
 *   spotlight — the scene dims and a ringed window travels card to card
 *   loupe     — a magnifying glass glides over each card and enlarges its detail
 *   marker    — the items become a sentence; each key word is highlighted, underlined or circled as it is said
 *   pulse     — "look here": rings pulse from each card's icon with a small burst on the beat
 */
import React from 'react';
import { theme } from '../../theme/theme';
import type { ComponentManifest } from '../manifest';
import { DemoCardRow, demoCardRects, demoIconCenter } from '../focus/demo';
import { Spotlight } from '../focus/Spotlight';
import { Loupe } from '../focus/Loupe';
import { MarkerSweep } from '../focus/MarkerSweep';
import { PulseRing } from '../focus/PulseRing';
import { Accent } from '../focus/Accent';

export const FOCUS_VARIANTS = ['spotlight', 'loupe', 'marker', 'pulse'] as const;
export type FocusVariant = (typeof FOCUS_VARIANTS)[number];

export const manifest: ComponentManifest = {
  name: 'focus-scene',
  group: 'focus',
  oneLine: 'Walks the viewer\'s eye across 2–4 items: travelling spotlight, magnifying loupe, marker highlights, or pulsing "look here" rings',
  useWhen: 'several items are on screen and the narration talks about them one at a time',
  notIf: 'one overlay on your own scene → spotlight / loupe / marker-sweep / pulse-ring directly',
  slots: ['items[{title, detail?, icon}] (max 4)', 'heading?'],
  options: { variant: [...FOCUS_VARIANTS] },
  stagings: ['focus-and-fade'],
  cost: 3,
  recall: false,
};

export interface FocusItem { title: string; detail?: string; icon: string }
export interface FocusSceneProps { variant: FocusVariant; items: FocusItem[]; heading?: string; startFrame?: number }

const BEAT = 42;
export const focusSceneDuration = (n: number): number => 15 + Math.min(4, Math.max(1, n)) * BEAT + 60;

export const FocusScene: React.FC<FocusSceneProps> = ({ variant, items, heading, startFrame = 0 }) => {
  const list = items.slice(0, 4);
  const s = startFrame + 15;
  const at = (i: number): number => s + i * BEAT;
  const cards = list.map((it) => ({ icon: it.icon, title: it.title, note: it.detail ?? '' }));
  const row = <DemoCardRow cards={cards} title={heading} />;
  const rects = demoCardRects();

  if (variant === 'spotlight') {
    return <Spotlight startFrame={s} ring targets={rects.slice(0, list.length).map((rect, i) => ({ rect, at: at(i) }))}>{row}</Spotlight>;
  }
  if (variant === 'loupe') {
    return (
      <Loupe width={1920} height={1080} zoom={2.4} startFrame={s} targets={rects.slice(0, list.length).map((r, i) => ({ x: r.x + r.width / 2, y: r.y + r.height * 0.62, at: i * BEAT }))}>
        {row}
      </Loupe>
    );
  }
  if (variant === 'marker') {
    const kinds = ['highlight', 'underline', 'circle-scribble'] as const;
    return (
      <div style={{ position: 'absolute', left: 160, right: 160, top: 260, color: theme.colors.text, fontFamily: theme.fonts.body, fontSize: theme.fontSizes.h2, lineHeight: 1.6, fontWeight: theme.fontWeights.medium }}>
        {heading && <div style={{ fontFamily: theme.fonts.heading, fontSize: theme.fontSizes.h3, fontWeight: theme.fontWeights.bold, color: theme.colors.textMuted, marginBottom: theme.space(3) }}>{heading}</div>}
        {list.map((it, i) => (
          <React.Fragment key={i}>
            <MarkerSweep variant={kinds[i % 3]} color={i % 2 ? 'secondary' : 'primary'} startFrame={at(i)}>{it.title}</MarkerSweep>
            {it.detail ? ` ${it.detail}. ` : '. '}
          </React.Fragment>
        ))}
      </div>
    );
  }
  // pulse
  const bursts = ['pop', 'sparkle', 'shockwave', 'pop'] as const;
  return (
    <>
      {row}
      {rects.slice(0, list.length).map((r, i) => {
        const c = demoIconCenter(r);
        const last = i === list.length - 1;
        return (
          <React.Fragment key={i}>
            <PulseRing x={c.x} y={c.y} radius={72} color={i % 2 ? 'secondary' : 'primary'} startFrame={at(i)} exitFrame={last ? undefined : at(i + 1)} />
            <Accent type={bursts[i]} x={c.x} y={c.y - 90} size={80} color={i % 2 ? 'secondary' : 'primary'} startFrame={at(i) + 4} />
          </React.Fragment>
        );
      })}
    </>
  );
};

export default FocusScene;
