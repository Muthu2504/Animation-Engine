import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { lifecycle, linearAt, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon } from '../shared/Icon';
import { mixHex, withAlpha } from './uiKit';

export const manifest: ComponentManifest = {
  name: 'badge',
  group: 'ui',
  oneLine: 'Verified tick, award medal, ribbon, "NEW" burst or numbered rosette that pops and shines',
  useWhen: 'marking something as verified, a winner, #1, new, certified, or an achievement unlocked',
  notIf: 'a plain concept icon → icon-badge; a changing status → state-chip',
  slots: ['label?', 'number? (number-rosette)', 'icon? (award)'],
  options: { variant: ['verified', 'award', 'ribbon', 'new', 'number-rosette'], shine: ['on', 'off'] },
  stagings: ['all-at-once', 'build-up', 'focus-and-fade'],
  cost: 1,
  recall: true,
};

export type BadgeVariant = 'verified' | 'award' | 'ribbon' | 'new' | 'number-rosette';

export interface BadgeProps extends LifecycleProps {
  variant?: BadgeVariant;
  /** Text under the badge; for `ribbon` and `new` it is the text ON the badge. */
  label?: string;
  /** Number or short text inside a number-rosette. */
  number?: number | string;
  /** Lucide icon for the award medal. */
  icon?: string;
  /** Badge diameter in px (ribbon: its height is size × 0.36). */
  size?: number;
  color?: string;
  shine?: boolean;
}

/** Closed wavy-circle path (a seal edge). */
const sealPath = (cx: number, cy: number, r: number, lobes: number, depth: number): string => {
  const steps = lobes * 16;
  const pts = Array.from({ length: steps }, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    const rr = r * (1 - depth / 2 + (depth / 2) * Math.cos(a * lobes));
    return `${(cx + rr * Math.cos(a)).toFixed(2)} ${(cy + rr * Math.sin(a)).toFixed(2)}`;
  });
  return `M ${pts.join(' L ')} Z`;
};

/** Closed star-burst path. */
const burstPath = (cx: number, cy: number, r: number, spikes: number, inner: number): string => {
  const pts = Array.from({ length: spikes * 2 }, (_, i) => {
    const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * inner;
    return `${(cx + rr * Math.cos(a)).toFixed(2)} ${(cy + rr * Math.sin(a)).toFixed(2)}`;
  });
  return `M ${pts.join(' L ')} Z`;
};

const SHINE_AT = 14;
const SHINE_FRAMES = 18;

export const Badge: React.FC<BadgeProps> = ({
  variant = 'verified',
  label,
  number = 1,
  icon = 'trophy',
  size = 220,
  color,
  shine = true,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const clipId = React.useId().replace(/:/g, '');
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const pop = progressAt(frame, fps, startFrame, 'bouncy');
  const detail = progressAt(frame, fps, startFrame + 6, 'bouncy');
  const tails = progressAt(frame, fps, startFrame + 4, 'snappy');
  const shineT = shine ? linearAt(frame, startFrame + SHINE_AT, SHINE_FRAMES) : 0;
  const shining = shineT > 0 && shineT < 1;
  const sw = theme.strokeWidth;

  const main = color ?? (variant === 'new' ? theme.colors.secondary : theme.colors.primary);
  const dark = mixHex(main, theme.colors.background, 0.4);
  const settle = (1 - pop) * -14;
  const wrap: React.CSSProperties = {
    display: 'inline-flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: theme.space(2),
    opacity: 1 - exit,
  };
  const labelNode = label && variant !== 'ribbon' && variant !== 'new' && (
    <div
      style={{
        color: theme.colors.text,
        fontFamily: theme.fonts.heading,
        fontSize: theme.fontSizes.label,
        fontWeight: theme.fontWeights.semibold,
        textAlign: 'center',
        opacity: detail > 1 ? 1 : detail,
        transform: `translateY(${(1 - Math.min(1, detail)) * 12}px)`,
      }}
    >
      {label}
    </div>
  );

  // ── Ribbon (HTML so it grows with its text) ──────────────────────────
  if (variant === 'ribbon') {
    const h = Math.round(size * 0.36);
    const endW = h * 0.75;
    const dropY = h * 0.22;
    const end = (side: 'left' | 'right'): React.ReactNode => (
      <>
        <div
          style={{
            position: 'absolute',
            top: dropY,
            [side]: -endW * 0.72 * tails,
            width: endW,
            height: h,
            backgroundColor: dark,
            clipPath:
              side === 'left'
                ? 'polygon(0 0, 100% 0, 100% 100%, 0 100%, 28% 50%)'
                : 'polygon(0 0, 100% 0, 72% 50%, 100% 100%, 0 100%)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            top: h,
            [side]: 0,
            width: endW * 0.28,
            height: dropY,
            backgroundColor: mixHex(main, theme.colors.background, 0.65),
            clipPath: side === 'left' ? 'polygon(0 0, 100% 0, 100% 100%)' : 'polygon(0 0, 100% 0, 0 100%)',
          }}
        />
      </>
    );
    return (
      <div style={{ ...wrap, padding: `0 ${endW}px ${dropY}px` }}>
        <div style={{ position: 'relative', transform: `scale(${pop}) rotate(${settle * 0.3}deg)` }}>
          {end('left')}
          {end('right')}
          <div
            style={{
              position: 'relative',
              overflow: 'hidden',
              height: h,
              padding: `0 ${h * 0.7}px`,
              display: 'flex',
              alignItems: 'center',
              backgroundColor: main,
              color: theme.colors.onAccent,
              fontFamily: theme.fonts.heading,
              fontSize: Math.max(theme.fontSizes.caption, Math.round(h * 0.42)),
              fontWeight: theme.fontWeights.bold,
              letterSpacing: theme.letterSpacing.wide,
              textTransform: 'uppercase',
              whiteSpace: 'nowrap',
              boxShadow: theme.shadows.card,
            }}
          >
            {label ?? 'Winner'}
            {shining && (
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  width: '30%',
                  left: `${-40 + shineT * 150}%`,
                  transform: 'skewX(-22deg)',
                  background: `linear-gradient(90deg, ${withAlpha(theme.colors.onAccent, 0)}, ${withAlpha(theme.colors.onAccent, 0.55)}, ${withAlpha(theme.colors.onAccent, 0)})`,
                }}
              />
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── SVG badges ───────────────────────────────────────────────────────
  const hasTails = variant === 'award' || variant === 'number-rosette';
  const W = size;
  const H = hasTails ? size * 1.28 : size;
  const cx = W / 2;
  const cy = size / 2;
  const R = size / 2 - sw;

  const shape =
    variant === 'verified'
      ? sealPath(cx, cy, R, 10, 0.14)
      : variant === 'new'
        ? burstPath(cx, cy, R, 14, 0.8)
        : variant === 'number-rosette'
          ? sealPath(cx, cy, R, 16, 0.1)
          : '';

  const tail = (dir: -1 | 1): React.ReactNode => {
    const tw = size * 0.2;
    const top = cy + R * 0.55;
    const len = (H - top - sw) * tails;
    const x0 = cx + dir * size * 0.06;
    const lean = dir * size * 0.14;
    return (
      <path
        d={`M ${x0 - tw / 2} ${top} L ${x0 + tw / 2} ${top} L ${x0 + tw / 2 + lean} ${top + len} L ${x0 + lean} ${top + len - tw * 0.4} L ${x0 - tw / 2 + lean} ${top + len} Z`}
        fill={variant === 'award' ? theme.colors.secondary : dark}
        stroke={theme.colors.background}
        strokeWidth={sw / 2}
        strokeLinejoin={theme.lineJoin}
      />
    );
  };

  const fontFamily = theme.fonts.heading;
  return (
    <div style={wrap}>
      <div style={{ position: 'relative', width: W, height: H, transform: `scale(${pop}) rotate(${variant === 'new' ? -12 + settle : settle}deg)`, transformOrigin: `50% ${cy}px` }}>
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ display: 'block', overflow: 'visible', filter: `drop-shadow(0 10px 18px ${withAlpha(theme.colors.background, 0.7)})` }}>
          <defs>
            <clipPath id={clipId}>{shape ? <path d={shape} /> : <circle cx={cx} cy={cy} r={R} />}</clipPath>
          </defs>
          {hasTails && (
            <>
              {tail(-1)}
              {tail(1)}
            </>
          )}
          {shape ? <path d={shape} fill={main} /> : <circle cx={cx} cy={cy} r={R} fill={main} />}
          {variant === 'award' && (
            <>
              <circle cx={cx} cy={cy} r={R * 0.78} fill={theme.colors.surface} />
              <circle cx={cx} cy={cy} r={R * 0.78} fill="none" stroke={withAlpha(theme.colors.onAccent, 0.35)} strokeWidth={sw / 2} />
            </>
          )}
          {variant === 'number-rosette' && (
            <>
              <circle cx={cx} cy={cy} r={R * 0.7} fill={theme.colors.surface} />
              <circle cx={cx} cy={cy} r={R * 0.8} fill="none" stroke={withAlpha(theme.colors.onAccent, 0.5)} strokeWidth={sw / 2} strokeDasharray={`${sw} ${sw * 1.5}`} />
            </>
          )}
          {variant === 'new' && (
            <text x={cx} y={cy} textAnchor="middle" dominantBaseline="central" fill={theme.colors.onAccent} fontFamily={fontFamily} fontWeight={theme.fontWeights.bold} fontSize={size * 0.24} letterSpacing="0.04em">
              {(label ?? 'NEW').toUpperCase()}
            </text>
          )}
          {variant === 'number-rosette' && (
            <text
              x={cx}
              y={cy}
              textAnchor="middle"
              dominantBaseline="central"
              fill={theme.colors.text}
              fontFamily={fontFamily}
              fontWeight={theme.fontWeights.bold}
              fontSize={size * (String(number).length > 2 ? 0.26 : 0.4)}
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {number}
            </text>
          )}
          {shining && (
            <g clipPath={`url(#${clipId})`}>
              <rect
                x={-W * 0.6 + shineT * W * 1.9}
                y={-size * 0.2}
                width={size * 0.26}
                height={size * 1.4}
                fill={withAlpha(theme.colors.onAccent, 0.5)}
                transform={`skewX(-22)`}
              />
            </g>
          )}
        </svg>
        {(variant === 'verified' || variant === 'award') && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: W,
              height: size,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transform: `scale(${detail})`,
            }}
          >
            <Icon
              name={variant === 'verified' ? 'check' : icon}
              size={size * (variant === 'verified' ? 0.5 : 0.42)}
              color={variant === 'verified' ? theme.colors.onAccent : main}
              strokeWidth={variant === 'verified' ? sw * 2.5 : sw}
            />
          </div>
        )}
      </div>
      {labelNode}
    </div>
  );
};

export default Badge;
