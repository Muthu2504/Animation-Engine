import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, lifecycle, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon } from '../shared/Icon';
import { withAlpha } from './geometry';

export const manifest: ComponentManifest = {
  name: 'step-node',
  group: 'relation',
  oneLine: 'Numbered node "01" for one step in a sequence',
  useWhen: 'ordered steps or stages; mark which step is current and which are finished',
  notIf: 'order does not matter → bullet list or icon cards; just an arrow between things → connector',
  slots: ['number', 'label?'],
  options: {
    state: ['upcoming', 'active', 'done'],
    shape: ['circle', 'rounded'],
    numberStyle: ['padded', 'plain'],
    labelPosition: ['below', 'right'],
  },
  stagings: ['build-up', 'focus-and-fade', 'all-at-once'],
  cost: 1,
  recall: true,
};

export type StepState = 'upcoming' | 'active' | 'done';

export interface StepNodeProps extends LifecycleProps {
  number: number;
  /** State at entrance. Use activeFrame/doneFrame to change it over time. */
  state?: StepState;
  /** Frame this step becomes active (animated transition). */
  activeFrame?: number;
  /** Frame this step becomes done (animated transition, shows a check). */
  doneFrame?: number;
  shape?: 'circle' | 'rounded';
  numberStyle?: 'padded' | 'plain';
  /** Diameter in px. Default 96. */
  size?: number;
  label?: string;
  labelPosition?: 'below' | 'right';
  /** Centre position in px of the positioned parent. Omit to render inline. */
  x?: number;
  y?: number;
}

/**
 * Numbered step node. Pops in; upcoming → active → done transitions crossfade
 * with a small bump. Active steps get a primary ring with a soft breathing halo.
 */
export const StepNode: React.FC<StepNodeProps> = ({
  number,
  state = 'upcoming',
  activeFrame,
  doneFrame,
  shape = 'circle',
  numberStyle = 'padded',
  size = 96,
  label,
  labelPosition = 'below',
  x,
  y,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame }, 'bouncy');

  const T = 10;
  const tActive = activeFrame !== undefined ? easeAt(frame, activeFrame, T) : state === 'upcoming' ? 0 : 1;
  const tDone = doneFrame !== undefined ? easeAt(frame, doneFrame, T) : state === 'done' ? 1 : 0;
  const wUp = 1 - Math.max(tActive, tDone);
  const wDone = tDone;
  const wActive = Math.max(0, 1 - wUp - wDone);

  // A little bump each time the state changes.
  const bump = (t: number) => Math.sin(Math.PI * t) * 0.12;
  const bumpScale =
    1 + (activeFrame !== undefined ? bump(tActive) : 0) + (doneFrame !== undefined ? bump(tDone) : 0);

  const radiusCss = shape === 'circle' ? '50%' : theme.radius;
  const text = numberStyle === 'padded' ? String(number).padStart(2, '0') : String(number);
  const fontSize = Math.round(size * 0.38);
  const ringGap = theme.space(1);

  // Breathing halo for the active step (deterministic, frame-driven).
  const breathe = (Math.sin(((frame - startFrame) / 40) * Math.PI * 2) + 1) / 2;

  const layer = (children: React.ReactNode, style: React.CSSProperties): React.ReactNode => (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        borderRadius: radiusCss,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxSizing: 'border-box',
        ...style,
      }}
    >
      {children}
    </div>
  );

  const numberText = (color: string) => (
    <span
      style={{
        fontFamily: theme.fonts.heading,
        fontSize,
        fontWeight: theme.fontWeights.bold,
        fontVariantNumeric: 'tabular-nums',
        letterSpacing: theme.letterSpacing.tight,
        color,
        lineHeight: 1,
      }}
    >
      {text}
    </span>
  );

  const node = (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0, transform: `scale(${bumpScale})` }}>
      {/* Active ring + halo */}
      {wActive > 0.001 && (
        <>
          <div
            style={{
              position: 'absolute',
              inset: -ringGap * (1.6 + breathe * 0.8),
              borderRadius: radiusCss === '50%' ? '50%' : theme.radius + ringGap * 2,
              background: withAlpha(theme.colors.primary, 0.12 * (1 - breathe * 0.5)),
              opacity: wActive,
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: -ringGap,
              borderRadius: radiusCss === '50%' ? '50%' : theme.radius + ringGap,
              border: `${theme.strokeWidth}px solid ${theme.colors.primary}`,
              opacity: wActive,
            }}
          />
        </>
      )}
      {layer(numberText(theme.colors.textMuted), {
        background: theme.colors.surface,
        border: `${theme.strokeWidth}px solid ${theme.colors.border}`,
        opacity: wUp,
      })}
      {layer(numberText(theme.colors.onAccent), {
        background: theme.colors.primary,
        boxShadow: `0 0 ${theme.space(4)}px ${withAlpha(theme.colors.primary, 0.55)}`,
        opacity: wActive,
      })}
      {layer(
        <div style={{ transform: `scale(${0.4 + 0.6 * wDone}) rotate(${(1 - wDone) * -30}deg)` }}>
          <Icon name="check" size={Math.round(size * 0.5)} color={theme.colors.background} />
        </div>,
        { background: theme.colors.positive, opacity: wDone },
      )}
    </div>
  );

  const labelColor = wUp > 0.5 ? theme.colors.textMuted : theme.colors.text;
  const content = (
    <div
      style={{
        display: 'flex',
        flexDirection: labelPosition === 'below' ? 'column' : 'row',
        alignItems: 'center',
        gap: theme.space(2.5),
      }}
    >
      {node}
      {label && (
        <div
          style={{
            fontFamily: theme.fonts.body,
            fontSize: theme.fontSizes.label,
            fontWeight: wUp > 0.5 ? theme.fontWeights.medium : theme.fontWeights.semibold,
            color: labelColor,
            whiteSpace: 'nowrap',
            textAlign: labelPosition === 'below' ? 'center' : 'left',
            opacity: Math.min(1, Math.max(0, enter * 1.5 - 0.3)),
          }}
        >
          {label}
        </div>
      )}
    </div>
  );

  if (frame < startFrame) return null;

  const pop: React.CSSProperties = {
    opacity: Math.min(1, enter * 2) * (1 - exit),
    transform: `scale(${0.5 + 0.5 * enter - exit * 0.05})`,
  };

  if (x === undefined || y === undefined) {
    return <div style={{ display: 'inline-flex', ...pop }}>{content}</div>;
  }
  // Positioned: the node's centre (not the label) sits on (x, y).
  return (
    <div
      style={{
        position: 'absolute',
        left: x - size / 2,
        top: y - size / 2,
        transformOrigin: `${size / 2}px ${size / 2}px`,
        ...pop,
      }}
    >
      {labelPosition === 'below' ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: size }}>
          {node}
          {label && (
            <div
              style={{
                marginTop: theme.space(2.5),
                fontFamily: theme.fonts.body,
                fontSize: theme.fontSizes.label,
                fontWeight: wUp > 0.5 ? theme.fontWeights.medium : theme.fontWeights.semibold,
                color: labelColor,
                whiteSpace: 'nowrap',
                textAlign: 'center',
              }}
            >
              {label}
            </div>
          )}
        </div>
      ) : (
        content
      )}
    </div>
  );
};

export default StepNode;
