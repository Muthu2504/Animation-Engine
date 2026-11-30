import React from 'react';
import { theme } from '../../theme/theme';
import { linearAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon } from '../shared/Icon';
import { arrowHead, DiagramBox, mix, popAt, riseAt, svgFill, titleText, useDiagram, withAlpha, type ActiveProps } from '../diagrams/shared';
import { PathDot, pointerTag, tileBox, toneOf, withWalk } from './nodeKit';

export const manifest: ComponentManifest = {
  name: 'data-structure',
  group: 'diagram',
  oneLine: 'An array, linked list, stack or queue as lifted tiles with named pointers; the focus walks the cells',
  useWhen: 'explaining how a list, stack or queue is laid out and what head / top / front / i point at',
  notIf: 'a tree or graph → flowchart; a step-by-step run over data → algorithm-trace; a table of records → comparison-table',
  slots: ['items[] (2–10)', 'kind (array | linked-list | stack | queue)', 'pointers?[{label, index}]', 'showIndex?', 'active?', 'activeAt?[{index, at}]'],
  options: { kind: ['array', 'linked-list', 'stack', 'queue'] },
  stagings: ['build-up', 'focus-and-fade'],
  cost: '1 per cell (+1 per pointer)',
  recall: true,
};

export interface DataPointer {
  label: string;
  /** Index of the cell it points at. */
  index: number;
}

export interface DataStructureProps extends LifecycleProps, ActiveProps {
  items: (string | number)[];
  kind?: 'array' | 'linked-list' | 'stack' | 'queue';
  /** Defaults: stack → top, queue → front and back, linked-list → head. */
  pointers?: DataPointer[];
  /** Index numbers under array cells. Default true for arrays. */
  showIndex?: boolean;
  width: number;
  height: number;
  /** Frames between one cell and the next. */
  stagger?: number;
}

const c = theme.colors;

export const DataStructure: React.FC<DataStructureProps> = ({ items, kind = 'array', pointers, showIndex, width, height, stagger = 6, ...rest }) => {
  const nCells = Math.min(items.length, 10);
  const { frame, fps, exit, act, start } = useDiagram(withWalk(rest, nCells, 10 + nCells * stagger + 24, 26));
  const list = items.slice(0, 10);
  const n = list.length;
  if (n < 1) return null;
  const vertical = kind === 'stack';
  const linked = kind === 'linked-list';
  const ptrs: DataPointer[] =
    pointers ??
    (kind === 'stack'
      ? [{ label: 'top', index: n - 1 }]
      : kind === 'queue'
        ? [{ label: 'front', index: 0 }, { label: 'back', index: n - 1 }]
        : linked
          ? [{ label: 'head', index: 0 }]
          : []);
  const idx = showIndex ?? kind === 'array';
  const headLen = theme.strokeWidth * 4.5;
  const gap = theme.space(1);
  const tone = toneOf(kind === 'queue' ? 1 : kind === 'stack' ? 3 : 0);

  // geometry
  const linkRatio = 0.6;
  const nullRatio = 0.9;
  const cg = linked || vertical ? 0 : theme.space(1.75);
  const cw = vertical
    ? Math.min(theme.space(36), width * 0.4)
    : Math.min(theme.space(20), (width * 0.94 - (linked ? 0 : (n - 1) * cg)) / (linked ? n * (1 + linkRatio) + nullRatio : n));
  const ch = vertical ? Math.min(theme.space(12), (height * 0.74) / n - theme.space(1.75)) : Math.min(theme.space(16), cw * 0.85);
  const gl = linked ? cw * linkRatio : 0;
  const total = vertical ? cw : linked ? n * (cw + gl) + cw * nullRatio : n * cw + (n - 1) * cg;
  const x0 = vertical ? width * 0.58 - cw / 2 : (width - total) / 2;
  const rowY = vertical ? 0 : height * 0.55 - ch / 2;
  const cellX = (i: number): number => (vertical ? x0 : x0 + i * (cw + gl + cg));
  const vg = theme.space(1.75);
  const cellY = (i: number): number => (vertical ? height * 0.5 + (n * (ch + vg) - vg) / 2 - (i + 1) * ch - i * vg : rowY);
  const cellAt = (i: number): number => start + 2 + i * stagger;
  const ptrAt = (k: number): number => start + 6 + n * stagger + k * 8;
  const arrowLen = theme.space(7);

  const groups = new Map<number, string[]>();
  ptrs.forEach((p) => {
    const i = Math.min(Math.max(p.index, 0), n - 1);
    groups.set(i, [...(groups.get(i) ?? []), p.label]);
  });
  const groupList = [...groups.entries()];

  // links of a linked list
  const links = linked
    ? list.map((_, i) => {
        const sx = cellX(i) + cw + gap;
        const ex = (i < n - 1 ? cellX(i + 1) : cellX(i) + cw + gl + cw * 0.12) - gap;
        const y = rowY + ch / 2;
        return { sx, ex, y, d: `M ${sx} ${y} L ${ex - headLen * 0.7} ${y}`, i };
      })
    : [];

  return (
    <DiagramBox width={width} height={height} exit={exit}>
      <svg width={width} height={height} style={svgFill}>
        {vertical && (
          <rect x={x0 - theme.space(2)} y={cellY(0) + ch + theme.space(1.25)} width={cw + theme.space(4)} height={theme.space(1.5)} rx={theme.space(0.75)} fill={withAlpha(tone, 0.35)} opacity={linearAt(frame, start, 12)} />
        )}
        {links.map((l) => {
          const p = linearAt(frame, cellAt(l.i) + 4, 10);
          const w = act.weight(l.i);
          const color = mix(withAlpha(tone, 0.6), c.primary, w);
          return (
            <g key={l.i}>
              <path d={`M ${l.sx} ${l.y} L ${l.sx + (l.ex - l.sx - headLen * 0.7) * p} ${l.y}`} stroke={color} strokeWidth={theme.strokeWidth * (1 + 0.4 * w)} strokeLinecap={theme.lineCap} fill="none" />
              <polygon points={arrowHead(l.ex, l.y, 0, headLen)} fill={color} opacity={linearAt(frame, cellAt(l.i) + 12, 3)} />
            </g>
          );
        })}
        {groupList.map(([i], k) => {
          const p = linearAt(frame, ptrAt(k), 10);
          if (vertical) {
            const y = cellY(i) + ch / 2;
            const ex = cellX(i) - gap;
            const sx = ex - arrowLen;
            return (
              <g key={`p${k}`} opacity={p}>
                <path d={`M ${sx} ${y} L ${ex - headLen * 0.7} ${y}`} stroke={c.primary} strokeWidth={theme.strokeWidth} strokeLinecap={theme.lineCap} fill="none" />
                <polygon points={arrowHead(ex, y, 0, headLen)} fill={c.primary} />
              </g>
            );
          }
          const x = cellX(i) + cw / 2;
          const ey = rowY - gap;
          const sy = ey - arrowLen;
          return (
            <g key={`p${k}`} opacity={p}>
              <path d={`M ${x} ${sy} L ${x} ${ey - headLen * 0.7}`} stroke={c.primary} strokeWidth={theme.strokeWidth} strokeLinecap={theme.lineCap} fill="none" />
              <polygon points={arrowHead(x, ey, Math.PI / 2, headLen)} fill={c.primary} />
            </g>
          );
        })}
      </svg>

      {links.map((l) => {
        const run = frame - (cellAt(l.i) + 16);
        if (run <= 0) return null;
        const w = act.weight(l.i);
        const t = (((run / (w > 0.5 ? 30 : 60)) % 1) + 1) % 1;
        return <PathDot key={`dot${l.i}`} d={l.d} t={t} tone={w > 0.5 ? c.primary : tone} size={theme.space(1.25)} opacity={Math.min(1, t * 8, (1 - t) * 8)} />;
      })}

      {list.map((v, i) => {
        const pop = popAt(frame, fps, cellAt(i));
        const w = act.weight(i);
        const tileTone = vertical ? toneOf(3) : linked ? toneOf(0) : tone;
        return (
          <React.Fragment key={i}>
            <div
              style={{
                ...titleText,
                ...tileBox(w, { tone: tileTone }),
                position: 'absolute',
                left: cellX(i),
                top: cellY(i),
                width: cw,
                height: ch,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: theme.fontSizes.h3,
                fontWeight: theme.fontWeights.bold,
                opacity: pop.opacity * act.dim(i),
                transform: `${tileBox(w).transform} scale(${pop.scale})`,
              }}
            >
              {v}
              {linked && (
                <div style={{ position: 'absolute', right: theme.space(1.5), top: '50%', width: theme.space(1.5), height: theme.space(1.5), marginTop: -theme.space(0.75), borderRadius: '50%', backgroundColor: mix(tileTone, c.surface, w * 0.9) }} />
              )}
            </div>
            {idx && !vertical && (
              <div
                style={{
                  position: 'absolute',
                  left: cellX(i) + cw / 2 - theme.space(1.75),
                  top: rowY + ch + theme.space(2),
                  width: theme.space(3.5),
                  height: theme.space(3.5),
                  borderRadius: '50%',
                  boxSizing: 'border-box',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: mix(c.surfaceRaised, c.primary, w),
                  border: `${theme.strokeWidth / 2}px solid ${mix(c.border, c.primary, w)}`,
                  color: mix(c.textMuted, theme.onFill(c.primary), w),
                  fontFamily: theme.fonts.heading,
                  fontSize: theme.fontSizes.caption,
                  fontWeight: theme.fontWeights.semibold,
                  opacity: pop.opacity,
                }}
              >
                {i}
              </div>
            )}
          </React.Fragment>
        );
      })}

      {linked && (
        <div
          style={{
            ...titleText,
            position: 'absolute',
            left: cellX(n - 1) + cw + gl + cw * 0.12,
            top: rowY + ch * 0.2,
            height: ch * 0.6,
            display: 'flex',
            alignItems: 'center',
            padding: `0 ${theme.space(2)}px`,
            borderRadius: theme.radius,
            border: `${theme.strokeWidth / 2}px dashed ${c.muted}`,
            color: c.textMuted,
            fontSize: theme.fontSizes.label,
            fontWeight: theme.fontWeights.medium,
            opacity: linearAt(frame, cellAt(n - 1) + 8, 8),
          }}
        >
          null
        </div>
      )}

      {groupList.map(([i, labels], k) => {
        const r = riseAt(frame, fps, ptrAt(k) + 3);
        return (
          <div
            key={`l${k}`}
            style={{
              ...pointerTag,
              position: 'absolute',
              display: 'flex',
              alignItems: 'center',
              gap: theme.space(0.75),
              ...(vertical
                ? { left: cellX(i) - gap - arrowLen - theme.space(1.5), top: cellY(i) + ch / 2, transform: `translate(-100%, -50%) translateY(${r.shift * 10}px)` }
                : { left: cellX(i) + cw / 2, top: rowY - gap - arrowLen - theme.space(1), transform: `translate(-50%, -100%) translateY(${r.shift * 10}px)` }),
              fontSize: theme.fontSizes.label,
              padding: `${theme.space(0.75)}px ${theme.space(2)}px`,
              opacity: r.opacity,
            }}
          >
            <Icon name="map-pin" size={theme.fontSizes.caption} color="currentColor" />
            {labels.join(', ')}
          </div>
        );
      })}
    </DiagramBox>
  );
};

export default DataStructure;
