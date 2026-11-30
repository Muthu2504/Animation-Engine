import React from 'react';
import { theme } from '../../theme/theme';
import { progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon, type IconName } from '../shared/Icon';
import { clamp, colorOf, DiagramBox, mix, popAt, svgFill, titleText, useDiagram, type ActiveProps, type DiagramColor } from './shared';

export const manifest: ComponentManifest = {
  name: 'scale-balance',
  group: 'diagram',
  oneLine: 'A balance scale that tips toward the heavier of two sides',
  useWhen: 'weighing two things against each other: cost vs benefit, risk vs reward, which is more',
  notIf: 'more than two things → bar-chart; many comparison points → comparison-table',
  slots: ['left{label, value, display?, icon?}', 'right{label, value, display?, icon?}', 'active? (0 left, 1 right)', 'activeAt?[{index, at}]'],
  stagings: ['all-at-once', 'build-up'],
  cost: 4,
  recall: true,
};

export interface BalanceSide {
  label: string;
  /** Weight — the heavier side goes down. */
  value: number;
  /** Text shown instead of the raw value, e.g. "$4 per 100 km". */
  display?: string;
  icon?: IconName;
  color?: DiagramColor;
}

export interface ScaleBalanceProps extends LifecycleProps, ActiveProps {
  left: BalanceSide;
  right: BalanceSide;
  width: number;
  height: number;
  /** Frame the scale tips. Default: once both sides have landed. */
  tipAt?: number;
  /** Largest tilt in degrees. */
  maxAngle?: number;
}

const c = theme.colors;

export const ScaleBalance: React.FC<ScaleBalanceProps> = ({ left, right, width, height, tipAt, maxAngle = 12, ...rest }) => {
  const { frame, fps, enter, exit, act, start } = useDiagram(rest);
  const cx = width / 2;
  const pivotY = height * 0.16;
  const L = Math.min(width * 0.3, theme.space(56));
  const drop = height * 0.34;
  const panW = Math.min(theme.space(38), L * 0.8);
  const baseY = height - theme.strokeWidth;
  const baseW = theme.space(30);

  const total = Math.max(left.value + right.value, 1e-9);
  const lean = clamp(((right.value - left.value) / total) * 3, -1, 1);
  const tipFrame = tipAt ?? start + 34;
  const tip = progressAt(frame, fps, tipFrame, 'bouncy');
  const theta = (lean * maxAngle * tip * Math.PI) / 180;

  const sides = [
    { side: left, dir: -1, at: start + 10 },
    { side: right, dir: 1, at: start + 20 },
  ];
  const maxV = Math.max(left.value, right.value, 1e-9);

  return (
    <DiagramBox width={width} height={height} exit={exit}>
      <svg width={width} height={height} style={svgFill}>
        <g opacity={enter}>
          {/* Stand */}
          <path
            d={`M ${cx - baseW / 2} ${baseY} L ${cx + baseW / 2} ${baseY}`}
            stroke={c.muted}
            strokeWidth={theme.strokeWidth * 2}
            strokeLinecap={theme.lineCap}
          />
          <line x1={cx} y1={pivotY} x2={cx} y2={baseY} stroke={c.muted} strokeWidth={theme.strokeWidth * 2} strokeLinecap={theme.lineCap} />
          {/* Beam */}
          <line
            x1={cx - Math.cos(theta) * L}
            y1={pivotY - Math.sin(theta) * L}
            x2={cx + Math.cos(theta) * L}
            y2={pivotY + Math.sin(theta) * L}
            stroke={c.text}
            strokeWidth={theme.strokeWidth * 1.5}
            strokeLinecap={theme.lineCap}
          />
          <circle cx={cx} cy={pivotY} r={theme.space(1.5)} fill={c.background} stroke={c.text} strokeWidth={theme.strokeWidth} />
          {sides.map(({ side, dir }, i) => {
            const ex = cx + dir * Math.cos(theta) * L;
            const ey = pivotY + dir * Math.sin(theta) * L;
            const py = ey + drop;
            const color = colorOf(side.color, i);
            return (
              <g key={i} opacity={act.dim(i)}>
                <line x1={ex} y1={ey} x2={ex - panW / 2} y2={py} stroke={c.muted} strokeWidth={theme.strokeWidth / 2} />
                <line x1={ex} y1={ey} x2={ex + panW / 2} y2={py} stroke={c.muted} strokeWidth={theme.strokeWidth / 2} />
                <path
                  d={`M ${ex - panW / 2} ${py} Q ${ex} ${py + theme.space(5)} ${ex + panW / 2} ${py} Z`}
                  fill={mix(c.surface, color, 0.25 + 0.2 * act.weight(i))}
                  stroke={color}
                  strokeWidth={theme.strokeWidth}
                  strokeLinejoin={theme.lineJoin}
                />
                <circle cx={ex} cy={ey} r={theme.space(0.75)} fill={c.text} />
              </g>
            );
          })}
        </g>
      </svg>

      {sides.map(({ side, dir, at }, i) => {
        const ex = cx + dir * Math.cos(theta) * L;
        const py = pivotY + dir * Math.sin(theta) * L + drop;
        const color = colorOf(side.color, i);
        const pop = popAt(frame, fps, at);
        const landed = progressAt(frame, fps, at, 'snappy');
        const r = theme.space(4) + theme.space(3.5) * Math.sqrt(side.value / maxV);
        const textW = Math.min(width / 2 - theme.space(6), theme.space(48));
        return (
          <React.Fragment key={i}>
            <div
              style={{
                position: 'absolute',
                left: ex - r,
                top: py - 2 * r - theme.strokeWidth / 2,
                width: 2 * r,
                height: 2 * r,
                borderRadius: '50%',
                backgroundColor: color,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: theme.shadows.card,
                opacity: pop.opacity * act.dim(i),
                transform: `translateY(${(1 - landed) * -60}px)`,
              }}
            >
              {side.icon && <Icon name={side.icon} size={r} color={c.onAccent} />}
            </div>
            <div
              style={{
                position: 'absolute',
                left: ex - textW / 2,
                top: py + theme.space(6.5),
                width: textW,
                textAlign: 'center',
                opacity: pop.opacity * act.dim(i),
              }}
            >
              <div
                style={{
                  color,
                  fontFamily: theme.fonts.heading,
                  fontSize: theme.fontSizes.h3,
                  fontWeight: theme.fontWeights.bold,
                  lineHeight: theme.lineHeights.tight,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {side.display ?? side.value.toLocaleString('en-US')}
              </div>
              <div style={{ ...titleText, color: c.textMuted, fontWeight: theme.fontWeights.medium, marginTop: theme.space(0.5) }}>{side.label}</div>
            </div>
          </React.Fragment>
        );
      })}
    </DiagramBox>
  );
};

export default ScaleBalance;
