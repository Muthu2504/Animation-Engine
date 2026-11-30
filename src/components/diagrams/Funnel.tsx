import React from 'react';
import { theme } from '../../theme/theme';
import { linearAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon } from '../shared/Icon';
import { DiagramBox, draw, lerp, mix, popAt, riseAt, svgFill, titleText, useDiagram, type ActiveProps } from './shared';

export const manifest: ComponentManifest = {
  name: 'funnel',
  group: 'diagram',
  oneLine: 'Narrowing stages that drop in, each with a value and label',
  useWhen: 'a quantity shrinks stage by stage (sign-ups → buyers, candidates → approved)',
  notIf: 'stages do not shrink → process-steps; a ranking of importance → pyramid',
  slots: ['stages[{label, value, display?}]', 'active?', 'activeAt?[{index, at}]'],
  options: { taper: ['even', 'proportional'], showConversion: ['true', 'false'] },
  stagings: ['build-up', 'focus-and-fade'],
  cost: 4,
  recall: true,
};

export interface FunnelStage {
  label: string;
  value: number;
  /** Text shown instead of the raw value, e.g. "10,000+". */
  display?: string;
}

export interface FunnelProps extends LifecycleProps, ActiveProps {
  /** 3–5 stages, widest first. */
  stages: FunnelStage[];
  width: number;
  height: number;
  /** Show the % that carries over between stages. */
  showConversion?: boolean;
  /** `even`: fixed narrowing per stage. `proportional`: widths follow the values. */
  taper?: 'even' | 'proportional';
  stagger?: number;
}

const c = theme.colors;

const formatValue = (v: number): string => v.toLocaleString('en-US');
const formatPct = (r: number): string => `${r * 100 >= 10 ? Math.round(r * 100) : Math.round(r * 1000) / 10}%`;

export const Funnel: React.FC<FunnelProps> = ({ stages, width, height, showConversion = true, taper = 'even', stagger = 12, ...rest }) => {
  const { frame, fps, exit, act, start } = useDiagram(rest);
  const n = stages.length;
  if (n === 0) return null;

  const gap = theme.space(1);
  const convW = showConversion ? theme.space(11) : 0;
  const leader = theme.space(7);
  const labelW = Math.min(theme.space(46), width * 0.28);
  const fw = width - convW - leader - labelW;
  const fcx = convW + fw / 2;
  const stageH = Math.min(theme.space(20), (height - (n - 1) * gap) / n);
  const top = (height - (n * stageH + (n - 1) * gap)) / 2;
  const minFrac = 0.3;
  const first = Math.max(stages[0].value, 1e-9);
  /** Funnel width at boundary k (0 = top of stage 0 … n = bottom of the last). */
  const widthAt = (k: number): number => {
    if (taper === 'even') return fw * lerp(1, minFrac, k / n);
    const v = k < n ? stages[k].value : stages[n - 1].value * 0.7;
    return fw * Math.max(0.12, Math.min(1, v / first));
  };
  const labelX = convW + fw + leader;
  const stageAt = (i: number): number => start + 4 + i * stagger;

  return (
    <DiagramBox width={width} height={height} exit={exit}>
      <svg width={width} height={height} style={svgFill}>
        {stages.map((_, i) => {
          const r = riseAt(frame, fps, stageAt(i));
          const w = act.weight(i);
          const y0 = top + i * (stageH + gap);
          const y1 = y0 + stageH;
          const w0 = widthAt(i) / 2;
          const w1 = widthAt(i + 1) / 2;
          const base = mix(c.primary, c.background, 0.1 + 0.5 * (n === 1 ? 0 : i / (n - 1)));
          const fill = mix(base, c.primary, w);
          const midEdge = fcx + (w0 + w1) / 2;
          const lp = linearAt(frame, stageAt(i) + 6, 8);
          return (
            <g key={i} opacity={act.dim(i)}>
              <polygon
                points={`${fcx - w0},${y0} ${fcx + w0},${y0} ${fcx + w1},${y1} ${fcx - w1},${y1}`}
                fill={fill}
                stroke={fill}
                strokeWidth={theme.strokeWidth}
                strokeLinejoin={theme.lineJoin}
                opacity={r.opacity}
                transform={`translate(0 ${-r.shift * 70})`}
              />
              <line
                x1={midEdge + theme.space(1.5)}
                y1={(y0 + y1) / 2}
                x2={labelX - theme.space(1.5)}
                y2={(y0 + y1) / 2}
                stroke={mix(c.border, c.primary, w)}
                strokeWidth={theme.strokeWidth / 2}
                strokeLinecap={theme.lineCap}
                {...draw(lp)}
              />
            </g>
          );
        })}
      </svg>
      {stages.map((s, i) => {
        const r = riseAt(frame, fps, stageAt(i));
        const label = riseAt(frame, fps, stageAt(i) + 10);
        const y0 = top + i * (stageH + gap);
        const w1 = widthAt(i + 1);
        const conv = i > 0 && showConversion ? s.value / Math.max(stages[i - 1].value, 1e-9) : undefined;
        const chip = popAt(frame, fps, stageAt(i) + 6);
        return (
          <React.Fragment key={i}>
            <div
              style={{
                position: 'absolute',
                left: fcx - w1 / 2,
                top: y0,
                width: w1,
                height: stageH,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: theme.onFill(mix(mix(c.primary, c.background, 0.1 + 0.5 * (n === 1 ? 0 : i / (n - 1))), c.primary, act.weight(i))),
                fontFamily: theme.fonts.heading,
                fontSize: stageH >= theme.space(12) ? theme.fontSizes.h3 : theme.fontSizes.body,
                fontWeight: theme.fontWeights.bold,
                fontVariantNumeric: 'tabular-nums',
                opacity: r.opacity * act.dim(i),
                transform: `translateY(${-r.shift * 70}px)`,
              }}
            >
              {s.display ?? formatValue(s.value)}
            </div>
            <div
              style={{
                ...titleText,
                position: 'absolute',
                left: labelX,
                top: y0 + stageH / 2,
                width: labelW,
                fontSize: theme.fontSizes.body,
                opacity: label.opacity * act.dim(i),
                transform: `translate(${label.shift * 20}px, -50%)`,
              }}
            >
              {s.label}
            </div>
            {conv !== undefined && (
              <div
                style={{
                  position: 'absolute',
                  right: width - (fcx - widthAt(i) / 2 - theme.space(1.5)),
                  top: y0 - gap / 2,
                  display: 'flex',
                  alignItems: 'center',
                  gap: theme.space(0.5),
                  color: c.textMuted,
                  fontFamily: theme.fonts.mono,
                  fontSize: theme.fontSizes.caption,
                  fontWeight: theme.fontWeights.medium,
                  whiteSpace: 'nowrap',
                  opacity: chip.opacity * (0.5 + 0.5 * act.dim(i)),
                  transform: `translateY(-50%) scale(${chip.scale})`,
                  transformOrigin: 'right center',
                }}
              >
                <Icon name="arrow-down" size={theme.fontSizes.caption} color={c.textMuted} />
                {formatPct(conv)}
              </div>
            )}
          </React.Fragment>
        );
      })}
    </DiagramBox>
  );
};

export default Funnel;
