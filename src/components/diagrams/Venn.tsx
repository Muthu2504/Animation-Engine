import React from 'react';
import { theme } from '../../theme/theme';
import { easeAt, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { colorOf, detailText, DiagramBox, mix, popAt, svgFill, titleText, useDiagram, withAlpha, type ActiveProps, type DiagramColor } from './shared';

export const manifest: ComponentManifest = {
  name: 'venn',
  group: 'diagram',
  oneLine: 'Two or three circles slide together and their overlap lights up',
  useWhen: 'showing what two or three ideas share (the sweet spot, the common ground)',
  notIf: 'comparing two things on separate points → comparison-table; more than 3 sets → hub-spoke',
  slots: ['sets[{label, detail?, color?}] (2 or 3)', 'intersection?', 'active? (set index; sets.length = the overlap)', 'activeAt?[{index, at}]'],
  stagings: ['build-up', 'focus-and-fade'],
  cost: 3,
  recall: true,
};

export interface VennSet {
  label: string;
  detail?: string;
  color?: DiagramColor;
}

export interface VennProps extends LifecycleProps, ActiveProps {
  /** Two or three sets. */
  sets: VennSet[];
  /** Label for the region all sets share. */
  intersection?: string;
  width: number;
  height: number;
}

const c = theme.colors;

export const Venn: React.FC<VennProps> = ({ sets: allSets, intersection, width, height, ...rest }) => {
  const { frame, fps, enter, exit, act, start } = useDiagram(rest);
  const rawId = React.useId();
  const id = `venn-${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;
  const sets = allSets.slice(0, 3);
  const n = sets.length;
  if (n < 2) return null;

  const three = n === 3;
  const overlap = three ? 1.05 : 1.15; // center distance, in radii
  const R = three ? Math.min(height / (2 + overlap * 0.866), width / (2 + overlap)) : Math.min(height / 2, width / (2 + overlap));
  const d = R * overlap;
  const cx = width / 2;
  const blockH = three ? 2 * R + d * 0.866 : 2 * R;
  const topY = (height - blockH) / 2 + R;
  const centers: [number, number][] = three
    ? [
        [cx - d / 2, topY],
        [cx + d / 2, topY],
        [cx, topY + d * 0.866],
      ]
    : [
        [cx - d / 2, topY],
        [cx + d / 2, topY],
      ];
  const mid: [number, number] = [cx, three ? topY + d * 0.2887 : topY];

  // Circles start apart, then slide together.
  const slide = progressAt(frame, fps, start + 12, 'smooth');
  const lit = easeAt(frame, start + 38, 12);
  const apart = (1 - slide) * R * 0.6;
  const dirs = centers.map(([x, y]): [number, number] => {
    const len = Math.hypot(x - mid[0], y - mid[1]) || 1;
    return [(x - mid[0]) / len, (y - mid[1]) / len];
  });
  const live = centers.map(([x, y], i): [number, number] => [x + dirs[i][0] * apart, y + dirs[i][1] * apart]);

  const wInter = act.weight(n);
  const interDim = act.dim(n);
  const labelSize = R >= theme.space(30) ? theme.fontSizes.body : theme.fontSizes.label;
  const labelW = R * 0.82;
  const interPop = popAt(frame, fps, start + 42);
  const lensFill = withAlpha(c.text, (0.78 + 0.18 * wInter) * lit * interDim);

  return (
    <DiagramBox width={width} height={height} exit={exit}>
      <svg width={width} height={height} style={svgFill}>
        <defs>
          {live.map(([x, y], i) => (
            <clipPath key={i} id={`${id}-${i}`}>
              <circle cx={x} cy={y} r={R} />
            </clipPath>
          ))}
        </defs>
        {sets.map((s, i) => {
          const color = colorOf(s.color, i);
          const w = act.weight(i);
          return (
            <circle
              key={i}
              cx={live[i][0]}
              cy={live[i][1]}
              r={R - theme.strokeWidth / 2}
              fill={withAlpha(color, 0.2 + 0.25 * w)}
              stroke={color}
              strokeWidth={theme.strokeWidth}
              opacity={enter * act.dim(i)}
            />
          );
        })}
        {/* The shared region: circle 0 clipped by the others. */}
        <g clipPath={`url(#${id}-1)`}>
          <g clipPath={three ? `url(#${id}-2)` : undefined}>
            <circle cx={live[0][0]} cy={live[0][1]} r={R} fill={lensFill} />
          </g>
        </g>
      </svg>

      {sets.map((s, i) => {
        const color = colorOf(s.color, i);
        const w = act.weight(i);
        const off = three ? 0.42 : 0.46;
        const lx = live[i][0] + dirs[i][0] * R * off;
        const ly = live[i][1] + dirs[i][1] * R * off;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: lx - labelW / 2,
              top: ly,
              width: labelW,
              textAlign: 'center',
              opacity: enter * act.dim(i),
              transform: 'translateY(-50%)',
            }}
          >
            <div style={{ ...titleText, fontSize: labelSize, color: mix(c.text, mix(color, c.text, 0.5), w) }}>{s.label}</div>
            {s.detail && <div style={{ ...detailText, color: c.text, opacity: 0.8, marginTop: theme.space(0.5) }}>{s.detail}</div>}
          </div>
        );
      })}

      {intersection && (
        <div
          style={{
            ...titleText,
            position: 'absolute',
            left: mid[0] - (three ? R * 0.34 : (2 * R - d) / 2 - theme.space(2)),
            top: mid[1],
            width: three ? R * 0.68 : 2 * R - d - theme.space(4),
            textAlign: 'center',
            color: c.background,
            fontWeight: theme.fontWeights.bold,
            fontSize: three ? theme.fontSizes.label : labelSize,
            lineHeight: theme.lineHeights.tight,
            opacity: interPop.opacity * interDim,
            transform: `translateY(-50%) scale(${interPop.scale})`,
          }}
        >
          {intersection}
        </div>
      )}
    </DiagramBox>
  );
};

export default Venn;
