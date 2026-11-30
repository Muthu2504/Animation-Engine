import React from 'react';
import { theme } from '../../theme/theme';
import { linearAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon, type IconName } from '../shared/Icon';
import { DiagramBox, draw, hairline, mix, popAt, svgFill, titleText, useDiagram, withAlpha, type ActiveProps } from './shared';

export const manifest: ComponentManifest = {
  name: 'tree-diagram',
  group: 'diagram',
  oneLine: 'A hierarchy that grows level by level from one root',
  useWhen: 'parent/child structure: org chart, classification, family tree, breakdown into parts',
  notIf: 'one center with a flat ring of parts → hub-spoke; loose associations → mind-map; yes/no logic → flowchart',
  slots: ['root{label, icon?, children?[…]}', 'active? (index, counted level by level)', 'activeAt?[{index, at}]'],
  options: { direction: ['top-down', 'left-right'] },
  stagings: ['build-up', 'focus-and-fade'],
  cost: 5,
  recall: true,
};

export interface TreeNode {
  label: string;
  icon?: IconName;
  children?: TreeNode[];
}

export interface TreeDiagramProps extends LifecycleProps, ActiveProps {
  root: TreeNode;
  width: number;
  height: number;
  direction?: 'top-down' | 'left-right';
  /** Frames between one level appearing and the next. */
  levelStagger?: number;
}

interface Placed {
  node: TreeNode;
  depth: number;
  /** Position across the breadth axis, in leaf slots. */
  pos: number;
  parent?: Placed;
}

const c = theme.colors;

/** Tidy layout: leaves take consecutive slots, parents sit over the middle of their children. */
const place = (root: TreeNode): { nodes: Placed[]; leaves: number; levels: number } => {
  const nodes: Placed[] = [];
  let leaf = 0;
  let levels = 0;
  const walk = (node: TreeNode, depth: number, parent?: Placed): Placed => {
    const placed: Placed = { node, depth, pos: 0, parent };
    nodes.push(placed);
    levels = Math.max(levels, depth + 1);
    const kids = (node.children ?? []).map((k) => walk(k, depth + 1, placed));
    placed.pos = kids.length === 0 ? leaf++ : (kids[0].pos + kids[kids.length - 1].pos) / 2;
    return placed;
  };
  walk(root, 0);
  // Level-by-level order (this is the order `active` indexes into).
  nodes.sort((a, b) => a.depth - b.depth || a.pos - b.pos);
  return { nodes, leaves: Math.max(1, leaf), levels };
};

export const TreeDiagram: React.FC<TreeDiagramProps> = ({ root, width, height, direction = 'top-down', levelStagger = 16, ...rest }) => {
  const { frame, fps, exit, act, start } = useDiagram(rest);
  const { nodes, leaves, levels } = place(root);
  const topDown = direction === 'top-down';
  const breadth = topDown ? width : height;
  const depthLen = topDown ? height : width;
  const slot = breadth / leaves;

  const nodeW = topDown ? Math.min(theme.space(34), slot - theme.space(2.5)) : Math.min(theme.space(38), (width / levels) * 0.66);
  const nodeH = topDown ? Math.min(theme.space(11), (height / levels) * 0.5) : Math.min(theme.space(9), slot - theme.space(1.5));
  const along = topDown ? nodeH : nodeW;
  const small = nodeW < theme.space(24) || nodeH < theme.space(7);
  const fontSize = small ? theme.fontSizes.caption : theme.fontSizes.label;

  const center = (p: Placed): [number, number] => {
    const b = (p.pos + 0.5) * slot;
    const d = levels === 1 ? depthLen / 2 : along / 2 + (p.depth * (depthLen - along)) / (levels - 1);
    return topDown ? [b, d] : [d, b];
  };
  const index = new Map(nodes.map((p, i) => [p, i]));
  const nodeAt = (p: Placed, i: number): number => start + 2 + p.depth * levelStagger + (i % 6);
  const linkAt = (p: Placed): number => start + 2 + (p.depth - 1) * levelStagger + 5;

  return (
    <DiagramBox width={width} height={height} exit={exit}>
      <svg width={width} height={height} style={svgFill}>
        {nodes.map((p, i) => {
          if (!p.parent) return null;
          const [x, y] = center(p);
          const [px, py] = center(p.parent);
          const w = act.weight(i);
          const d = topDown
            ? `M ${px} ${py + nodeH / 2} C ${px} ${(py + y) / 2}, ${x} ${(py + y) / 2}, ${x} ${y - nodeH / 2}`
            : `M ${px + nodeW / 2} ${py} C ${(px + x) / 2} ${py}, ${(px + x) / 2} ${y}, ${x - nodeW / 2} ${y}`;
          return (
            <g key={i} opacity={0.5 + 0.5 * Math.max(act.dim(i), act.weight(index.get(p.parent) ?? -1))}>
              <path d={d} fill="none" stroke={mix(c.muted, c.primary, w)} strokeWidth={theme.strokeWidth} strokeLinecap={theme.lineCap} {...draw(linearAt(frame, linkAt(p), levelStagger - 6))} />
            </g>
          );
        })}
      </svg>
      {nodes.map((p, i) => {
        const [x, y] = center(p);
        const pop = popAt(frame, fps, nodeAt(p, i));
        const w = act.weight(i);
        const isRoot = p.depth === 0;
        const base = isRoot ? mix(c.surface, c.primary, 0.22) : c.surface;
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
              padding: `0 ${theme.space(1)}px`,
              backgroundColor: mix(base, c.primary, w),
              border: `${hairline()}px solid ${isRoot ? c.primary : mix(c.border, c.primary, w)}`,
              borderRadius: theme.radius,
              boxShadow: `0 0 0 ${theme.space(0.75) * w}px ${withAlpha(c.primary, 0.25)}`,
              textAlign: 'center',
              opacity: pop.opacity * act.dim(i),
              transform: `scale(${pop.scale})`,
            }}
          >
            {p.node.icon && <Icon name={p.node.icon} size={fontSize * 1.2} color={mix(isRoot ? c.text : c.textMuted, c.onAccent, w)} style={{ flexShrink: 0 }} />}
            <span style={{ ...titleText, fontSize, lineHeight: theme.lineHeights.tight, color: mix(c.text, c.onAccent, w) }}>{p.node.label}</span>
          </div>
        );
      })}
    </DiagramBox>
  );
};

export default TreeDiagram;
