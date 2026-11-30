import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme, type GridRect } from '../../theme/theme';
import { easeAt, lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon } from '../shared/Icon';
import { mix, withAlpha } from '../diagrams/shared';
import { IconDisc, edgePill } from './nodeKit';

export const manifest: ComponentManifest = {
  name: 'status-mark',
  group: 'focus',
  oneLine: 'Tints an element green or red and pops a tick or cross badge on its corner',
  useWhen: 'saying an item passed or failed, is correct or wrong, is allowed or blocked',
  notIf: 'a standing label on a chip → state-chip; crossing something out → strike; the item should wobble → shake',
  slots: ['rect{x,y,width,height}', 'status (ok | fail)', 'label?'],
  options: { status: ['ok', 'fail'] },
  stagings: ['focus-and-fade', 'build-up'],
  cost: 1,
  recall: false,
};

export interface StatusMarkProps extends LifecycleProps {
  /** The element to mark, in the parent's coordinates. */
  rect: GridRect;
  status?: 'ok' | 'fail';
  /** Short word beside the badge, e.g. "Verified". */
  label?: string;
}

export const StatusMark: React.FC<StatusMarkProps> = ({ rect, status = 'ok', label, startFrame = 0, exitFrame }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  if (frame < startFrame) return null;
  const tone = status === 'ok' ? theme.colors.positive : theme.colors.negative;
  const tint = easeAt(frame, startFrame, 14);
  const pop = progressAt(frame, fps, startFrame + 6, 'bouncy');
  const bs = theme.space(5.5);

  return (
    <div style={{ position: 'absolute', left: rect.x, top: rect.y, width: rect.width, height: rect.height, opacity: 1 - exit, pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', inset: 0, borderRadius: theme.radius, backgroundImage: `linear-gradient(165deg, ${withAlpha(tone, 0.22)}, ${withAlpha(mix(tone, theme.colors.tertiary, 0.4), 0.06)})`, opacity: tint }} />
      <div style={{ position: 'absolute', inset: 0, boxSizing: 'border-box', borderRadius: theme.radius, border: `${theme.strokeWidth}px solid ${tone}`, boxShadow: `0 0 0 ${theme.space(1)}px ${withAlpha(tone, 0.16)}, 0 ${theme.space(1.5)}px ${theme.space(4)}px ${withAlpha(tone, 0.35)}`, opacity: tint }} />
      <div style={{ position: 'absolute', right: -bs / 2.4, top: -bs / 2.4, transform: `scale(${pop})`, opacity: Math.min(1, pop * 2), filter: `drop-shadow(0 0 ${theme.space(1.5)}px ${withAlpha(tone, 0.55)})` }}>
        <IconDisc strong icon={status === 'ok' ? 'check' : 'x'} size={bs} tone={tone} />
      </div>
      {label && (
        <div style={{ ...edgePill(tone, 0), position: 'absolute', left: '50%', bottom: -theme.space(1.5), transform: `translate(-50%, 100%) scale(${pop})`, opacity: pop, fontSize: theme.fontSizes.label }}>
          <Icon name={status === 'ok' ? 'check' : 'x'} size={theme.fontSizes.caption} color={tone} style={{ marginRight: theme.space(0.75) }} />{label}
        </div>
      )}
    </div>
  );
};

export default StatusMark;
