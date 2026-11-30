import React from 'react';
import { theme } from '../../theme/theme';
import { easeAt, linearAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon, type IconName } from '../shared/Icon';
import { arrowHead, diagramColors, DiagramBox, draw, hairline, mix, popAt, svgFill, titleText, useDiagram, withAlpha, type ActiveProps } from './shared';
import { endAngle, inkOn, pointAlong, roundedPath, simplify, Token, type Pt } from './paths';

export const manifest: ComponentManifest = {
  name: 'decision-tree',
  group: 'diagram',
  oneLine: 'A yes/no question tree that grows level by level; a token walks one answer path to its outcome',
  useWhen: 'choosing by answering questions in turn: "should I…?", diagnosis, troubleshooting, eligibility rules',
  notIf: 'loops or free-form arrows → flowchart; hierarchy without questions → tree-diagram; one actor doing steps → process-steps',
  slots: [
    'root{label, answer?, tone?, icon?, children?[…]} (nodes with children are questions, leaves are outcomes)',
    'path?[answers or child indexes from the root]',
    'active? (node index, level by level)',
    'activeAt?[{index, at}]',
  ],
  options: { tone: ['positive', 'negative', 'neutral'] },
  stagings: ['build-up', 'focus-and-fade'],
  cost: 6,
  recall: true,
};

export interface DecisionNode {
  /** Question (if it has children) or outcome (leaf). */
  label: string;
  /** Label on the edge from the parent, e.g. "Yes" / "No". */
  answer?: string;
  /** Leaf color: positive (green), negative (red) or neutral (blue). */
  tone?: 'positive' | 'negative' | 'neutral';
  icon?: IconName;
  children?: DecisionNode[];
}

export interface DecisionTreeProps extends LifecycleProps, ActiveProps {
  root: DecisionNode;
  width: number;
  height: number;
  /** Route the token takes: each step is a child's answer ("Yes") or index. */
  path?: (string | number)[];
  /** Frame the token sets off. Default: just after the tree has built. */
  tokenAt?: number;
  /** Frames between one level appearing and the next. */
  levelStagger?: number;
}

interface Placed {
  node: DecisionNode;
  depth: number;
  pos: number;
  parent?: Placed;
}

const c = theme.colors;
const TRAVEL = 20;
const PAUSE = 10;

const place = (root: DecisionNode): { nodes: Placed[]; leaves: number; levels: number } => {
  const nodes: Placed[] = [];
  let leaf = 0;
  let levels = 0;
  const walk = (node: DecisionNode, depth: number, parent?: Placed): Placed => {
    const placed: Placed = { node, depth, pos: 0, parent };
    nodes.push(placed);
    levels = Math.max(levels, depth + 1);
    const kids = (node.children ?? []).map((k) => walk(k, depth + 1, placed));
    placed.pos = kids.length === 0 ? leaf++ : (kids[0].pos + kids[kids.length - 1].pos) / 2;
    return placed;
  };
  walk(root, 0);
  nodes.sort((a, b) => a.depth - b.depth || a.pos - b.pos);
  return { nodes, leaves: Math.max(1, leaf), levels };
};

const answerColor = (answer: string | undefined): string => {
  const a = (answer ?? '').trim().toLowerCase();
  if (/^(yes|y|true)\b/.test(a)) return c.positive;
  if (/^(no|n|false)\b/.test(a)) return c.negative;
  return c.textMuted;
};

const toneColor = (tone: DecisionNode['tone']): string => (tone === 'positive' ? c.positive : tone === 'negative' ? c.negative : c.primary);

export const DecisionTree: React.FC<DecisionTreeProps> = ({ root, width, height, path, tokenAt, levelStagger = 18, ...rest }) => {
  const { frame, fps, exit, act, start } = useDiagram(rest);
  const { nodes, leaves, levels } = place(root);
  const slot = width / leaves;
  const nodeW = Math.min(theme.space(36), slot - theme.space(3));
  const nodeH = Math.min(theme.space(12), (height / levels) * 0.42);
  const small = nodeW < theme.space(26) || nodeH < theme.space(8);
  const fontSize = small ? theme.fontSizes.caption : theme.fontSizes.label;
  const center = (p: Placed): Pt => [(p.pos + 0.5) * slot, levels === 1 ? height / 2 : nodeH / 2 + (p.depth * (height - nodeH)) / (levels - 1)];
  const index = new Map(nodes.map((p, i) => [p, i]));
  const isLeaf = (p: Placed): boolean => (p.node.children ?? []).length === 0;

  const nodeAt = (p: Placed, i: number): number => start + 2 + p.depth * levelStagger + (i % 4) * 2;
  const linkAt = (p: Placed): number => start + 2 + (p.depth - 1) * levelStagger + 6;
  const buildEnd = start + 2 + (levels - 1) * levelStagger + 14;

  const edgePts = (p: Placed): Pt[] => {
    const [x, y] = center(p);
    const [px, py] = center(p.parent as Placed);
    // Elbow sits nearer the parent so the answer pill fits on the longer lower leg, clear of the arrowhead.
    const midY = py + nodeH / 2 + (y - py - nodeH) * 0.32;
    return simplify([[px, py + nodeH / 2], [px, midY], [x, midY], [x, y - nodeH / 2]]);
  };

  // Resolve the token's path.
  const walk: Placed[] = [nodes.find((p) => p.depth === 0) as Placed];
  (path ?? []).forEach((step) => {
    const cur = walk[walk.length - 1];
    const kids = nodes.filter((p) => p.parent === cur).sort((a, b) => a.pos - b.pos);
    const next =
      typeof step === 'number' ? kids[step] : kids.find((k) => (k.node.answer ?? '').trim().toLowerCase() === step.trim().toLowerCase());
    if (next) walk.push(next);
  });
  const walking = (path ?? []).length > 0;
  const tokenStart = tokenAt ?? buildEnd + 8;
  const departAt = (k: number): number => tokenStart + PAUSE + k * (TRAVEL + PAUSE);
  const arriveAt = (k: number): number => (k === 0 ? tokenStart : departAt(k - 1) + TRAVEL - 2);
  const onPath = new Map(walk.map((p, k) => [p, k]));

  /** Highlight: with a path, visited nodes stay lit; otherwise the active prop. */
  const weight = (p: Placed): number => {
    if (walking) {
      const k = onPath.get(p);
      return k === undefined ? 0 : easeAt(frame, arriveAt(k), 10);
    }
    return act.weight(index.get(p) ?? -1);
  };
  const any = walking ? easeAt(frame, tokenStart, 10) : act.any;
  const dim = (p: Placed): number => 1 - 0.5 * any * (1 - weight(p));

  let token: Pt | undefined;
  let tokenOpacity = 0;
  if (walking && walk.length > 1 && frame >= departAt(0)) {
    const k = Math.min(walk.length - 2, Math.floor((frame - departAt(0)) / (TRAVEL + PAUSE)));
    const local = frame - departAt(k);
    if (local >= 0 && local <= TRAVEL) {
      token = pointAlong(edgePts(walk[k + 1]), easeAt(frame, departAt(k), TRAVEL));
      tokenOpacity = Math.min(1, local / 3, (TRAVEL - local) / 3 + 0.2);
    }
  }

  const headLen = theme.strokeWidth * 3.5;

  return (
    <DiagramBox width={width} height={height} exit={exit}>
      <svg width={width} height={height} style={svgFill}>
        {nodes.map((p, i) => {
          if (!p.parent) return null;
          const pts = edgePts(p);
          const w = weight(p);
          const color = mix(c.muted, c.primary, w);
          const ang = endAngle(pts);
          const last = pts[pts.length - 1];
          const tip: Pt = [last[0] - Math.cos(ang) * theme.strokeWidth / 2, last[1] - Math.sin(ang) * theme.strokeWidth / 2];
          return (
            <g key={i} opacity={0.45 + 0.55 * dim(p)}>
              <path d={roundedPath(pts, headLen * 0.7)} fill="none" stroke={color} strokeWidth={theme.strokeWidth} strokeLinecap={theme.lineCap} {...draw(linearAt(frame, linkAt(p), levelStagger - 6))} />
              <polygon points={arrowHead(tip[0], tip[1], ang, headLen)} fill={color} opacity={linearAt(frame, linkAt(p) + levelStagger - 8, 3)} />
            </g>
          );
        })}
      </svg>

      {nodes.map((p, i) => {
        if (!p.parent || !p.node.answer) return null;
        const pts = edgePts(p);
        const last = pts[pts.length - 1];
        const prev = pts[pts.length - 2];
        const pop = popAt(frame, fps, linkAt(p) + 4);
        const color = answerColor(p.node.answer);
        const w = weight(p);
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: last[0],
              top: prev[1] + (last[1] - prev[1]) * 0.42,
              padding: `${theme.space(0.25)}px ${theme.space(1.25)}px`,
              borderRadius: theme.radius,
              backgroundColor: mix(c.background, color, 0.18 + 0.4 * w),
              border: `${hairline()}px solid ${color}`,
              color: mix(color, c.onAccent, w * 0.6),
              fontSize: theme.fontSizes.caption,
              fontWeight: theme.fontWeights.bold,
              lineHeight: theme.lineHeights.snug,
              whiteSpace: 'nowrap',
              opacity: pop.opacity * (0.45 + 0.55 * dim(p)),
              transform: `translate(-50%, -50%) scale(${pop.scale})`,
            }}
          >
            {p.node.answer}
          </div>
        );
      })}

      {nodes.map((p, i) => {
        const [x, y] = center(p);
        const pop = popAt(frame, fps, nodeAt(p, i));
        const w = weight(p);
        const leaf = isLeaf(p);
        const tone = toneColor(p.node.tone);
        const fillBase = leaf ? mix(c.surface, tone, 0.2) : c.surfaceRaised;
        const fillHot = leaf ? tone : c.primary;
        const fill = mix(fillBase, fillHot, w);
        const ink = w > 0.5 ? inkOn(fillHot) : c.text;
        const border = leaf ? tone : mix(diagramColors.violet, c.primary, w);
        const isGoal = walking && leaf && onPath.has(p);
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x - nodeW / 2,
              top: y - nodeH / 2,
              width: nodeW,
              height: nodeH,
              boxSizing: 'border-box',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: theme.space(1),
              padding: `0 ${theme.space(1.5)}px`,
              backgroundColor: fill,
              border: `${hairline()}px solid ${border}`,
              borderRadius: leaf ? nodeH / 2 : theme.radius,
              boxShadow: `${theme.shadows.card}, 0 0 0 ${theme.space(isGoal ? 1.25 : 0.75) * w}px ${withAlpha(leaf ? tone : c.primary, 0.3)}`,
              textAlign: 'center',
              opacity: pop.opacity * dim(p),
              transform: `scale(${pop.scale * (1 + (isGoal ? 0.08 : 0.03) * w)})`,
            }}
          >
            {p.node.icon && <Icon name={p.node.icon} size={fontSize * 1.3} color={w > 0.5 ? ink : leaf ? tone : c.textMuted} style={{ flexShrink: 0 }} />}
            <span style={{ ...titleText, fontSize, lineHeight: theme.lineHeights.tight, color: ink }}>{p.node.label}</span>
          </div>
        );
      })}

      {token && (
        <svg width={width} height={height} style={svgFill}>
          <Token x={token[0]} y={token[1]} opacity={tokenOpacity} />
        </svg>
      )}
    </DiagramBox>
  );
};

export default DecisionTree;
