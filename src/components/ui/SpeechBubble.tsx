import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { entranceStyle, lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { TYPE_SPEED, TypedText, typedChars } from './uiKit';

export const manifest: ComponentManifest = {
  name: 'speech-bubble',
  group: 'ui',
  oneLine: 'One speech or thought bubble pointing at a spot, text typing in',
  useWhen: 'a character, object or person says or thinks one short line',
  notIf: 'a back-and-forth → chat-thread; a quotation with a source → quote or testimonial',
  slots: ['text', 'anchor{x, y}?'],
  options: {
    variant: ['speech', 'thought', 'shout', 'whisper'],
    tail: ['bottom-left', 'bottom-right', 'top-left', 'top-right'],
    typeIn: ['on', 'off'],
  },
  stagings: ['all-at-once', 'build-up', 'focus-and-fade'],
  cost: 1,
  recall: false,
};

export type BubbleVariant = 'speech' | 'thought' | 'shout' | 'whisper';
export type BubbleTail = 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right';

export interface SpeechBubbleProps extends LifecycleProps {
  text: string;
  variant?: BubbleVariant;
  tail?: BubbleTail;
  width?: number;
  /**
   * Point (px, in the nearest positioned parent) the tail tip touches. When
   * set, the bubble positions itself absolutely; otherwise it sits in flow.
   */
  anchor?: { x: number; y: number };
  typeIn?: boolean;
  charsPerFrame?: number;
}

const TAIL_W = 52;
const TAIL_INSET = 56;
const TAIL_TIP_X = 6;
const tailDrop: Record<BubbleVariant, number> = { speech: 44, whisper: 44, thought: 68, shout: 76 };

/**
 * Spiky outline as a clip-path polygon in % of the box. Corners are inset
 * valleys and every spike sits mid-edge, so no thin sliver pokes out at a corner.
 */
const burstPolygon = (spikesX: number, spikesY: number, depthX: number, depthY: number): string => {
  const pts: string[] = [];
  const push = (x: number, y: number) => pts.push(`${x.toFixed(2)}% ${y.toFixed(2)}%`);
  const edge = (n: number, at: (t: number, peak: boolean) => [number, number]) => {
    for (let i = 0; i < n * 2; i++) {
      const [x, y] = at(i / (n * 2), i % 2 === 1);
      push(x, y);
    }
  };
  edge(spikesX, (t, peak) => [Math.max(depthX, Math.min(100 - depthX, t * 100)), peak ? 0 : depthY]);
  edge(spikesY, (t, peak) => [peak ? 100 : 100 - depthX, Math.max(depthY, t * 100)]);
  edge(spikesX, (t, peak) => [Math.min(100 - depthX, 100 - t * 100), peak ? 100 : 100 - depthY]);
  edge(spikesY, (t, peak) => [peak ? 0 : depthX, Math.min(100 - depthY, 100 - t * 100)]);
  return `polygon(${pts.join(', ')})`;
};

export const SpeechBubble: React.FC<SpeechBubbleProps> = ({
  text,
  variant = 'speech',
  tail = 'bottom-left',
  width = 520,
  anchor,
  typeIn = true,
  charsPerFrame = TYPE_SPEED,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const enter = progressAt(frame, fps, startFrame, variant === 'shout' ? 'bouncy' : 'snappy');

  const sw = theme.strokeWidth;
  const isTop = tail.startsWith('top');
  const isRight = tail.endsWith('right');
  const drop = tailDrop[variant];
  const tipX = isRight ? width - TAIL_INSET - TAIL_TIP_X : TAIL_INSET + TAIL_TIP_X;

  const outline =
    variant === 'shout' ? theme.colors.secondary : variant === 'whisper' ? theme.colors.muted : theme.colors.border;
  const ink = variant === 'whisper' ? theme.colors.textMuted : theme.colors.text;
  const dash = variant === 'whisper' ? `${sw * 2} ${sw * 2}` : undefined;
  const chars = typeIn ? typedChars(frame, startFrame + 8, text, charsPerFrame) : text.length;

  const position: React.CSSProperties = anchor
    ? {
        position: 'absolute',
        left: anchor.x - tipX,
        ...(isTop ? { top: anchor.y + drop - sw } : { bottom: `calc(100% - ${anchor.y - drop + sw}px)` }),
      }
    : { position: 'relative', [isTop ? 'marginTop' : 'marginBottom']: drop };

  // Tail drawn pointing down-left, then mirrored as needed.
  const tailFlip = `scale(${isRight ? -1 : 1}, ${isTop ? -1 : 1})`;
  const tailBox: React.CSSProperties = {
    position: 'absolute',
    left: isRight ? width - TAIL_INSET - TAIL_W : TAIL_INSET,
    ...(isTop ? { bottom: '100%' } : { top: '100%' }),
    width: TAIL_W,
    height: drop,
    overflow: 'visible',
    transform: tailFlip,
    transformOrigin: '50% 50%',
  };

  const burstPad = theme.space(3.5);
  const burst = burstPolygon(9, 4, 4.2, 13);

  return (
    <div
      style={{
        ...position,
        width,
        ...entranceStyle('pop', enter, exit),
        transformOrigin: `${isRight ? '85%' : '15%'} ${isTop ? '-20%' : '120%'}`,
        filter: `drop-shadow(${theme.shadows.card.replace(/^0 12px 32px/, '0 10px 16px')})`,
      }}
    >
      {variant === 'shout' && (
        // One surface-colored silhouette (burst + tail); stacked hard drop-shadows trace a uniform outline around it.
        <div
          style={{
            position: 'absolute',
            inset: 0,
            filter: [`${sw - 1}px 0`, `-${sw - 1}px 0`, `0 ${sw - 1}px`, `0 -${sw - 1}px`]
              .map((o) => `drop-shadow(${o} 0 ${outline})`)
              .join(' '),
          }}
        >
          <div style={{ position: 'absolute', inset: -burstPad, clipPath: burst, backgroundColor: theme.colors.surface }} />
          <svg style={tailBox} viewBox={`0 0 ${TAIL_W} ${drop}`}>
            <path d={`M -4 ${-burstPad} L ${TAIL_W + 4} ${-burstPad} L ${TAIL_TIP_X} ${drop - sw * 2} Z`} fill={theme.colors.surface} />
          </svg>
        </div>
      )}

      <div
        style={{
          position: 'relative',
          boxSizing: 'border-box',
          width,
          padding: `${theme.space(3)}px ${theme.space(4)}px`,
          backgroundColor: variant === 'shout' ? 'transparent' : theme.colors.surface,
          border: variant === 'shout' ? `${sw}px solid transparent` : `${sw}px ${dash ? 'dashed' : 'solid'} ${outline}`,
          borderRadius: variant === 'thought' ? theme.radius * 5 : theme.radius * 2,
          color: ink,
          fontFamily: theme.fonts.body,
          fontSize: variant === 'whisper' ? theme.fontSizes.label : theme.fontSizes.body,
          fontWeight: variant === 'shout' ? theme.fontWeights.bold : theme.fontWeights.medium,
          fontStyle: variant === 'whisper' ? 'italic' : 'normal',
          textTransform: variant === 'shout' ? 'uppercase' : 'none',
          textAlign: variant === 'shout' || variant === 'thought' ? 'center' : 'left',
          lineHeight: theme.lineHeights.snug,
        }}
      >
        <TypedText text={text} chars={chars} frame={frame} caret={typeIn} caretColor={outline === theme.colors.border ? undefined : outline} />
      </div>

      {(variant === 'speech' || variant === 'whisper') && (
        <svg style={tailBox} viewBox={`0 0 ${TAIL_W} ${drop}`}>
          <path d={`M 0 ${-sw - 1} L ${TAIL_W} ${-sw - 1} L ${TAIL_TIP_X} ${drop - sw} Z`} fill={theme.colors.surface} />
          <path
            d={`M 0 ${-sw / 2} L ${TAIL_TIP_X} ${drop - sw} L ${TAIL_W} ${-sw / 2}`}
            fill="none"
            stroke={outline}
            strokeWidth={sw}
            strokeLinejoin={theme.lineJoin}
            strokeLinecap={theme.lineCap}
            strokeDasharray={dash}
          />
        </svg>
      )}

      {variant === 'thought' && (
        <svg style={tailBox} viewBox={`0 0 ${TAIL_W} ${drop}`}>
          {[
            { cx: TAIL_W * 0.62, cy: drop * 0.22, r: 14 },
            { cx: TAIL_W * 0.32, cy: drop * 0.62, r: 9 },
            { cx: TAIL_TIP_X + 2, cy: drop - sw - 5, r: 5 },
          ].map((c, i) => (
            <circle
              key={i}
              cx={c.cx}
              cy={c.cy}
              r={c.r * progressAt(frame, fps, startFrame + 2 + (2 - i) * 3, 'bouncy')}
              fill={theme.colors.surface}
              stroke={outline}
              strokeWidth={sw}
            />
          ))}
        </svg>
      )}
    </div>
  );
};

export default SpeechBubble;
