import React from 'react';
import { theme } from '../../theme/theme';
import { easeAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon } from '../shared/Icon';
import { clamp, DiagramBox, hairline, lerp, useDiagram, withAlpha } from './shared';

export const manifest: ComponentManifest = {
  name: 'before-after',
  group: 'diagram',
  oneLine: 'Two states of the same scene; a slider wipes across to reveal the "after"',
  useWhen: 'showing the change something makes: before vs after, without vs with, then vs now',
  notIf: 'two different things side by side → comparison-table or scale-balance; more than two states → timeline',
  slots: ['before (visual)', 'after (visual)', 'beforeLabel?', 'afterLabel?'],
  options: { settle: ['middle', 'none'] },
  stagings: ['split-reveal', 'all-at-once'],
  cost: 4,
  recall: false,
};

export interface BeforeAfterProps extends LifecycleProps {
  /** Both states are drawn at the full width × height, one over the other. */
  before: React.ReactNode;
  after: React.ReactNode;
  beforeLabel?: string;
  afterLabel?: string;
  width: number;
  height: number;
  /** Frame the divider starts moving. Default: shortly after the entrance. */
  wipeAt?: number;
  /** Fixed length of the wipe. */
  wipeFrames?: number;
  /** After the reveal, slide back to this split (0–1 from the left) so both states stay visible. `none` stays fully revealed. */
  settle?: number | 'none';
}

const c = theme.colors;

export const BeforeAfter: React.FC<BeforeAfterProps> = ({
  before,
  after,
  beforeLabel = 'Before',
  afterLabel = 'After',
  width,
  height,
  wipeAt,
  wipeFrames = 40,
  settle = 0.5,
  ...rest
}) => {
  const { frame, enter, exit, start } = useDiagram(rest);
  const wipeStart = wipeAt ?? start + 30;
  const revealed = 0.04;
  const wipe = easeAt(frame, wipeStart, wipeFrames);
  const back = settle === 'none' ? 0 : easeAt(frame, wipeStart + wipeFrames + 24, 24);
  // Divider position from the left: "before" is on its left, "after" on its right.
  const split = lerp(lerp(1, revealed, wipe), settle === 'none' ? revealed : settle, back);
  const x = clamp(split, 0, 1) * width;
  const handle = theme.space(7);

  const chip = (text: string, side: 'left' | 'right', room: number): React.ReactNode => (
    <div
      style={{
        position: 'absolute',
        top: theme.space(2.5),
        [side]: theme.space(2.5),
        padding: `${theme.space(0.75)}px ${theme.space(2)}px`,
        backgroundColor: withAlpha(c.background, 0.82),
        border: `${hairline()}px solid ${c.border}`,
        borderRadius: theme.radius,
        color: c.text,
        fontSize: theme.fontSizes.caption,
        fontWeight: theme.fontWeights.semibold,
        letterSpacing: theme.letterSpacing.wide,
        textTransform: 'uppercase',
        whiteSpace: 'nowrap',
        opacity: clamp((room - theme.space(8)) / theme.space(14), 0, 1),
      }}
    >
      {text}
    </div>
  );

  return (
    <DiagramBox width={width} height={height} exit={exit}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: theme.radius,
          overflow: 'hidden',
          backgroundColor: c.surface,
          boxShadow: theme.shadows.card,
          opacity: enter,
          transform: `scale(${0.97 + 0.03 * enter})`,
        }}
      >
        <div style={{ position: 'absolute', inset: 0, clipPath: `inset(0 ${width - x}px 0 0)` }}>{before}</div>
        <div style={{ position: 'absolute', inset: 0, clipPath: `inset(0 0 0 ${x}px)` }}>{after}</div>
        {chip(beforeLabel, 'left', x)}
        {chip(afterLabel, 'right', width - x)}
        {/* Divider + handle */}
        <div
          style={{
            position: 'absolute',
            left: x - theme.strokeWidth / 2,
            top: 0,
            width: theme.strokeWidth,
            height,
            backgroundColor: c.text,
            boxShadow: theme.shadows.card,
            opacity: clamp(Math.min(x, width - x) / theme.space(2) + 0.35, 0, 1),
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: clamp(x, handle / 2, width - handle / 2) - handle / 2,
            top: height / 2 - handle / 2,
            width: handle,
            height: handle,
            borderRadius: '50%',
            backgroundColor: c.text,
            boxShadow: theme.shadows.raised,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="chevrons-left-right" size={handle * 0.55} color={c.background} />
        </div>
      </div>
      <div style={{ position: 'absolute', inset: 0, borderRadius: theme.radius, border: `${hairline()}px solid ${c.border}`, opacity: enter }} />
    </DiagramBox>
  );
};

export default BeforeAfter;
