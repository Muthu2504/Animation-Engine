import React from 'react';
import { theme } from '../../theme/theme';
import {
  DIRECTION_DISTANCE,
  linearAt,
  progressAt,
  springFor,
  staggerRank,
  type Entrance,
  type LifecycleProps,
  type StaggerOrder,
} from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon, type IconName } from '../shared/Icon';
import { arrowHead, clamp, detailText, DiagramBox, draw, lerp, mix, popAt, riseAt, svgFill, titleText, useDiagram, type ActiveProps } from './shared';

export const manifest: ComponentManifest = {
  name: 'process-steps',
  group: 'diagram',
  oneLine: 'Numbered steps in order with arrows between them',
  useWhen: 'explaining how something works or is done in 3–6 ordered steps',
  notIf: 'steps loop back to the start → cycle-diagram; branching yes/no → flowchart; dated events → timeline',
  slots: ['steps[{title, detail?, icon?}]', 'active?', 'activeAt?[{index, at}]'],
  options: {
    layout: ['row', 'zigzag', 'staircase', 'arch', 'chevrons', 'list', 'grid'],
    entrance: ['default', 'from-left', 'from-right', 'from-top', 'from-bottom', 'pop', 'slam', 'fade'],
    order: ['forward', 'reverse', 'centre', 'together'],
  },
  stagings: ['build-up', 'focus-and-fade'],
  cost: 4,
  recall: true,
};

export interface ProcessStep {
  title: string;
  detail?: string;
  icon?: IconName;
}

export type ProcessLayout = 'row' | 'zigzag' | 'staircase' | 'arch' | 'chevrons' | 'list' | 'grid';

export interface ProcessStepsProps extends LifecycleProps, ActiveProps {
  steps: ProcessStep[];
  width: number;
  height: number;
  layout?: ProcessLayout;
  /** Frames between one step appearing and the next. */
  stagger?: number;
  /** How each step arrives. 'default' keeps the layout's own rise/pop. */
  entrance?: Entrance | 'default';
  /** Which step goes first. Default first to last. */
  order?: StaggerOrder;
}

const c = theme.colors;

export const ProcessSteps: React.FC<ProcessStepsProps> = ({ steps, width, height, layout = 'row', stagger = 14, entrance = 'default', order = 'forward', ...rest }) => {
  const { frame, fps, exit, act, start } = useDiagram(rest);
  const n = steps.length;
  if (n === 0) return null;
  const slot = width / n;
  const stepAt = (i: number): number => start + 4 + staggerRank(i, n, order) * stagger;
  // Arrows draw as the later of the two steps they join arrives, so they never point at an empty spot.
  const lateArrow = order !== 'forward' || entrance !== 'default';
  const arrowAt = (i: number): number => (lateArrow ? Math.max(stepAt(i), stepAt(i + 1)) : stepAt(i)) + 5;
  const arrowLen = Math.max(stagger - 5, 8);
  /** Extra move for a step on top of the layout's own entrance (identity for 'default'). */
  const lift = (i: number): { x: number; y: number; s: number; o: number } => {
    if (entrance === 'default') return { x: 0, y: 0, s: 1, o: 1 };
    const p = progressAt(frame, fps, stepAt(i), springFor(entrance));
    const q = 1 - p;
    const D = DIRECTION_DISTANCE;
    switch (entrance) {
      case 'from-left': return { x: -q * D, y: 0, s: 1, o: p };
      case 'from-right': return { x: q * D, y: 0, s: 1, o: p };
      case 'from-top': return { x: 0, y: -q * D, s: 1, o: p };
      case 'from-bottom': return { x: 0, y: q * D, s: 1, o: p };
      case 'pop': return { x: 0, y: 0, s: 0.6 + 0.4 * p, o: Math.min(1, p * 2) };
      case 'slam': return { x: 0, y: 0, s: 1.6 - 0.6 * p, o: Math.min(1, p * 3) };
      case 'rise': return { x: 0, y: q * 40, s: 1, o: p };
      default: return { x: 0, y: 0, s: 1, o: p };
    }
  };
  const liftCss = (i: number, extra = ''): string => {
    const l = lift(i);
    return `${extra} translate(${l.x}px, ${l.y}px) scale(${l.s})`.trim();
  };
  const svgLift = (i: number): React.CSSProperties => ({ transform: liftCss(i), transformBox: 'fill-box', transformOrigin: 'center' });
  const hasDetail = steps.some((s) => s.detail);
  const labelH = theme.fontSizes.label * theme.lineHeights.snug * 2 + (hasDetail ? theme.fontSizes.caption * theme.lineHeights.snug * 2 + theme.space(0.5) : 0);
  const labelGap = theme.space(2);

  // ── Chevron pipeline ──
  if (layout === 'chevrons') {
    const gap = theme.space(1.5);
    const bandH = Math.min(theme.space(18), height * 0.4);
    const notch = bandH * 0.3;
    const cw = (width + (n - 1) * (notch - gap)) / n;
    const top = Math.max(0, (height - bandH - labelGap - (hasDetail ? labelH / 2 : 0)) / 2);
    return (
      <DiagramBox width={width} height={height} exit={exit}>
        <svg width={width} height={height} style={svgFill}>
          {steps.map((_s, i) => {
            const r = riseAt(frame, fps, stepAt(i));
            const w = act.weight(i);
            const x = i * (cw - notch + gap);
            const left = i === 0 ? `${x},${top} ` : `${x},${top} ${x + notch},${top + bandH / 2} `;
            const pts = `${left}${x},${top + bandH} ${x + cw - notch},${top + bandH} ${x + cw},${top + bandH / 2} ${x + cw - notch},${top}`;
            return (
              <polygon
                key={i}
                points={pts}
                fill={mix(c.surface, c.primary, w)}
                stroke={mix(c.border, c.primary, w)}
                strokeWidth={theme.strokeWidth}
                strokeLinejoin={theme.lineJoin}
                opacity={r.opacity * act.dim(i) * lift(i).o}
                style={{ ...svgLift(i), transform: liftCss(i, `translateX(${-r.shift * 40}px)`) }}
              />
            );
          })}
        </svg>
        {steps.map((s, i) => {
          const r = riseAt(frame, fps, stepAt(i));
          const w = act.weight(i);
          const x = i * (cw - notch + gap);
          const inner = x + (i === 0 ? theme.space(2) : notch + theme.space(1));
          const innerW = x + cw - notch - inner;
          return (
            <div key={i} style={{ opacity: r.opacity * act.dim(i) * lift(i).o, transform: liftCss(i, `translateX(${-r.shift * 40}px)`) }}>
              <div
                style={{
                  position: 'absolute',
                  left: inner,
                  top,
                  width: innerW,
                  height: bandH,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                  gap: theme.space(0.5),
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: theme.space(1),
                    color: mix(c.primary, c.onAccent, w),
                    fontFamily: theme.fonts.mono,
                    fontSize: theme.fontSizes.caption,
                    fontWeight: theme.fontWeights.medium,
                  }}
                >
                  {s.icon && <Icon name={s.icon} size={theme.fontSizes.label} color={mix(c.primary, c.onAccent, w)} />}
                  {String(i + 1).padStart(2, '0')}
                </div>
                <div style={{ ...titleText, color: mix(c.text, c.onAccent, w) }}>{s.title}</div>
              </div>
              {s.detail && (
                <div
                  style={{
                    ...detailText,
                    position: 'absolute',
                    left: x + (i === 0 ? 0 : notch / 2),
                    top: top + bandH + labelGap,
                    width: cw - notch - theme.space(2),
                    textAlign: 'center',
                    color: mix(c.textMuted, c.text, w),
                  }}
                >
                  {s.detail}
                </div>
              )}
            </div>
          );
        })}
      </DiagramBox>
    );
  }

  // ── Vertical list: numbered nodes down the left, text to the right ──
  if (layout === 'list') {
    const rowH = Math.min(height / n, theme.space(20));
    const Rl = clamp(rowH * 0.3, 28, 44);
    const top0 = (height - rowH * n) / 2;
    const cx = Rl + theme.strokeWidth;
    const textX = cx + Rl + theme.space(3);
    const cyOf = (i: number): number => top0 + rowH * (i + 0.5);
    return (
      <DiagramBox width={width} height={height} exit={exit}>
        <svg width={width} height={height} style={svgFill}>
          {steps.slice(0, -1).map((_, i) => {
            const y1 = cyOf(i) + Rl + theme.space(1);
            const y2 = cyOf(i + 1) - Rl - theme.space(1);
            const color = mix(c.muted, c.primary, Math.max(act.weight(i + 1), 0));
            return (
              <path
                key={i}
                d={`M ${cx} ${y1} L ${cx} ${y2}`}
                fill="none"
                stroke={color}
                strokeWidth={theme.strokeWidth}
                strokeLinecap={theme.lineCap}
                opacity={Math.min(act.dim(i), 1) * (0.6 + 0.4 * act.dim(i + 1))}
                {...draw(linearAt(frame, arrowAt(i), arrowLen))}
              />
            );
          })}
          {steps.map((_, i) => {
            const pop = popAt(frame, fps, stepAt(i));
            const w = act.weight(i);
            return (
              <circle
                key={i}
                cx={cx}
                cy={cyOf(i)}
                r={Rl * pop.scale * (1 + 0.1 * w)}
                fill={mix(c.surface, c.primary, w)}
                stroke={c.primary}
                strokeWidth={theme.strokeWidth}
                opacity={pop.opacity * act.dim(i) * lift(i).o}
                style={svgLift(i)}
              />
            );
          })}
        </svg>
        {steps.map((s, i) => {
          const pop = popAt(frame, fps, stepAt(i));
          const row = riseAt(frame, fps, stepAt(i) + 4);
          const w = act.weight(i);
          const l = lift(i);
          return (
            <React.Fragment key={i}>
              <div
                style={{
                  position: 'absolute',
                  left: cx - Rl,
                  top: cyOf(i) - Rl,
                  width: Rl * 2,
                  height: Rl * 2,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: mix(c.text, c.onAccent, w),
                  fontFamily: theme.fonts.heading,
                  fontSize: theme.fontSizes.body,
                  fontWeight: theme.fontWeights.bold,
                  opacity: pop.opacity * act.dim(i) * l.o,
                  transform: liftCss(i, `scale(${pop.scale})`),
                }}
              >
                {s.icon ? <Icon name={s.icon} size={Rl * 0.9} color={mix(c.text, c.onAccent, w)} /> : i + 1}
              </div>
              <div
                style={{
                  position: 'absolute',
                  left: textX,
                  top: cyOf(i) - rowH / 2,
                  width: width - textX,
                  height: rowH,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  gap: theme.space(0.5),
                  opacity: row.opacity * act.dim(i) * l.o,
                  transform: liftCss(i, `translateX(${-row.shift * 40}px)`),
                }}
              >
                <div style={{ ...titleText, fontSize: theme.fontSizes.body, color: mix(c.text, c.text, w) }}>{s.title}</div>
                {s.detail && <div style={{ ...detailText, fontSize: theme.fontSizes.label }}>{s.detail}</div>}
              </div>
            </React.Fragment>
          );
        })}
      </DiagramBox>
    );
  }

  // ── Circle nodes with arrows ──
  // grid: 4–6 steps over two rows, reading left to right; a bent arrow carries on from the end of row one.
  const gridCols = Math.ceil(n / 2);
  const slotW = layout === 'grid' ? width / gridCols : slot;
  const R = clamp(slotW * 0.2, 36, 56);
  const labelW = Math.min(slotW - theme.space(3), theme.space(40));
  const rowH = height / 2;
  const gridY = (i: number): number => Math.floor(i / gridCols) * rowH + R + theme.strokeWidth;
  const cyTop = R + theme.strokeWidth;
  const cyBottom = height - labelH - labelGap - R;
  const cyMid = (cyTop + cyBottom) / 2;
  const span = Math.max(0, cyBottom - cyTop);
  const tOf = (i: number): number => (n === 1 ? 0.5 : i / (n - 1));
  const yOf = (i: number): number => {
    switch (layout) {
      case 'grid':
        return gridY(i);
      case 'zigzag': {
        const amp = Math.min(span / 2, theme.space(14));
        return cyMid + (i % 2 === 0 ? -amp : amp);
      }
      case 'staircase': {
        const rise = Math.min(span, theme.space(52));
        return cyMid + rise / 2 - rise * tOf(i);
      }
      case 'arch': {
        const rise = Math.min(span, theme.space(36));
        return cyMid + rise / 2 - rise * Math.sin(Math.PI * tOf(i));
      }
      default:
        return cyMid;
    }
  };
  const xOf = (i: number): number => (layout === 'grid' ? slotW * ((i % gridCols) + 0.5) : slot * (i + 0.5));

  return (
    <DiagramBox width={width} height={height} exit={exit}>
      <svg width={width} height={height} style={svgFill}>
        {steps.slice(0, -1).map((_, i) => {
          if (layout === 'grid' && (i + 1) % gridCols === 0) {
            // Row break: down from under the last label, across the gap, down into the first node of the next row.
            const xL = xOf(i);
            const xF = xOf(i + 1);
            const yStart = yOf(i) + R + labelGap + labelH + theme.space(1);
            const yEnd = yOf(i + 1) - R - theme.space(1.5);
            const yMid = (yStart + yEnd) / 2;
            const headLen = theme.strokeWidth * 4;
            const color = mix(c.muted, c.primary, Math.max(act.weight(i + 1), 0));
            return (
              <g key={i} opacity={Math.min(act.dim(i), 1) * (0.6 + 0.4 * act.dim(i + 1))}>
                <path d={`M ${xL} ${yStart} L ${xL} ${yMid} L ${xF} ${yMid} L ${xF} ${yEnd - headLen * 0.7}`} fill="none" stroke={color} strokeWidth={theme.strokeWidth} strokeLinecap={theme.lineCap} strokeLinejoin="round" {...draw(linearAt(frame, arrowAt(i), arrowLen * 2))} />
                <polygon points={arrowHead(xF, yEnd, Math.PI / 2, headLen)} fill={color} opacity={linearAt(frame, arrowAt(i) + arrowLen * 2 - 3, 3)} />
              </g>
            );
          }
          const [x1, y1, x2, y2] = [xOf(i), yOf(i), xOf(i + 1), yOf(i + 1)];
          const dist = Math.hypot(x2 - x1, y2 - y1);
          const bulge = layout === 'arch' ? dist * 0.12 : 0;
          // Control point pushed "outward" (up) for the arch.
          const nx = (y2 - y1) / dist;
          const ny = -(x2 - x1) / dist;
          const qx = (x1 + x2) / 2 + nx * bulge;
          const qy = (y1 + y2) / 2 + ny * bulge;
          const a1 = Math.atan2(qy - y1, qx - x1);
          const a2 = Math.atan2(y2 - qy, x2 - qx);
          const headLen = theme.strokeWidth * 4;
          const sx = x1 + Math.cos(a1) * (R + theme.space(1.5));
          const sy = y1 + Math.sin(a1) * (R + theme.space(1.5));
          const tipX = x2 - Math.cos(a2) * (R + theme.space(1.5));
          const tipY = y2 - Math.sin(a2) * (R + theme.space(1.5));
          const ex = tipX - Math.cos(a2) * headLen * 0.7;
          const ey = tipY - Math.sin(a2) * headLen * 0.7;
          const p = linearAt(frame, arrowAt(i), arrowLen);
          const w = Math.max(act.weight(i + 1) * 1, 0);
          const color = mix(c.muted, c.primary, w);
          return (
            <g key={i} opacity={Math.min(act.dim(i), 1) * (0.6 + 0.4 * act.dim(i + 1))}>
              <path d={`M ${sx} ${sy} Q ${qx} ${qy} ${ex} ${ey}`} fill="none" stroke={color} strokeWidth={theme.strokeWidth} strokeLinecap={theme.lineCap} {...draw(p)} />
              <polygon points={arrowHead(tipX, tipY, a2, headLen)} fill={color} opacity={linearAt(frame, arrowAt(i) + arrowLen - 3, 3)} />
            </g>
          );
        })}
        {steps.map((_, i) => {
          const pop = popAt(frame, fps, stepAt(i));
          const w = act.weight(i);
          return (
            <circle
              key={i}
              cx={xOf(i)}
              cy={yOf(i)}
              r={R * pop.scale * (1 + 0.1 * w)}
              fill={mix(c.surface, c.primary, w)}
              stroke={c.primary}
              strokeWidth={theme.strokeWidth}
              opacity={pop.opacity * act.dim(i) * lift(i).o}
              style={svgLift(i)}
            />
          );
        })}
      </svg>
      {steps.map((s, i) => {
        const pop = popAt(frame, fps, stepAt(i));
        const label = riseAt(frame, fps, stepAt(i) + 4);
        const w = act.weight(i);
        const x = xOf(i);
        const y = yOf(i);
        return (
          <React.Fragment key={i}>
            <div
              style={{
                position: 'absolute',
                left: x - R,
                top: y - R,
                width: R * 2,
                height: R * 2,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: mix(c.text, c.onAccent, w),
                fontFamily: theme.fonts.heading,
                fontSize: lerp(theme.fontSizes.body, theme.fontSizes.h3, (R - 36) / 20),
                fontWeight: theme.fontWeights.bold,
                opacity: pop.opacity * act.dim(i) * lift(i).o,
                transform: liftCss(i, `scale(${pop.scale})`),
              }}
            >
              {s.icon ? <Icon name={s.icon} size={R * 0.9} color={mix(c.text, c.onAccent, w)} /> : i + 1}
            </div>
            <div
              style={{
                position: 'absolute',
                left: x - labelW / 2,
                top: y + R + labelGap,
                width: labelW,
                textAlign: 'center',
                opacity: label.opacity * act.dim(i) * lift(i).o,
                transform: liftCss(i, `translateY(${label.shift * 16}px)`),
              }}
            >
              <div style={{ ...titleText }}>
                {s.icon && <span style={{ color: mix(c.textMuted, c.primary, w), fontFamily: theme.fonts.mono }}>{i + 1}. </span>}
                {s.title}
              </div>
              {s.detail && <div style={{ ...detailText, marginTop: theme.space(0.5) }}>{s.detail}</div>}
            </div>
          </React.Fragment>
        );
      })}
    </DiagramBox>
  );
};

export default ProcessSteps;
