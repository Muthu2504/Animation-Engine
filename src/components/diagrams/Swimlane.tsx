import React from 'react';
import { theme } from '../../theme/theme';
import { easeAt, linearAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon, type IconName } from '../shared/Icon';
import { activeState, arrowHead, colorOf, DiagramBox, draw, hairline, mix, popAt, riseAt, svgFill, titleText, useDiagram, withAlpha, type ActiveProps } from './shared';
import { endAngle, pointAlong, roundedPath, simplify, Token, type Pt } from './paths';

export const manifest: ComponentManifest = {
  name: 'swimlane',
  group: 'diagram',
  oneLine: 'Horizontal lanes per actor with steps placed along one left-to-right flow; a token can travel it',
  useWhen: 'a process shared by 2–5 people or systems: who does each step and how work is handed over',
  notIf: 'one actor only → process-steps; yes/no branching → flowchart or decision-tree; dated events → timeline',
  slots: [
    'lanes[{label, icon?}]',
    'steps[{id, lane, label, col?, icon?}]',
    'links?[{from, to, label?}] (default: steps in order)',
    'path?[step ids the token visits]',
    'active? (step index)',
    'activeAt?[{index, at}]',
  ],
  stagings: ['build-up', 'focus-and-fade'],
  cost: 6,
  recall: true,
};

export interface SwimlaneLane {
  label: string;
  icon?: IconName;
}

export interface SwimlaneStep {
  id: string;
  /** Lane index (0 = top). */
  lane: number;
  label: string;
  /** Column along the flow. Default: the step's index. */
  col?: number;
  icon?: IconName;
}

export interface SwimlaneLink {
  from: string;
  to: string;
  label?: string;
}

export interface SwimlaneProps extends LifecycleProps, ActiveProps {
  lanes: SwimlaneLane[];
  /** Built in this order. */
  steps: SwimlaneStep[];
  /** Arrows; default joins the steps in order. */
  links?: SwimlaneLink[];
  width: number;
  height: number;
  /** Step ids a token travels through, lighting each step as it arrives. */
  path?: string[];
  /** Frame the token sets off. Default: just after the diagram has built. */
  tokenAt?: number;
  /** Frames the token takes per hop (fixed; a short pause follows each). */
  tokenTravel?: number;
  /** Frames between one step appearing and the next. */
  stagger?: number;
}

const c = theme.colors;
const LINK_DRAW = 9;

export const Swimlane: React.FC<SwimlaneProps> = ({ lanes, steps, links, width, height, path, tokenAt, tokenTravel = 18, stagger = 12, ...rest }) => {
  const { frame, fps, exit, act: propAct, start } = useDiagram(rest);
  if (lanes.length === 0 || steps.length === 0) return null;
  const TOKEN_TRAVEL = tokenTravel;
  const TOKEN_PAUSE = Math.round(tokenTravel * 0.45);

  const laneLabelW = Math.min(theme.space(26), width * 0.16);
  const laneH = height / lanes.length;
  const colOf = (s: SwimlaneStep, i: number): number => s.col ?? i;
  const cols = Math.max(...steps.map(colOf)) + 1;
  const flowX = laneLabelW + theme.space(1);
  const cellW = (width - flowX) / cols;
  const cardW = Math.min(cellW * 0.8, theme.space(30));
  const cardH = Math.min(laneH * 0.58, theme.space(11));
  const byId = new Map(steps.map((s, i) => [s.id, i]));
  const center = (i: number): Pt => [flowX + (colOf(steps[i], i) + 0.5) * cellW, (steps[i].lane + 0.5) * laneH];

  const allLinks: SwimlaneLink[] = links ?? steps.slice(1).map((s, i) => ({ from: steps[i].id, to: s.id }));
  const route = (l: SwimlaneLink): Pt[] | undefined => {
    const a = byId.get(l.from);
    const b = byId.get(l.to);
    if (a === undefined || b === undefined) return undefined;
    const [ax, ay] = center(a);
    const [bx, by] = center(b);
    const sx = Math.sign(bx - ax) || 1;
    const sy = Math.sign(by - ay) || 1;
    if (steps[a].lane === steps[b].lane) return [[ax + (sx * cardW) / 2, ay], [bx - (sx * cardW) / 2, by]];
    if (Math.abs(bx - ax) < 1) return [[ax, ay + (sy * cardH) / 2], [bx, by - (sy * cardH) / 2]];
    // Leave sideways, then drop/rise into the next lane's step.
    return simplify([[ax + (sx * cardW) / 2, ay], [bx, ay], [bx, by - (sy * cardH) / 2]]);
  };
  const routes = allLinks.map(route);

  const laneAt = (k: number): number => start + k * 4;
  const stepAt = (i: number): number => start + lanes.length * 4 + 8 + i * stagger;
  const linkAt = (l: SwimlaneLink): number => {
    const a = byId.get(l.from) ?? 0;
    const b = byId.get(l.to) ?? 0;
    return b > a ? stepAt(b) - LINK_DRAW + 1 : Math.max(stepAt(a), stepAt(b)) + 4;
  };
  const buildEnd = Math.max(stepAt(steps.length - 1) + 12, ...allLinks.map((l) => linkAt(l) + LINK_DRAW));

  // Token walk.
  const walk = (path ?? []).map((id) => byId.get(id)).filter((v): v is number => v !== undefined);
  const tokenStart = tokenAt ?? buildEnd + 10;
  const hop = TOKEN_TRAVEL + TOKEN_PAUSE;
  const departAt = (k: number): number => tokenStart + TOKEN_PAUSE + k * hop;
  const act =
    walk.length > 0
      ? activeState(frame, { activeAt: walk.map((idx, k) => ({ index: idx, at: k === 0 ? tokenStart : departAt(k - 1) + TOKEN_TRAVEL - 3 })) })
      : propAct;
  let token: { pt: Pt; opacity: number } | undefined;
  if (walk.length > 1 && frame >= departAt(0)) {
    const k = Math.min(walk.length - 2, Math.floor((frame - departAt(0)) / hop));
    const local = frame - departAt(k);
    if (local >= 0 && local <= TOKEN_TRAVEL) {
      const li = allLinks.findIndex((l) => l.from === steps[walk[k]].id && l.to === steps[walk[k + 1]].id);
      const pts = (li >= 0 ? routes[li] : undefined) ?? [center(walk[k]), center(walk[k + 1])];
      token = { pt: pointAlong(pts, easeAt(frame, departAt(k), TOKEN_TRAVEL)), opacity: Math.min(1, local / 3, (TOKEN_TRAVEL - local) / 3 + 0.2) };
    }
  }

  const headLen = theme.strokeWidth * 4;
  const small = cardW < theme.space(22);
  const fontSize = small ? theme.fontSizes.caption : theme.fontSizes.label;

  return (
    <DiagramBox width={width} height={height} exit={exit}>
      <svg width={width} height={height} style={svgFill}>
        {lanes.map((_l, k) => {
          const r = riseAt(frame, fps, laneAt(k));
          const color = colorOf(undefined, k);
          return (
            <g key={k} opacity={r.opacity} transform={`translate(${-r.shift * 60} 0)`}>
              <rect x={0} y={k * laneH + hairline()} width={width} height={laneH - hairline() * 2} rx={theme.radius} fill={k % 2 === 0 ? c.surface : withAlpha(c.surface, 0.55)} />
              <rect x={0} y={k * laneH + hairline()} width={laneLabelW} height={laneH - hairline() * 2} rx={theme.radius} fill={mix(c.surface, color, 0.16)} />
              <rect x={0} y={k * laneH + hairline()} width={theme.space(0.75)} height={laneH - hairline() * 2} rx={theme.space(0.375)} fill={color} />
            </g>
          );
        })}
        {allLinks.map((l, i) => {
          const pts = routes[i];
          if (!pts) return null;
          const t0 = linkAt(l);
          const p = linearAt(frame, t0, LINK_DRAW);
          const ang = endAngle(pts);
          const last = pts[pts.length - 1];
          const tip: Pt = [last[0] - Math.cos(ang) * theme.strokeWidth, last[1] - Math.sin(ang) * theme.strokeWidth];
          const w = Math.min(1, act.weight(byId.get(l.from) ?? -1) + act.weight(byId.get(l.to) ?? -1));
          const color = mix(c.muted, c.primary, w * 0.7);
          return (
            <g key={i} opacity={0.55 + 0.45 * (1 - act.any * (1 - w))}>
              <path d={roundedPath(pts, headLen * 0.7 + theme.strokeWidth)} fill="none" stroke={color} strokeWidth={theme.strokeWidth} strokeLinecap={theme.lineCap} {...draw(p)} />
              <polygon points={arrowHead(tip[0], tip[1], ang, headLen)} fill={color} opacity={linearAt(frame, t0 + LINK_DRAW - 3, 3)} />
            </g>
          );
        })}
      </svg>

      {lanes.map((l, k) => {
        const r = riseAt(frame, fps, laneAt(k));
        return (
          <div
            key={k}
            style={{
              ...titleText,
              position: 'absolute',
              left: theme.space(2),
              top: k * laneH,
              width: laneLabelW - theme.space(3),
              height: laneH,
              display: 'flex',
              alignItems: 'center',
              gap: theme.space(1.25),
              opacity: r.opacity,
              transform: `translateX(${-r.shift * 60}px)`,
            }}
          >
            {l.icon && <Icon name={l.icon} size={theme.fontSizes.h3 * 0.8} color={colorOf(undefined, k)} style={{ flexShrink: 0 }} />}
            <span>{l.label}</span>
          </div>
        );
      })}

      {steps.map((s, i) => {
        const pop = popAt(frame, fps, stepAt(i));
        const w = act.weight(i);
        const [x, y] = center(i);
        const laneColor = colorOf(undefined, s.lane);
        return (
          <div
            key={s.id}
            style={{
              position: 'absolute',
              left: x - cardW / 2,
              top: y - cardH / 2,
              width: cardW,
              height: cardH,
              boxSizing: 'border-box',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: theme.space(1),
              padding: `0 ${theme.space(1.5)}px`,
              backgroundColor: mix(c.surfaceRaised, c.primary, w),
              border: `${hairline()}px solid ${mix(laneColor, c.onAccent, w * 0.5)}`,
              borderRadius: theme.radius,
              boxShadow: `${theme.shadows.card}, 0 0 0 ${theme.space(0.75) * w}px ${withAlpha(c.primary, 0.3)}`,
              textAlign: 'center',
              opacity: pop.opacity * act.dim(i),
              transform: `scale(${pop.scale * (1 + 0.05 * w)})`,
            }}
          >
            {s.icon && <Icon name={s.icon} size={fontSize * 1.25} color={mix(laneColor, c.onAccent, w)} style={{ flexShrink: 0 }} />}
            <span style={{ ...titleText, fontSize, lineHeight: theme.lineHeights.tight, color: mix(c.text, c.onAccent, w) }}>{s.label}</span>
          </div>
        );
      })}

      {allLinks.map((l, i) => {
        const pts = routes[i];
        if (!pts || !l.label) return null;
        const [lx, ly] = [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2];
        const pop = popAt(frame, fps, linkAt(l) + 3);
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: lx,
              top: ly - theme.space(1),
              padding: `0 ${theme.space(1)}px`,
              color: c.textMuted,
              fontSize: theme.fontSizes.caption,
              fontWeight: theme.fontWeights.semibold,
              whiteSpace: 'nowrap',
              opacity: pop.opacity,
              transform: `translate(-50%, -100%) scale(${pop.scale})`,
            }}
          >
            {l.label}
          </div>
        );
      })}

      {token && (
        <svg width={width} height={height} style={svgFill}>
          <Token x={token.pt[0]} y={token.pt[1]} opacity={token.opacity} />
        </svg>
      )}
    </DiagramBox>
  );
};

export default Swimlane;
