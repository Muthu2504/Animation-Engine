import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { durations, easeAt, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon } from '../shared/Icon';
import { cardStyle, toneColor, toneIcon, withAlpha, type Tone } from './uiKit';

export const manifest: ComponentManifest = {
  name: 'notification',
  group: 'ui',
  oneLine: 'Toast or banner sliding in with icon, title and body; can stack',
  useWhen: 'an alert, a system message, an event that "pops up", or a run of updates arriving',
  notIf: 'a status that changes in place → state-chip; a full chat → chat-thread',
  slots: ['items[{title, body?, variant?, icon?, at?}] (1–4)'],
  options: { variant: ['info', 'success', 'warning', 'error'], from: ['top', 'right', 'left'] },
  stagings: ['all-at-once', 'build-up'],
  cost: '1 per toast',
  recall: false,
};

export interface NotificationItem {
  title: string;
  body?: string;
  variant?: Tone;
  /** Lucide icon; defaults to the variant's icon. */
  icon?: string;
  /** Frames after startFrame when this toast slides in. Default: index × 14. */
  at?: number;
  /** Small right-aligned meta text, e.g. "now". */
  meta?: string;
}

export interface NotificationProps extends LifecycleProps {
  items: NotificationItem[];
  width?: number;
  /** Edge the toasts slide in from. */
  from?: 'top' | 'right' | 'left';
}

export const Notification: React.FC<NotificationProps> = ({ items, width = 640, from = 'top', startFrame = 0, exitFrame }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const iconBox = theme.space(8);

  return (
    <div style={{ width, display: 'flex', flexDirection: 'column', gap: theme.space(2.5) }}>
      {items.map((item, i) => {
        const at = startFrame + (item.at ?? i * 14);
        const p = progressAt(frame, fps, at, 'snappy');
        // Exits leave the way they came, last toast first.
        const x = exitFrame === undefined ? 0 : easeAt(frame, exitFrame + (items.length - 1 - i) * 3, durations.exit);
        const travel = (1 - p) * 120 + x * 60;
        const shift =
          from === 'top' ? `translateY(${-travel}px)` : `translateX(${from === 'right' ? travel : -travel}px)`;
        const tone = item.variant ?? 'info';
        const color = toneColor[tone];
        const iconP = progressAt(frame, fps, at + 5, 'bouncy');

        return (
          <div
            key={i}
            style={{
              ...cardStyle,
              boxShadow: theme.shadows.raised,
              backgroundColor: theme.colors.surfaceRaised,
              position: 'relative',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              gap: theme.space(2.5),
              padding: `${theme.space(2.5)}px ${theme.space(3)}px ${theme.space(2.5)}px ${theme.space(3.5)}px`,
              opacity: Math.min(1, p * 1.5) * (1 - x),
              transform: shift,
            }}
          >
            <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: theme.strokeWidth * 2, backgroundColor: color }} />
            <div
              style={{
                width: iconBox,
                height: iconBox,
                flexShrink: 0,
                borderRadius: theme.radius,
                backgroundColor: withAlpha(color, 0.16),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transform: `scale(${iconP})`,
              }}
            >
              <Icon name={item.icon ?? toneIcon[tone]} size={iconBox * 0.56} color={color} />
            </div>
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: theme.space(0.5) }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: theme.space(2) }}>
                <div
                  style={{
                    flex: 1,
                    color: theme.colors.text,
                    fontFamily: theme.fonts.heading,
                    fontSize: theme.fontSizes.label,
                    fontWeight: theme.fontWeights.semibold,
                    lineHeight: theme.lineHeights.snug,
                  }}
                >
                  {item.title}
                </div>
                {item.meta && (
                  <div style={{ color: theme.colors.textMuted, fontFamily: theme.fonts.mono, fontSize: theme.fontSizes.caption }}>
                    {item.meta}
                  </div>
                )}
              </div>
              {item.body && (
                <div
                  style={{
                    color: theme.colors.textMuted,
                    fontFamily: theme.fonts.body,
                    fontSize: theme.fontSizes.caption,
                    lineHeight: theme.lineHeights.snug,
                  }}
                >
                  {item.body}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default Notification;
