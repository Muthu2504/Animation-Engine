import React from 'react';
import { theme } from '../../theme/theme';
import { easeAt, linearAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { arrowHead, colorOf, DiagramBox, draw, mix, popAt, svgFill, titleText, useDiagram, withAlpha, type ActiveProps, type DiagramColor } from './shared';
import { endAngle, roundedPath, simplify, textWidth, type Pt } from './paths';

export const manifest: ComponentManifest = {
  name: 'gantt-chart',
  group: 'diagram',
  oneLine: 'Tasks as rows of bars on a time axis, with dependencies, milestones and a today line',
  useWhen: 'a schedule or project plan: who does what when, overlapping tasks, what waits on what (3–10 tasks)',
  notIf: 'single dated events → timeline; ordered steps without durations → process-steps; future phases as a journey → roadmap',
  slots: [
    'tasks[{id?, label, start, end?, milestone?, group?, color?, after?[ids]}]',
    'span? (axis length in units)',
    'ticks?[labels]',
    'today?',
    'active? (task index)',
    'activeAt?[{index, at}]',
  ],
  options: { unit: ['day', 'week', 'month'] },
  stagings: ['build-up', 'focus-and-fade'],
  cost: 5,
  recall: true,
};

export interface GanttTask {
  /** Used by `after`; defaults to the label. */
  id?: string;
  label: string;
  /** Start, in axis units from 0. */
  start: number;
  /** End, in axis units (exclusive). Omit for a milestone. */
  end?: number;
  /** Draw as a diamond at `start` instead of a bar. */
  milestone?: boolean;
  /** Tasks with the same group sit under one header and share a color. */
  group?: string;
  color?: DiagramColor;
  /** Ids (or labels) of tasks that must finish first — drawn as elbow arrows. */
  after?: string[];
}

export interface GanttChartProps extends LifecycleProps, ActiveProps {
  tasks: GanttTask[];
  width: number;
  height: number;
  unit?: 'day' | 'week' | 'month';
  /** Number of units on the axis. Default: the latest task end. */
  span?: number;
  /** Custom axis labels, one per unit. */
  ticks?: string[];
  /** Month the axis starts on (0 = Jan) when unit is 'month'. */
  firstMonth?: number;
  /** Position of the "today" line, in units. */
  today?: number;
  todayLabel?: string;
  /** Frames between one bar starting to grow and the next. */
  stagger?: number;
}

const c = theme.colors;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const GROW = 16;

type Row = { kind: 'group'; label: string; gi: number } | { kind: 'task'; ti: number };

export const GanttChart: React.FC<GanttChartProps> = ({
  tasks,
  width,
  height,
  unit = 'week',
  span,
  ticks,
  firstMonth = 0,
  today,
  todayLabel = 'Today',
  stagger = 10,
  ...rest
}) => {
  const { frame, fps, exit, act, start } = useDiagram(rest);
  if (tasks.length === 0) return null;

  const total = span ?? Math.max(...tasks.map((t) => t.end ?? t.start + 1));
  const tickLabel = (u: number): string =>
    ticks?.[u] ?? (unit === 'month' ? MONTHS[(firstMonth + u) % 12] : `${unit === 'day' ? 'Day' : 'Week'} ${u + 1}`);

  // Rows (group headers inserted where the group changes).
  const groups: string[] = [];
  const rows: Row[] = [];
  let lastGroup: string | undefined;
  tasks.forEach((t, ti) => {
    if (t.group !== undefined && t.group !== lastGroup) {
      if (!groups.includes(t.group)) groups.push(t.group);
      rows.push({ kind: 'group', label: t.group, gi: groups.indexOf(t.group) });
    }
    lastGroup = t.group;
    rows.push({ kind: 'task', ti });
  });

  const todayH = today !== undefined ? theme.space(5) : 0;
  const axisH = todayH + theme.space(5);
  const groupWeight = 0.7;
  const units = rows.reduce((s, r) => s + (r.kind === 'group' ? groupWeight : 1), 0);
  const rowH = Math.min(theme.space(9), (height - axisH) / units);
  const rowTop: number[] = [];
  let y = axisH;
  rows.forEach((r) => {
    rowTop.push(y);
    y += r.kind === 'group' ? rowH * groupWeight : rowH;
  });
  const bottom = y;
  const taskRow = new Map<number, number>();
  rows.forEach((r, ri) => r.kind === 'task' && taskRow.set(r.ti, ri));
  const rowCY = (ti: number): number => rowTop[taskRow.get(ti) ?? 0] + rowH / 2;

  const labelFont = rowH < theme.space(7) ? theme.fontSizes.caption : theme.fontSizes.label;
  const labelW = Math.min(width * 0.3, Math.max(theme.space(20), ...tasks.map((t) => textWidth(t.label, labelFont) + theme.space(4))));
  const plotX = labelW;
  const plotW = width - labelW - theme.space(1);
  const xOf = (u: number): number => plotX + (u / total) * plotW;
  const cellW = plotW / total;
  const tickEvery = Math.max(1, Math.ceil(textWidth(tickLabel(0), theme.fontSizes.caption) / (cellW * 0.9)));

  const barH = rowH * 0.56;
  const diamond = barH * 0.5;
  const barAt = (ti: number): number => start + 10 + ti * stagger;
  const buildEnd = barAt(tasks.length - 1) + GROW;
  const colorOfTask = (t: GanttTask): string =>
    t.color ? colorOf(t.color, 0) : t.milestone ? c.secondary : t.group !== undefined ? colorOf(undefined, groups.indexOf(t.group)) : c.primary;

  const idOf = (t: GanttTask): string => t.id ?? t.label;
  const indexById = new Map(tasks.map((t, i) => [idOf(t), i]));
  const leftEdge = (t: GanttTask): number => xOf(t.start) - (t.milestone ? diamond : 0);
  const rightEdge = (t: GanttTask): number => (t.milestone ? xOf(t.start) + diamond : xOf(t.end ?? t.start + 1));

  // Dependency arrows (finish → start).
  const deps: { from: number; to: number; pts: Pt[] }[] = [];
  tasks.forEach((t, ti) =>
    (t.after ?? []).forEach((pid) => {
      const pj = indexById.get(pid);
      if (pj === undefined) return;
      const pe = rightEdge(tasks[pj]);
      const py = rowCY(pj);
      const ts = leftEdge(t);
      const ty = rowCY(ti);
      const g = theme.space(2);
      const down = ty > py ? 1 : -1;
      const te = rightEdge(t);
      const dropX = Math.max(pe, ts) + g;
      const pts: Pt[] =
        ts - pe >= g * 2
          ? [[pe, py], [pe + g, py], [pe + g, ty], [ts, ty]]
          : !t.milestone && dropX <= te - g
            ? [[pe, py], [dropX, py], [dropX, ty - down * (barH / 2)]]
            : (() => {
              const midY = down > 0 ? rowTop[taskRow.get(ti) ?? 0] : rowTop[taskRow.get(ti) ?? 0] + rowH;
              return [[pe, py], [pe + g, py], [pe + g, midY], [ts - g, midY], [ts - g, ty], [ts, ty]] as Pt[];
            })();
      deps.push({ from: pj, to: ti, pts: simplify(pts) });
    }),
  );

  const headLen = theme.strokeWidth * 3.5;
  const gridP = easeAt(frame, start, 14);
  const todayP = today !== undefined ? easeAt(frame, buildEnd + 6, 14) : 0;
  const todayX = today !== undefined ? xOf(today) : 0;

  return (
    <DiagramBox width={width} height={height} exit={exit}>
      <svg width={width} height={height} style={svgFill}>
        {/* Row highlight bands */}
        {tasks.map((_t, ti) => {
          const w = act.weight(ti);
          if (w <= 0) return null;
          return (
            <rect key={ti} x={0} y={rowTop[taskRow.get(ti) ?? 0]} width={width} height={rowH} rx={theme.radius} fill={withAlpha(c.primary, 0.14 * w)} />
          );
        })}
        {/* Grid lines at unit boundaries */}
        {Array.from({ length: total + 1 }, (_, u) => (
          <line
            key={u}
            x1={xOf(u)}
            x2={xOf(u)}
            y1={axisH - theme.space(1)}
            y2={axisH - theme.space(1) + (bottom - axisH + theme.space(1)) * gridP}
            stroke={c.border}
            strokeWidth={theme.strokeWidth / 2}
            strokeDasharray={u === 0 ? undefined : `${theme.strokeWidth} ${theme.strokeWidth * 3}`}
            strokeLinecap={theme.lineCap}
          />
        ))}
        <line x1={plotX} x2={plotX + plotW * gridP} y1={axisH - theme.space(1)} y2={axisH - theme.space(1)} stroke={c.border} strokeWidth={theme.strokeWidth} strokeLinecap={theme.lineCap} />
        {/* Group header rules */}
        {rows.map((r, ri) => {
          if (r.kind !== 'group') return null;
          const firstTask = rows[ri + 1]?.kind === 'task' ? (rows[ri + 1] as { ti: number }).ti : 0;
          const p = easeAt(frame, barAt(firstTask) - 6, 14);
          const ly = rowTop[ri] + rowH * groupWeight - theme.space(0.75);
          if (p <= 0) return null;
          return <line key={ri} x1={0} x2={width * p} y1={ly} y2={ly} stroke={withAlpha(colorOf(undefined, r.gi), 0.5)} strokeWidth={theme.strokeWidth / 2} strokeLinecap={theme.lineCap} />;
        })}
        {/* Dependencies */}
        {deps.map((d, k) => {
          const p = linearAt(frame, barAt(d.to) - 4, 10);
          const w = Math.max(act.weight(d.from), act.weight(d.to));
          const color = mix(c.textMuted, c.primary, w);
          const ang = endAngle(d.pts);
          const tip = d.pts[d.pts.length - 1];
          const tipPt: Pt = [tip[0] - Math.cos(ang) * theme.strokeWidth / 2, tip[1] - Math.sin(ang) * theme.strokeWidth / 2];
          return (
            <g key={k} opacity={(0.5 + 0.5 * Math.max(act.dim(d.from), act.dim(d.to))) * 0.95}>
              <path d={roundedPath(d.pts, headLen * 0.7, theme.radius)} fill="none" stroke={color} strokeWidth={theme.strokeWidth / 2} strokeLinecap={theme.lineCap} strokeLinejoin={theme.lineJoin} {...draw(p)} />
              <polygon points={arrowHead(tipPt[0], tipPt[1], ang, headLen)} fill={color} opacity={linearAt(frame, barAt(d.to) + 4, 3)} />
            </g>
          );
        })}
        {/* Bars and milestones */}
        {tasks.map((t, ti) => {
          const cy = rowCY(ti);
          const w = act.weight(ti);
          const color = colorOfTask(t);
          if (t.milestone) {
            const pop = popAt(frame, fps, barAt(ti));
            const x = xOf(t.start);
            const s = diamond * pop.scale * (1 + 0.15 * w);
            return (
              <polygon
                key={ti}
                points={`${x},${cy - s} ${x + s},${cy} ${x},${cy + s} ${x - s},${cy}`}
                fill={color}
                stroke={mix(c.background, c.onAccent, w)}
                strokeWidth={theme.strokeWidth / 2}
                strokeLinejoin={theme.lineJoin}
                opacity={pop.opacity * act.dim(ti)}
              />
            );
          }
          const p = easeAt(frame, barAt(ti), GROW);
          const x0 = xOf(t.start);
          const full = Math.max(barH, xOf(t.end ?? t.start + 1) - x0);
          const bw = Math.max(0, full * p);
          return (
            <g key={ti} opacity={linearAt(frame, barAt(ti), 4) * act.dim(ti)}>
              <rect
                x={x0}
                y={cy - barH / 2}
                width={bw}
                height={barH}
                rx={Math.min(theme.radius, barH / 2, bw / 2)}
                fill={mix(color, c.onAccent, 0.12 * w)}
                stroke={w > 0 ? withAlpha(c.onAccent, 0.9 * w) : 'none'}
                strokeWidth={theme.strokeWidth / 2}
              />
              {w > 0 && (
                <rect
                  x={x0 - theme.space(0.75)}
                  y={cy - barH / 2 - theme.space(0.75)}
                  width={bw + theme.space(1.5)}
                  height={barH + theme.space(1.5)}
                  rx={Math.min(theme.radius, barH / 2) + theme.space(0.75)}
                  fill="none"
                  stroke={withAlpha(color, 0.35 * w)}
                  strokeWidth={theme.strokeWidth}
                />
              )}
            </g>
          );
        })}
        {/* Today line */}
        {today !== undefined && todayP > 0 && (
          <line x1={todayX} x2={todayX} y1={axisH - theme.space(1)} y2={axisH - theme.space(1) + (bottom - axisH + theme.space(1)) * todayP} stroke={c.secondary} strokeWidth={theme.strokeWidth / 2} strokeLinecap={theme.lineCap} />
        )}
      </svg>

      {/* Axis labels */}
      {Array.from({ length: total }, (_, u) =>
        u % tickEvery === 0 ? (
          <div
            key={u}
            style={{
              position: 'absolute',
              left: xOf(u + Math.min(tickEvery, total - u) / 2),
              top: todayH,
              transform: 'translateX(-50%)',
              color: c.textMuted,
              fontSize: theme.fontSizes.caption,
              fontWeight: theme.fontWeights.medium,
              lineHeight: `${theme.space(3)}px`,
              whiteSpace: 'nowrap',
              fontVariantNumeric: 'tabular-nums',
              opacity: linearAt(frame, start + u * 1.5, 8),
            }}
          >
            {tickLabel(u)}
          </div>
        ) : null,
      )}

      {/* Row labels */}
      {rows.map((r, ri) => {
        if (r.kind === 'group') {
          const firstTask = rows[ri + 1]?.kind === 'task' ? (rows[ri + 1] as { ti: number }).ti : 0;
          return (
            <div
              key={ri}
              style={{
                position: 'absolute',
                left: 0,
                top: rowTop[ri],
                height: rowH * groupWeight - theme.space(1.25),
                display: 'flex',
                alignItems: 'flex-end',
                color: colorOf(undefined, r.gi),
                fontSize: theme.fontSizes.caption,
                fontWeight: theme.fontWeights.bold,
                letterSpacing: theme.letterSpacing.wide,
                textTransform: 'uppercase',
                whiteSpace: 'nowrap',
                opacity: linearAt(frame, barAt(firstTask) - 6, 8),
              }}
            >
              {r.label}
            </div>
          );
        }
        const t = tasks[r.ti];
        const w = act.weight(r.ti);
        return (
          <div
            key={ri}
            style={{
              ...titleText,
              position: 'absolute',
              left: t.group !== undefined ? theme.space(2) : 0,
              top: rowTop[ri],
              width: labelW - theme.space(3),
              height: rowH,
              display: 'flex',
              alignItems: 'center',
              fontSize: labelFont,
              fontWeight: w > 0.5 ? theme.fontWeights.bold : theme.fontWeights.semibold,
              color: mix(t.milestone ? c.textMuted : c.text, c.onAccent, w),
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              opacity: linearAt(frame, barAt(r.ti) - 4, 8) * act.dim(r.ti),
            }}
          >
            {t.milestone && (
              <span
                style={{
                  display: 'inline-block',
                  width: theme.space(1.25),
                  height: theme.space(1.25),
                  marginRight: theme.space(1),
                  backgroundColor: colorOfTask(t),
                  transform: 'rotate(45deg)',
                  flexShrink: 0,
                }}
              />
            )}
            {t.label}
          </div>
        );
      })}

      {/* Today pill */}
      {today !== undefined && (
        <div
          style={{
            position: 'absolute',
            left: todayX,
            top: 0,
            height: todayH - theme.space(1),
            transform: `translateX(-50%) scale(${popAt(frame, fps, buildEnd + 4).scale})`,
            display: 'flex',
            alignItems: 'center',
            padding: `0 ${theme.space(1.5)}px`,
            borderRadius: theme.radius,
            backgroundColor: c.secondary,
            color: c.onAccent,
            fontSize: theme.fontSizes.caption,
            fontWeight: theme.fontWeights.bold,
            whiteSpace: 'nowrap',
            opacity: popAt(frame, fps, buildEnd + 4).opacity,
          }}
        >
          {todayLabel}
        </div>
      )}
    </DiagramBox>
  );
};

export default GanttChart;
