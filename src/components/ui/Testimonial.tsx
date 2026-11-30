import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { entranceStyle, lifecycle, linearAt, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon } from '../shared/Icon';
import { Avatar, cardStyle, easeOut, IconFillRow, withAlpha } from './uiKit';

export const manifest: ComponentManifest = {
  name: 'testimonial',
  group: 'ui',
  oneLine: 'A customer quote with initials avatar, name, role and optional star rating',
  useWhen: 'social proof: what a user, customer, student or expert said about something',
  notIf: 'a famous or historical quotation → quote; just a score → rating',
  slots: ['quote', 'name', 'role?', 'rating? (0–5)'],
  options: { variant: ['card', 'bubble', 'spotlight'] },
  stagings: ['all-at-once', 'card-deck', 'carousel'],
  cost: 2,
  recall: true,
};

export interface TestimonialProps extends LifecycleProps {
  quote: string;
  name: string;
  role?: string;
  /** 0–5, halves allowed. */
  rating?: number;
  variant?: 'card' | 'bubble' | 'spotlight';
  width?: number;
  /** Avatar accent color. */
  color?: string;
}

export const Testimonial: React.FC<TestimonialProps> = ({
  quote,
  name,
  role,
  rating,
  variant = 'card',
  width = 720,
  color = theme.colors.primary,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame }, 'snappy');
  const textP = progressAt(frame, fps, startFrame + 6, 'smooth');
  const personP = progressAt(frame, fps, startFrame + 16, 'snappy');
  const avatarP = Math.min(1.06, progressAt(frame, fps, startFrame + 14, 'bouncy'));
  const starsFill = rating === undefined ? 0 : rating * easeOut(linearAt(frame, startFrame + 22, 30));
  const sw = theme.strokeWidth;

  const stars = (size: number): React.ReactNode =>
    rating !== undefined && <IconFillRow icon="star" value={starsFill} max={5} size={size} color={theme.colors.secondary} />;

  const nameBlock = (align: 'left' | 'center'): React.ReactNode => (
    <div style={{ textAlign: align, minWidth: 0 }}>
      <div style={{ color: theme.colors.text, fontFamily: theme.fonts.heading, fontSize: theme.fontSizes.label, fontWeight: theme.fontWeights.bold, lineHeight: theme.lineHeights.snug }}>
        {name}
      </div>
      {role && (
        <div style={{ color: theme.colors.textMuted, fontFamily: theme.fonts.body, fontSize: theme.fontSizes.caption, lineHeight: theme.lineHeights.snug }}>
          {role}
        </div>
      )}
    </div>
  );

  const quoteStyle: React.CSSProperties = {
    color: theme.colors.text,
    fontFamily: theme.fonts.body,
    fontSize: theme.fontSizes.body,
    fontWeight: theme.fontWeights.medium,
    lineHeight: theme.lineHeights.normal,
    ...entranceStyle('fade', textP),
  };

  if (variant === 'spotlight') {
    const avatar = theme.space(15);
    return (
      <div style={{ width, position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: theme.space(3), ...entranceStyle('fade', enter, exit) }}>
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: avatar / 2,
            width: width * 0.9,
            height: width * 0.9,
            transform: `translate(-50%, -50%) scale(${0.6 + 0.4 * enter})`,
            background: `radial-gradient(circle, ${withAlpha(color, 0.28)} 0%, ${withAlpha(color, 0)} 62%)`,
          }}
        />
        <div style={{ position: 'relative', transform: `scale(${avatarP})` }}>
          <Avatar name={name} size={avatar} color={color} />
        </div>
        <div style={{ position: 'relative' }}>{stars(theme.space(4.5))}</div>
        <div style={{ ...quoteStyle, position: 'relative', fontSize: theme.fontSizes.h3, fontWeight: theme.fontWeights.semibold, lineHeight: theme.lineHeights.snug, textAlign: 'center', transform: `translateY(${(1 - textP) * 24}px)` }}>
          “{quote}”
        </div>
        <div style={{ position: 'relative', ...entranceStyle('rise', personP) }}>{nameBlock('center')}</div>
      </div>
    );
  }

  if (variant === 'bubble') {
    const tailW = theme.space(5);
    const tailH = theme.space(3.5);
    const avatar = theme.space(9);
    return (
      <div style={{ width, display: 'flex', flexDirection: 'column', ...entranceStyle('rise', enter, exit) }}>
        <div style={{ position: 'relative', filter: `drop-shadow(0 10px 16px ${withAlpha(theme.colors.background, 0.6)})` }}>
          <div
            style={{
              boxSizing: 'border-box',
              padding: `${theme.space(4)}px ${theme.space(4.5)}px`,
              borderRadius: theme.radius * 2,
              backgroundColor: theme.colors.surface,
              border: `${sw}px solid ${theme.colors.border}`,
            }}
          >
            <div style={quoteStyle}>{quote}</div>
          </div>
          <svg width={tailW} height={tailH} viewBox={`0 0 ${tailW} ${tailH}`} style={{ position: 'absolute', left: theme.space(4), top: '100%', overflow: 'visible' }}>
            <path d={`M 0 ${-sw - 1} L ${tailW} ${-sw - 1} L ${tailW * 0.2} ${tailH - sw} Z`} fill={theme.colors.surface} />
            <path
              d={`M 0 ${-sw / 2} L ${tailW * 0.2} ${tailH - sw} L ${tailW} ${-sw / 2}`}
              fill="none"
              stroke={theme.colors.border}
              strokeWidth={sw}
              strokeLinejoin={theme.lineJoin}
              strokeLinecap={theme.lineCap}
            />
          </svg>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: theme.space(2), marginTop: tailH + theme.space(1), paddingLeft: theme.space(1) }}>
          <div style={{ transform: `scale(${avatarP})` }}>
            <Avatar name={name} size={avatar} color={color} />
          </div>
          <div style={{ flex: 1, ...entranceStyle('slide-right', personP) }}>{nameBlock('left')}</div>
          {stars(theme.space(4))}
        </div>
      </div>
    );
  }

  const avatar = theme.space(9);
  return (
    <div style={{ ...cardStyle, width, padding: theme.space(5), display: 'flex', flexDirection: 'column', gap: theme.space(3), ...entranceStyle('rise', enter, exit) }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ transform: `scale(${progressAt(frame, fps, startFrame + 4, 'bouncy')})`, transformOrigin: '0% 50%', display: 'flex' }}>
          <Icon name="quote" size={theme.space(6)} color={color} fill={withAlpha(color, 0.25)} />
        </div>
        {stars(theme.space(4))}
      </div>
      <div style={quoteStyle}>{quote}</div>
      <div style={{ height: sw / 2, backgroundColor: theme.colors.border }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: theme.space(2) }}>
        <div style={{ transform: `scale(${avatarP})` }}>
          <Avatar name={name} size={avatar} color={color} />
        </div>
        <div style={{ flex: 1, ...entranceStyle('slide-right', personP) }}>{nameBlock('left')}</div>
      </div>
    </div>
  );
};

export default Testimonial;
