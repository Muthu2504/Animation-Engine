import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { measure, slicePath, toPathD, toneColor, withAlpha, type Pt, type Tone } from './geometry';

export const manifest: ComponentManifest = {
  name: 'callout-label',
  group: 'relation',
  oneLine: 'Label with an elbow leader line pointing at a spot',
  useWhen: 'naming parts of a picture, diagram or figure ("stomata", "nucleus")',
  notIf: 'naming the link between two things → link-label; dimming the rest → spotlight',
  slots: ['target{x,y}', 'text', 'detail?'],
  options: { side: ['left', 'right'], lineStyle: ['solid', 'dashed'], tone: ['primary', 'secondary', 'positive', 'negative', 'neutral'] },
  stagings: ['build-up', 'all-at-once', 'focus-and-fade'],
  cost: 1,
  recall: true,
};

export interface CalloutLabelProps extends LifecycleProps {
  /** The point being labelled, in px of the positioned parent. */
  target: Pt;
  text: string;
  /** Optional smaller second line under the label. */
  detail?: string;
  side?: 'left' | 'right';
  lineStyle?: 'solid' | 'dashed';
  tone?: Tone;
  /** Vertical offset from target to the label row (negative = above). Default −72. */
  rise?: number;
  /** Length of the horizontal run. Default 140. */
  reach?: number;
}

/**
 * Dot pops on the target, the elbow leader draws out to the side, then the
 * text wipes in from the end of the line.
 */
export const CalloutLabel: React.FC<CalloutLabelProps> = ({
  target,
  text,
  detail,
  side = 'right',
  lineStyle = 'solid',
  tone = 'primary',
  rise = -72,
  reach = 140,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const color = toneColor(tone);
  const dir = side === 'right' ? 1 : -1;

  const dotP = progressAt(frame, fps, startFrame, 'bouncy');
  const lineStart = startFrame + 4;
  const lineFrames = 16;
  const draw = easeAt(frame, lineStart, lineFrames);
  const textStart = lineStart + lineFrames - 4;
  const textP = easeAt(frame, textStart, 14);
  // One expanding ping from the target dot as it lands.
  const ping = easeAt(frame, startFrame + 2, 20);

  const elbow: Pt = { x: target.x + dir * Math.abs(rise), y: target.y + rise };
  const end: Pt = { x: elbow.x + dir * reach, y: elbow.y };
  const path = measure([target, elbow, end]);
  const visible = slicePath(path, 0, path.length * draw);
  const dot = theme.strokeWidth * 2;
  const dash = theme.strokeWidth * 2.5;

  if (frame < startFrame) return null;

  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, opacity: 1 - exit, pointerEvents: 'none' }}>
      <svg width={1} height={1} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
        <circle
          cx={target.x}
          cy={target.y}
          r={dot * (1.2 + ping * 3)}
          fill="none"
          stroke={color}
          strokeWidth={theme.strokeWidth / 2}
          opacity={(1 - ping) * 0.8}
        />
        <circle cx={target.x} cy={target.y} r={dot * 2.2 * dotP} fill={withAlpha(color, 0.25)} />
        <path
          d={toPathD(visible)}
          fill="none"
          stroke={color}
          strokeWidth={theme.strokeWidth}
          strokeLinecap={theme.lineCap}
          strokeLinejoin={theme.lineJoin}
          strokeDasharray={lineStyle === 'dashed' ? `${dash} ${dash}` : undefined}
        />
        <circle
          cx={target.x}
          cy={target.y}
          r={dot * dotP}
          fill={color}
          stroke={theme.colors.background}
          strokeWidth={theme.strokeWidth / 2}
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          left: end.x + dir * theme.space(2),
          top: end.y - (theme.fontSizes.body * theme.lineHeights.snug) / 2,
          transform: side === 'right' ? undefined : 'translateX(-100%)',
          // Wipe in from the line side.
          clipPath:
            side === 'right'
              ? `inset(-20% ${(1 - textP) * 100}% -20% 0)`
              : `inset(-20% 0 -20% ${(1 - textP) * 100}%)`,
          textAlign: side === 'right' ? 'left' : 'right',
          whiteSpace: 'nowrap',
        }}
      >
        <div
          style={{
            transform: `translateX(${-dir * (1 - textP) * 24}px)`,
            fontFamily: theme.fonts.heading,
            fontSize: theme.fontSizes.body,
            fontWeight: theme.fontWeights.semibold,
            color: theme.colors.text,
            lineHeight: theme.lineHeights.snug,
          }}
        >
          {text}
        </div>
        {detail && (
          <div
            style={{
              transform: `translateX(${-dir * (1 - textP) * 36}px)`,
              fontFamily: theme.fonts.body,
              fontSize: theme.fontSizes.caption,
              fontWeight: theme.fontWeights.regular,
              color: theme.colors.textMuted,
              lineHeight: theme.lineHeights.snug,
            }}
          >
            {detail}
          </div>
        )}
      </div>
    </div>
  );
};

export default CalloutLabel;
