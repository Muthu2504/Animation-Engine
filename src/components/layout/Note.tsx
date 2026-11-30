import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { durations, easeAt, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon } from '../shared/Icon';
import { accentColor, HAIRLINE, withAlpha, type AccentName } from './helpers';

export const manifest: ComponentManifest = {
  name: 'note',
  group: 'layout',
  oneLine: 'Small tilted sticky note, tag, speech tag or tape label for a side remark',
  useWhen: 'adding an aside next to the main content: a tip, a caveat, a fun fact, a label stuck on a visual',
  notIf: 'the remark is the main point → callout or title-block; pointing at a spot → annotation arrow',
  slots: ['text', 'icon?'],
  options: {
    variant: ['sticky', 'tag', 'speech', 'tape-label'],
    color: ['primary', 'secondary', 'positive', 'negative', 'neutral'],
    tail: ['bottom-left', 'bottom-right', 'left', 'right'],
  },
  stagings: ['build-up', 'all-at-once', 'focus-and-fade'],
  cost: 1,
  recall: false,
};

export type NoteVariant = 'sticky' | 'tag' | 'speech' | 'tape-label';
export type NoteTail = 'bottom-left' | 'bottom-right' | 'left' | 'right';

export interface NoteProps extends LifecycleProps {
  /** The remark. `children` works too. */
  text?: string;
  children?: React.ReactNode;
  /** Lucide icon shown before the text. */
  icon?: string;
  variant?: NoteVariant;
  color?: AccentName;
  /** Resting tilt in degrees. Each variant has its own default. */
  tilt?: number;
  /** Max width in px (text wraps). */
  width?: number;
  /** Where the speech tail points from. */
  tail?: NoteTail;
}

const C = theme.colors;
const FOLD = theme.space(4.5);
const TAG_TIP = theme.space(4);
const TAIL = theme.space(3);
const TEETH = theme.space(1);
const DEFAULT_TILT: Record<NoteVariant, number> = { sticky: -4, tag: 3, speech: 0, 'tape-label': -2 };

const tagShape = `polygon(${TAG_TIP}px 0, 100% 0, 100% 100%, ${TAG_TIP}px 100%, 0 50%)`;
const tapeShape = (() => {
  const steps = [100, 80, 60, 40, 20, 0];
  const left = steps.map((y, i) => `${i % 2 === 0 ? 0 : TEETH}px ${y}%`);
  const right = [...steps].reverse().map((y, i) => `calc(100% - ${i % 2 === 0 ? 0 : TEETH}px) ${y}%`);
  return `polygon(${[...left, ...right].join(', ')})`;
})();

export const Note: React.FC<NoteProps> = ({
  text,
  children,
  icon,
  variant = 'sticky',
  color = 'secondary',
  tilt,
  width,
  tail = 'bottom-left',
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const accent = accentColor(color);
  const rest = tilt ?? DEFAULT_TILT[variant];
  const p = progressAt(frame, fps, startFrame, 'bouncy');
  const x = exitFrame === undefined ? 0 : easeAt(frame, exitFrame, durations.exit);

  const wrapper: React.CSSProperties = {
    position: 'relative',
    display: 'inline-block',
    maxWidth: width ?? (variant === 'tag' || variant === 'tape-label' ? undefined : theme.grid.spanWidth(3)),
    opacity: Math.min(1, p * 2.5) * (1 - x),
    transform: `translateY(${x * 12}px) rotate(${rest + (1 - p) * 14}deg) scale(${0.55 + 0.45 * p})`,
    transformOrigin: variant === 'speech' ? (tail.includes('right') ? 'right bottom' : 'left bottom') : 'center top',
    fontFamily: theme.fonts.body,
    fontSize: theme.fontSizes.label,
    lineHeight: theme.lineHeights.snug,
  };

  const body = (fg: string): React.ReactNode => (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: theme.space(1.5) }}>
      {icon && (
        <div style={{ flexShrink: 0, marginTop: 1 }}>
          <Icon name={icon} size={theme.fontSizes.label * 1.2} color={fg} />
        </div>
      )}
      {/* Tags and tape labels are one-line labels; sticky and speech wrap. */}
      <div style={{ whiteSpace: variant === 'tag' || variant === 'tape-label' ? 'nowrap' : undefined }}>{children ?? text}</div>
    </div>
  );

  if (variant === 'sticky') {
    return (
      <div style={{ ...wrapper, filter: `drop-shadow(0 10px 14px ${withAlpha(C.background, 0.7)})` }}>
        <div
          style={{
            boxSizing: 'border-box',
            minHeight: theme.space(18),
            padding: `${theme.space(3)}px ${theme.space(3)}px ${theme.space(4)}px`,
            backgroundColor: accent,
            backgroundImage: `linear-gradient(180deg, ${withAlpha(C.onAccent, 0.16)} 0%, ${withAlpha(C.onAccent, 0)} 30%)`,
            color: C.onAccent,
            fontWeight: theme.fontWeights.semibold,
            clipPath: `polygon(0 0, 100% 0, 100% calc(100% - ${FOLD}px), calc(100% - ${FOLD}px) 100%, 0 100%)`,
          }}
        >
          {body(C.onAccent)}
          {/* Folded corner */}
          <div
            style={{
              position: 'absolute',
              right: 0,
              bottom: 0,
              width: FOLD,
              height: FOLD,
              background: `linear-gradient(135deg, ${withAlpha(C.background, 0.38)} 50%, ${withAlpha(C.background, 0)} 50%)`,
            }}
          />
        </div>
      </div>
    );
  }

  if (variant === 'tag') {
    return (
      <div style={{ ...wrapper, filter: `drop-shadow(0 8px 12px ${withAlpha(C.background, 0.6)})` }}>
        <div style={{ position: 'relative', clipPath: tagShape, backgroundColor: accent, padding: theme.strokeWidth }}>
          <div
            style={{
              position: 'relative',
              clipPath: tagShape,
              backgroundColor: C.surface,
              padding: `${theme.space(1.5)}px ${theme.space(3)}px ${theme.space(1.5)}px ${TAG_TIP + theme.space(3)}px`,
              color: C.text,
              fontFamily: theme.fonts.mono,
              fontWeight: theme.fontWeights.medium,
            }}
          >
            {/* String hole */}
            <div
              style={{
                position: 'absolute',
                left: TAG_TIP - theme.space(0.5),
                top: '50%',
                width: theme.space(1.5),
                height: theme.space(1.5),
                marginTop: -theme.space(0.75),
                borderRadius: theme.space(1.5),
                backgroundColor: accent,
              }}
            />
            {body(accent)}
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'speech') {
    const side = tail === 'left' || tail === 'right';
    const tailPos: React.CSSProperties = side
      ? { top: '50%', marginTop: -TAIL / 2, [tail]: -TAIL / 2 + HAIRLINE() / 2 }
      : { bottom: -TAIL / 2 + HAIRLINE() / 2, [tail === 'bottom-left' ? 'left' : 'right']: theme.space(4) };
    // Only the two outward edges of the rotated square carry the outline.
    const edges: Record<NoteTail, [string, string]> = {
      'bottom-left': ['borderRight', 'borderBottom'],
      'bottom-right': ['borderRight', 'borderBottom'],
      left: ['borderLeft', 'borderBottom'],
      right: ['borderRight', 'borderTop'],
    };
    const line = `${HAIRLINE()}px solid ${accent}`;
    const [e1, e2] = edges[tail];
    return (
      <div style={{ ...wrapper, filter: `drop-shadow(0 8px 12px ${withAlpha(C.background, 0.6)})` }}>
        <div
          style={{
            position: 'relative',
            padding: `${theme.space(2)}px ${theme.space(3)}px`,
            borderRadius: theme.radius * 1.5,
            backgroundColor: C.surfaceRaised,
            border: line,
            color: C.text,
            fontWeight: theme.fontWeights.medium,
          }}
        >
          <div
            style={{
              position: 'absolute',
              width: TAIL,
              height: TAIL,
              boxSizing: 'border-box',
              backgroundColor: C.surfaceRaised,
              transform: 'rotate(45deg)',
              borderBottomRightRadius: side ? 0 : theme.radius / 3,
              [e1]: line,
              [e2]: line,
              ...tailPos,
            }}
          />
          <div style={{ position: 'relative' }}>{body(accent)}</div>
        </div>
      </div>
    );
  }

  // tape-label
  return (
    <div style={{ ...wrapper, filter: `drop-shadow(0 6px 10px ${withAlpha(C.background, 0.55)})` }}>
      <div
        style={{
          clipPath: tapeShape,
          padding: `${theme.space(1.25)}px ${theme.space(3.5)}px`,
          backgroundColor: withAlpha(accent, 0.88),
          backgroundImage: `linear-gradient(90deg, ${withAlpha(C.onAccent, 0.14)} 0%, ${withAlpha(C.onAccent, 0)} 18%, ${withAlpha(C.onAccent, 0)} 82%, ${withAlpha(C.background, 0.16)} 100%)`,
          color: C.onAccent,
          fontFamily: theme.fonts.mono,
          fontWeight: theme.fontWeights.bold,
          letterSpacing: theme.letterSpacing.wide,
          textTransform: 'uppercase',
        }}
      >
        {body(C.onAccent)}
      </div>
    </div>
  );
};

export default Note;
