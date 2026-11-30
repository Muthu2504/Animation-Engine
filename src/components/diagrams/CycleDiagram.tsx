import React from 'react';
import { theme } from '../../theme/theme';
import { linearAt, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon, type IconName } from '../shared/Icon';
import { arrowHead, detailText, DiagramBox, lerp, mix, popAt, svgFill, titleText, useDiagram, withAlpha, type ActiveProps } from './shared';

export const manifest: ComponentManifest = {
  name: 'cycle-diagram',
  group: 'diagram',
  oneLine: 'Stages on a ring with curved arrows; a highlight travels round the loop',
  useWhen: 'a process that repeats and returns to its start (water cycle, life cycle, feedback loop)',
  notIf: 'steps that end → process-steps; one center with unordered parts → hub-spoke',
  slots: ['stages[{label, detail?, icon?}]', 'center?{label?, icon?}', 'active?', 'activeAt?[{index, at}]'],
  options: { layout: ['ring', 'arc'] },
  stagings: ['build-up', 'focus-and-fade'],
  cost: 4,
  recall: true,
};

export interface CycleStage {
  label: string;
  detail?: string;
  icon?: IconName;
}

export interface CycleDiagramProps extends LifecycleProps, ActiveProps {
  /** 3–6 stages, clockwise from the top. */
  stages: CycleStage[];
  width: number;
  height: number;
  center?: { label?: string; icon?: IconName };
  stagger?: number;
  /** ring: a closed loop. arc: 3–5 stages along a rising arc with the loop implied (no closing arrow, no centre). */
  layout?: 'ring' | 'arc';
}

const c = theme.colors;
const TAU = Math.PI * 2;

export const CycleDiagram: React.FC<CycleDiagramProps> = ({ stages, width, height, center, stagger = 12, layout = 'ring', ...rest }) => {
  const { frame, fps, enter, exit, act, start } = useDiagram(rest);
  const n = stages.length;
  if (n === 0) return null;

  const nodeR = theme.space(5.5);
  const gap = theme.space(2);
  const labelW = Math.min(theme.space(40), width * 0.24);
  const hasDetail = stages.some((s) => s.detail);
  const labelH = theme.fontSizes.label * theme.lineHeights.snug + (hasDetail ? theme.fontSizes.caption * theme.lineHeights.snug * 2 : 0);
  const arc = layout === 'arc';
  const ARC_A0 = -0.9 * Math.PI;
  const ARC_SPAN = 0.8 * Math.PI;
  const R = arc
    ? Math.max(theme.space(14), Math.min((width / 2 - nodeR - labelW / 2) / 0.95, (height - 2 * nodeR - gap - labelH) / 0.69))
    : Math.max(theme.space(14), Math.min(height / 2 - nodeR - labelH - gap, width / 2 - nodeR - labelW - gap));
  const cx = width / 2;
  const cy = arc ? R + nodeR + Math.max(0, (height - (0.69 * R + 2 * nodeR + gap + labelH)) / 2) : height / 2;
  const angleOf = (i: number): number => (arc ? ARC_A0 + (i / Math.max(n - 1, 1)) * ARC_SPAN : -Math.PI / 2 + (i / n) * TAU);
  const at = (a: number): [number, number] => [cx + Math.cos(a) * R, cy + Math.sin(a) * R];
  const stageAt = (i: number): number => start + 4 + i * stagger;

  const headLen = theme.strokeWidth * 4;
  const pad = (nodeR + theme.space(1.5)) / R;

  // Travelling highlight: always moves forward (clockwise) round the ring.
  let halo: number | undefined;
  if (act.to !== undefined && act.to >= 0) {
    const from = act.from !== undefined && act.from >= 0 ? act.from : act.to;
    const to = !arc && act.to < from ? act.to + n : act.to;
    halo = angleOf(lerp(from, to, act.t));
  }
  const centerP = progressAt(frame, fps, start, 'snappy');

  return (
    <DiagramBox width={width} height={height} exit={exit}>
      <svg width={width} height={height} style={svgFill}>
        {!arc && <circle cx={cx} cy={cy} r={R} fill="none" stroke={c.surface} strokeWidth={theme.strokeWidth} opacity={enter} />}
        {stages.map((_, i) => {
          if (arc && i === n - 1) return null;
          const a0 = angleOf(i) + pad;
          const a1 = angleOf(i + 1) - pad;
          const p = linearAt(frame, stageAt(i) + 4, stagger - 2);
          if (p <= 0) return null;
          const tipA = lerp(a0, a1, p);
          const endA = Math.max(a0, tipA - (headLen * 0.7) / R);
          const [sx, sy] = at(a0);
          const [ex, ey] = at(endA);
          const [tx, ty] = at(tipA);
          const w = act.weight((i + 1) % n);
          const color = mix(c.muted, c.primary, w);
          return (
            <g key={i} opacity={0.55 + 0.45 * Math.max(act.dim(i), act.dim((i + 1) % n))}>
              <path d={`M ${sx} ${sy} A ${R} ${R} 0 ${endA - a0 > Math.PI ? 1 : 0} 1 ${ex} ${ey}`} fill="none" stroke={color} strokeWidth={theme.strokeWidth} strokeLinecap={theme.lineCap} />
              <polygon points={arrowHead(tx, ty, tipA + Math.PI / 2 - (headLen * 0.5) / R, headLen)} fill={color} />
            </g>
          );
        })}
        {halo !== undefined && (
          <circle
            cx={at(halo)[0]}
            cy={at(halo)[1]}
            r={nodeR + theme.space(1.5)}
            fill={withAlpha(c.primary, 0.18)}
            stroke={withAlpha(c.primary, 0.6)}
            strokeWidth={theme.strokeWidth / 2}
            opacity={act.any}
          />
        )}
        {stages.map((_, i) => {
          const pop = popAt(frame, fps, stageAt(i));
          const w = act.weight(i);
          const [x, y] = at(angleOf(i));
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={nodeR * pop.scale}
              fill={mix(c.surface, c.primary, w)}
              stroke={c.primary}
              strokeWidth={theme.strokeWidth}
              opacity={pop.opacity * act.dim(i)}
            />
          );
        })}
      </svg>

      {center && !arc && (
        <div
          style={{
            position: 'absolute',
            left: cx - R + nodeR + gap,
            top: cy - R + nodeR + gap,
            width: (R - nodeR - gap) * 2,
            height: (R - nodeR - gap) * 2,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: theme.space(1.5),
            textAlign: 'center',
            opacity: Math.min(1, centerP),
            transform: `scale(${0.8 + 0.2 * centerP})`,
          }}
        >
          {center.icon && <Icon name={center.icon} size={Math.min(theme.space(11), R * 0.36)} color={c.textMuted} />}
          {center.label && (
            <div style={{ ...titleText, fontSize: theme.fontSizes.body, maxWidth: R * 1.1, color: c.text }}>{center.label}</div>
          )}
        </div>
      )}

      {stages.map((s, i) => {
        const pop = popAt(frame, fps, stageAt(i));
        const w = act.weight(i);
        const a = angleOf(i);
        const [x, y] = at(a);
        const cos = Math.cos(a);
        const sin = Math.sin(a);
        const off = nodeR + gap;
        const labelPos: React.CSSProperties =
          arc || Math.abs(cos) < 0.35
            ? { left: x - labelW / 2, width: labelW, textAlign: 'center', ...(sin < 0 && !arc ? { bottom: height - (y - off) } : { top: y + off }) }
            : cos > 0
              ? { left: x + off, width: labelW, textAlign: 'left', top: y, transform: 'translateY(-50%)' }
              : { right: width - (x - off), width: labelW, textAlign: 'right', top: y, transform: 'translateY(-50%)' };
        return (
          <React.Fragment key={i}>
            <div
              style={{
                position: 'absolute',
                left: x - nodeR,
                top: y - nodeR,
                width: nodeR * 2,
                height: nodeR * 2,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: mix(c.text, c.onAccent, w),
                fontFamily: theme.fonts.heading,
                fontSize: theme.fontSizes.body,
                fontWeight: theme.fontWeights.bold,
                opacity: pop.opacity * act.dim(i),
                transform: `scale(${pop.scale})`,
              }}
            >
              {s.icon ? <Icon name={s.icon} size={nodeR} color={mix(c.text, c.onAccent, w)} /> : i + 1}
            </div>
            <div style={{ position: 'absolute', ...labelPos, opacity: pop.opacity * act.dim(i) }}>
              <div style={{ ...titleText }}>{s.label}</div>
              {s.detail && <div style={{ ...detailText, marginTop: theme.space(0.5) }}>{s.detail}</div>}
            </div>
          </React.Fragment>
        );
      })}
    </DiagramBox>
  );
};

export default CycleDiagram;
