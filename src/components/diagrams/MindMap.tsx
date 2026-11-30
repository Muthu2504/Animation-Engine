import React from 'react';
import { theme } from '../../theme/theme';
import { linearAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon, type IconName } from '../shared/Icon';
import { clamp, colorOf, DiagramBox, draw, mix, popAt, svgFill, titleText, useDiagram, type ActiveProps, type DiagramColor } from './shared';

export const manifest: ComponentManifest = {
  name: 'mind-map',
  group: 'diagram',
  oneLine: 'A central topic with colored curved branches and sub-branches growing outward',
  useWhen: 'mapping out the parts of a topic and their sub-points; an overview or recap of a subject',
  notIf: 'strict levels of rank → tree-diagram; flat list of parts with no sub-points → hub-spoke',
  slots: ['center{label, icon?}', 'branches[{label, children?[string], color?}]', 'active? (branch index)', 'activeAt?[{index, at}]'],
  stagings: ['build-up', 'focus-and-fade'],
  cost: 5,
  recall: true,
};

export interface MindBranch {
  label: string;
  /** Sub-points (short phrases). */
  children?: string[];
  color?: DiagramColor;
}

export interface MindMapProps extends LifecycleProps, ActiveProps {
  center: { label: string; icon?: IconName };
  /** 3–8 branches; the first half grow to the right, the rest to the left. */
  branches: MindBranch[];
  width: number;
  height: number;
  stagger?: number;
}

const c = theme.colors;

export const MindMap: React.FC<MindMapProps> = ({ center, branches, width, height, stagger = 12, ...rest }) => {
  const { frame, fps, exit, act, start } = useDiagram(rest);
  const n = branches.length;
  const cx = width / 2;
  const cy = height / 2;
  // Hub grows with its label (one line where possible), within limits.
  const hubW = clamp(
    center.label.length * theme.fontSizes.body * 0.58 + (center.icon ? theme.space(7) : 0) + theme.space(6),
    theme.space(28),
    Math.min(theme.space(52), width * 0.26),
  );
  const hubH = theme.space(15);
  const reach = theme.space(9); // hub edge → branch pill
  const twig = theme.space(10); // pill → sub-point
  const pillH = theme.space(7);
  const textGap = theme.space(1.5);
  const rightCount = Math.ceil(n / 2);
  const branchGap = 0.8;

  const pillW = (label: string): number => clamp(label.length * theme.fontSizes.label * 0.6 + theme.space(5), theme.space(16), theme.space(30));

  // Vertical layout per side: each branch gets room for its sub-points.
  const sides = [branches.slice(0, rightCount).map((b, k) => ({ b, i: k })), branches.slice(rightCount).map((b, k) => ({ b, i: rightCount + k }))];
  const laid = sides.flatMap((list, s) => {
    const dir = s === 0 ? 1 : -1;
    const units = list.map(({ b }) => Math.max(1, b.children?.length ?? 0));
    const total = units.reduce((sum, u) => sum + u, 0) + Math.max(0, list.length - 1) * branchGap;
    const pitch = Math.min(theme.space(9), height / Math.max(total, 1));
    let cursor = cy - (total * pitch) / 2;
    return list.map(({ b, i }, k) => {
      const blockTop = cursor;
      cursor += (units[k] + branchGap) * pitch;
      const pw = pillW(b.label);
      const inner = cx + dir * (hubW / 2 + reach);
      const outer = inner + dir * pw;
      return {
        b,
        i,
        dir,
        pw,
        inner,
        outer,
        y: blockTop + (units[k] * pitch) / 2,
        subs: (b.children ?? []).map((label, j) => ({ label, y: blockTop + (j + 0.5) * pitch })),
      };
    });
  });

  const branchAt = (i: number): number => start + 8 + i * stagger;
  const hubPop = popAt(frame, fps, start);

  return (
    <DiagramBox width={width} height={height} exit={exit}>
      <svg width={width} height={height} style={svgFill}>
        {laid.map(({ b, i, dir, inner, outer, y, subs }) => {
          const color = colorOf(b.color, i);
          const dx = Math.abs(inner - cx);
          const at = branchAt(i);
          return (
            <g key={i} opacity={act.dim(i)}>
              <path
                d={`M ${cx} ${cy} C ${cx + dir * dx * 0.55} ${cy}, ${inner - dir * dx * 0.45} ${y}, ${inner} ${y}`}
                fill="none"
                stroke={color}
                strokeWidth={theme.strokeWidth * 2}
                strokeLinecap={theme.lineCap}
                {...draw(linearAt(frame, at, 12))}
              />
              {subs.map((s, j) => {
                const ex = outer + dir * twig;
                return (
                  <path
                    key={j}
                    d={`M ${outer} ${y} C ${outer + dir * twig * 0.5} ${y}, ${ex - dir * twig * 0.5} ${s.y}, ${ex} ${s.y}`}
                    fill="none"
                    stroke={mix(color, c.background, 0.25)}
                    strokeWidth={theme.strokeWidth}
                    strokeLinecap={theme.lineCap}
                    {...draw(linearAt(frame, at + 14 + j * 4, 8))}
                  />
                );
              })}
            </g>
          );
        })}
      </svg>

      {laid.map(({ b, i, dir, pw, inner, outer, y, subs }) => {
        const color = colorOf(b.color, i);
        const at = branchAt(i);
        const pop = popAt(frame, fps, at + 9);
        const w = act.weight(i);
        const subX = outer + dir * (twig + textGap);
        return (
          <React.Fragment key={i}>
            <div
              style={{
                ...titleText,
                position: 'absolute',
                left: Math.min(inner, outer),
                top: y - pillH / 2,
                width: pw,
                height: pillH,
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                lineHeight: theme.lineHeights.tight,
                padding: `0 ${theme.space(1.5)}px`,
                backgroundColor: mix(mix(c.background, color, 0.28), color, w),
                border: `${theme.strokeWidth / 2}px solid ${color}`,
                borderRadius: pillH / 2,
                color: mix(c.text, c.onAccent, w),
                opacity: pop.opacity * act.dim(i),
                transform: `scale(${pop.scale})`,
              }}
            >
              {b.label}
            </div>
            {subs.map((s, j) => (
              <div
                key={j}
                style={{
                  position: 'absolute',
                  ...(dir > 0 ? { left: subX } : { right: width - subX }),
                  top: s.y,
                  whiteSpace: 'nowrap',
                  color: mix(c.textMuted, c.text, 0.35 + 0.65 * w),
                  fontSize: theme.fontSizes.label,
                  fontWeight: theme.fontWeights.medium,
                  lineHeight: theme.lineHeights.tight,
                  opacity: linearAt(frame, at + 19 + j * 4, 8) * act.dim(i),
                  transform: 'translateY(-50%)',
                }}
              >
                {s.label}
              </div>
            ))}
          </React.Fragment>
        );
      })}

      <div
        style={{
          position: 'absolute',
          left: cx - hubW / 2,
          top: cy - hubH / 2,
          width: hubW,
          height: hubH,
          boxSizing: 'border-box',
          padding: `0 ${theme.space(2.5)}px`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: theme.space(1.5),
          backgroundColor: c.surfaceRaised,
          border: `${theme.strokeWidth}px solid ${c.text}`,
          borderRadius: hubH / 2,
          boxShadow: theme.shadows.raised,
          opacity: hubPop.opacity,
          transform: `scale(${hubPop.scale})`,
        }}
      >
        {center.icon && <Icon name={center.icon} size={theme.space(5.5)} color={c.text} style={{ flexShrink: 0 }} />}
        <div style={{ ...titleText, fontSize: theme.fontSizes.body, fontWeight: theme.fontWeights.bold, lineHeight: theme.lineHeights.tight, textAlign: 'center' }}>
          {center.label}
        </div>
      </div>
    </DiagramBox>
  );
};

export default MindMap;
