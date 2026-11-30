import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, entranceStyle, lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon } from '../shared/Icon';
import { DEFAULT_HEIGHT, DEFAULT_WIDTH, exitStyle } from './textKit';

export const manifest: ComponentManifest = {
  name: 'pros-cons',
  group: 'text',
  oneLine: 'Two columns: advantages vs disadvantages',
  useWhen: 'weighing a trade-off: benefits and drawbacks of one choice',
  notIf: 'comparing two different things side by side → a comparison/versus component; one list → key-points',
  slots: ['pros[] (1–5)', 'cons[] (1–5)', 'prosTitle?', 'consTitle?', 'title?'],
  options: { reveal: ['alternate', 'pros-first'] },
  stagings: ['split-reveal', 'build-up', 'all-at-once'],
  cost: 2,
  recall: true,
};

export interface ProsConsProps extends LifecycleProps {
  pros: string[];
  cons: string[];
  prosTitle?: string;
  consTitle?: string;
  title?: string;
  /** alternate = pro, con, pro, con…; pros-first = all pros then all cons. */
  reveal?: 'alternate' | 'pros-first';
  staggerFrames?: number;
  width?: number;
  height?: number;
}

type Side = 'pro' | 'con';

export const ProsCons: React.FC<ProsConsProps> = ({
  pros,
  cons,
  prosTitle = 'Pros',
  consTitle = 'Cons',
  title,
  reveal = 'alternate',
  staggerFrames = 10,
  width = DEFAULT_WIDTH,
  height = DEFAULT_HEIGHT,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });

  const titleP = progressAt(frame, fps, startFrame);
  const colStart = startFrame + (title ? 8 : 0);
  const itemsStart = colStart + 16;

  // Reveal order → start frame per item
  const order: { side: Side; i: number }[] = [];
  if (reveal === 'alternate') {
    for (let i = 0; i < Math.max(pros.length, cons.length); i++) {
      if (i < pros.length) order.push({ side: 'pro', i });
      if (i < cons.length) order.push({ side: 'con', i });
    }
  } else {
    pros.forEach((_, i) => order.push({ side: 'pro', i }));
    cons.forEach((_, i) => order.push({ side: 'con', i }));
  }
  const startOf = (side: Side, i: number): number =>
    itemsStart + order.findIndex((o) => o.side === side && o.i === i) * staggerFrames;

  const column = (side: Side): React.ReactNode => {
    const isPro = side === 'pro';
    const color = isPro ? theme.colors.positive : theme.colors.negative;
    const items = isPro ? pros : cons;
    const cardP = progressAt(frame, fps, colStart + (isPro ? 0 : 4));
    const topBar = easeAt(frame, colStart + (isPro ? 0 : 4) + 4, 16);
    return (
      <div
        style={{
          flex: 1,
          position: 'relative',
          overflow: 'hidden',
          backgroundColor: theme.colors.surface,
          borderRadius: theme.radius,
          boxShadow: theme.shadows.card,
          padding: theme.space(5),
          display: 'flex',
          flexDirection: 'column',
          gap: theme.space(3),
          ...entranceStyle('rise', cardP),
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            right: 0,
            height: theme.strokeWidth * 1.5,
            backgroundColor: color,
            transform: `scaleX(${topBar})`,
            transformOrigin: isPro ? 'left' : 'right',
          }}
        />
        <div style={{ display: 'flex', alignItems: 'center', gap: theme.space(2), marginBottom: theme.space(1) }}>
          <div
            style={{
              width: theme.space(8),
              height: theme.space(8),
              borderRadius: '50%',
              border: `${theme.strokeWidth}px solid ${color}`,
              boxSizing: 'border-box',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name={isPro ? 'thumbs-up' : 'thumbs-down'} size={32} color={color} />
          </div>
          <span
            style={{
              fontFamily: theme.fonts.heading,
              fontSize: theme.fontSizes.h2,
              fontWeight: theme.fontWeights.bold,
              letterSpacing: theme.letterSpacing.tight,
              color,
            }}
          >
            {isPro ? prosTitle : consTitle}
          </span>
        </div>
        {items.map((text, i) => {
          const s = startOf(side, i);
          const p = progressAt(frame, fps, s);
          const iconP = progressAt(frame, fps, s + 4, 'bouncy');
          return (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: theme.space(2),
                paddingTop: theme.space(2),
                borderTop: `1px solid ${theme.colors.border}`,
                ...entranceStyle(isPro ? 'slide-right' : 'slide-left', p),
              }}
            >
              <div style={{ flexShrink: 0, marginTop: 2, transform: `scale(${iconP})` }}>
                <Icon name={isPro ? 'check' : 'x'} size={36} color={color} />
              </div>
              <span
                style={{
                  fontFamily: theme.fonts.body,
                  fontSize: theme.fontSizes.body,
                  fontWeight: theme.fontWeights.medium,
                  lineHeight: theme.lineHeights.snug,
                  color: theme.colors.text,
                }}
              >
                {text}
              </span>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div
      style={{
        width,
        height,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        gap: theme.space(5),
        ...exitStyle(exit),
      }}
    >
      {title && (
        <div
          style={{
            fontFamily: theme.fonts.heading,
            fontSize: theme.fontSizes.h2,
            fontWeight: theme.fontWeights.bold,
            letterSpacing: theme.letterSpacing.tight,
            color: theme.colors.text,
            textAlign: 'center',
            opacity: titleP,
            transform: `translateY(${(1 - titleP) * 20}px)`,
          }}
        >
          {title}
        </div>
      )}
      <div style={{ display: 'flex', gap: theme.grid.gutter, alignItems: 'stretch' }}>
        {column('pro')}
        {column('con')}
      </div>
    </div>
  );
};

export default ProsCons;
