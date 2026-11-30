import React from 'react';
import { theme } from '../../theme/theme';
import { linearAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon } from '../shared/Icon';
import { arrowHead, DiagramBox, detailText, mix, popAt, svgFill, titleText, useDiagram, withAlpha, type ActiveProps } from '../diagrams/shared';
import { nodeBox, pointerTag, tileBox, toneOf } from './nodeKit';

export const manifest: ComponentManifest = {
  name: 'algorithm-trace',
  group: 'diagram',
  oneLine: 'A row of value tiles stepped through: lifted highlights, gliding pointers, a step card with a counter, and a live variables card',
  useWhen: 'walking through a search, a sort or a loop one step at a time: what is compared, where i and j are, what the variables hold',
  notIf: 'just the layout of a list or stack → data-structure; a fixed flow with branches → flowchart; the code itself → code-scene',
  slots: ['items[] (2–12)', 'steps[{highlight?, found?, dim?, pointers?, note?, vars?, items?}] (1–10)', 'stepFrames?'],
  options: {},
  stagings: ['build-up'],
  cost: '1 per step',
  recall: false,
};

export interface TraceStep {
  /** Cells being looked at. */
  highlight?: number[];
  /** Cells that are the answer or finished. */
  found?: number[];
  /** Cells ruled out: drawn faint. */
  dim?: number[];
  /** Named markers over cells; the same label glides between steps. */
  pointers?: { label: string; index: number }[];
  /** One sentence about this step. */
  note?: string;
  /** Variables shown in the side card. A value that changed since the last step lights up. */
  vars?: Record<string, string | number>;
  /** New values for the cells (e.g. after a swap). */
  items?: (string | number)[];
}

export interface AlgorithmTraceProps extends LifecycleProps, ActiveProps {
  items: (string | number)[];
  steps: TraceStep[];
  width: number;
  height: number;
  /** Frames each step stays on screen. */
  stepFrames?: number;
}

const c = theme.colors;
const smooth = (t: number): number => t * t * (3 - 2 * t);

export const AlgorithmTrace: React.FC<AlgorithmTraceProps> = ({ items, steps, width, height, stepFrames = 48, ...rest }) => {
  const { frame, fps, exit, start } = useDiagram(rest);
  const base = items.slice(0, 12);
  const n = base.length;
  const sl = steps.slice(0, 10);
  if (n < 2 || sl.length < 1) return null;

  const t0 = start + 12 + n * 3;
  const raw = Math.floor((frame - t0) / stepFrames);
  const cur = Math.min(Math.max(raw, 0), sl.length - 1);
  const prev = Math.max(cur - 1, 0);
  const started = frame >= t0;
  const tw = started ? smooth(linearAt(frame, t0 + cur * stepFrames, 10)) : 1;
  const S = sl[cur];
  const P = sl[prev];

  const cg = theme.space(1.75);
  const cw = Math.min(theme.space(18), (width * 0.94 - (n - 1) * cg) / n);
  const ch = Math.min(theme.space(15), cw * 0.85);
  const x0 = (width - (n * cw + (n - 1) * cg)) / 2;
  const cellX = (i: number): number => x0 + i * (cw + cg);
  const rowY = height * 0.27;
  const valueOf = (st: TraceStep, i: number): string | number => (st.items ?? base)[i] ?? base[i];
  const wHi = (st: TraceStep, i: number): number => ((st.highlight ?? []).includes(i) ? 1 : 0);
  const wFo = (st: TraceStep, i: number): number => ((st.found ?? []).includes(i) ? 1 : 0);
  const dimOf = (st: TraceStep, i: number): number => ((st.dim ?? []).includes(i) ? 0.32 : 1);
  const headLen = theme.strokeWidth * 4.5;

  const ptrNow = S.pointers ?? [];
  const ptrPrev = P.pointers ?? [];
  const groups = new Map<number, string[]>();
  ptrNow.forEach((p) => groups.set(p.index, [...(groups.get(p.index) ?? []), p.label]));
  const posOf = (label: string, idx: number): number => {
    const from = ptrPrev.find((q) => q.label === label)?.index ?? idx;
    return from + (idx - from) * tw;
  };
  const ptrFade = linearAt(frame, t0 - 6, 8);

  const panelTop = rowY + ch + theme.space(11);
  const panelH = Math.max(height - panelTop - theme.space(1), theme.space(12));
  const vars = S.vars ?? {};
  const hasVars = Object.keys(vars).length > 0;
  const noteW = hasVars ? width * 0.6 : width;
  const varsW = width * 0.36;
  const noteFade = started ? linearAt(frame, t0 + cur * stepFrames, 10) : 0;
  const panelIn = linearAt(frame, t0 - 8, 12);

  return (
    <DiagramBox width={width} height={height} exit={exit}>
      <svg width={width} height={height} style={svgFill}>
        {ptrNow.map((p, k) => {
          const x = x0 + posOf(p.label, p.index) * (cw + cg) + cw / 2;
          const same = ptrNow.filter((q) => q.index === p.index);
          if (same[0] !== p) return null;
          const ey = rowY - theme.space(1);
          const sy = ey - theme.space(5);
          return (
            <g key={k} opacity={ptrFade}>
              <path d={`M ${x} ${sy} L ${x} ${ey - headLen * 0.7}`} stroke={c.primary} strokeWidth={theme.strokeWidth} strokeLinecap={theme.lineCap} fill="none" />
              <polygon points={arrowHead(x, ey, Math.PI / 2, headLen)} fill={c.primary} />
            </g>
          );
        })}
      </svg>

      {base.map((_, i) => {
        const pop = popAt(frame, fps, start + 2 + i * 3);
        const hi = wHi(P, i) + (wHi(S, i) - wHi(P, i)) * tw;
        const fo = wFo(P, i) + (wFo(S, i) - wFo(P, i)) * tw;
        const d = dimOf(P, i) + (dimOf(S, i) - dimOf(P, i)) * tw;
        const w = Math.max(hi, fo);
        const accent = fo > hi ? c.positive : c.primary;
        return (
          <React.Fragment key={i}>
            <div
              style={{
                ...titleText,
                ...tileBox(w, { tone: toneOf(0), accent }),
                position: 'absolute',
                left: cellX(i),
                top: rowY,
                width: cw,
                height: ch,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: theme.fontSizes.h3,
                fontWeight: theme.fontWeights.bold,
                opacity: pop.opacity * d,
                transform: `${tileBox(w).transform} scale(${pop.scale})`,
              }}
            >
              {valueOf(S, i)}
            </div>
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
                backgroundColor: mix(c.surfaceRaised, accent, w),
                border: `${theme.strokeWidth / 2}px solid ${mix(c.border, accent, w)}`,
                color: mix(c.textMuted, theme.onFill(accent), w),
                fontFamily: theme.fonts.heading,
                fontSize: theme.fontSizes.caption,
                fontWeight: theme.fontWeights.semibold,
                opacity: pop.opacity * (0.5 + 0.5 * d),
              }}
            >
              {i}
            </div>
          </React.Fragment>
        );
      })}

      {[...groups.entries()].map(([idx, labels]) => {
        const first = ptrNow.find((p) => p.index === idx)!;
        const pos = posOf(first.label, idx);
        return (
          <div
            key={labels.join('|')}
            style={{
              ...pointerTag,
              position: 'absolute',
              left: x0 + pos * (cw + cg) + cw / 2,
              top: rowY - theme.space(6.5),
              transform: 'translate(-50%, -100%)',
              display: 'flex',
              alignItems: 'center',
              gap: theme.space(0.75),
              fontSize: theme.fontSizes.label,
              padding: `${theme.space(0.75)}px ${theme.space(2)}px`,
              opacity: ptrFade,
            }}
          >
            <Icon name="map-pin" size={theme.fontSizes.caption} color="currentColor" />
            {labels.join(', ')}
          </div>
        );
      })}

      {S.note && (
        <div
          style={{
            ...nodeBox(0),
            position: 'absolute',
            left: 0,
            top: panelTop,
            width: noteW,
            minHeight: Math.min(panelH, theme.space(14)),
            padding: `${theme.space(2.5)}px ${theme.space(3)}px`,
            display: 'flex',
            alignItems: 'center',
            gap: theme.space(2.5),
            opacity: panelIn,
          }}
        >
          <div style={{ flexShrink: 0, width: theme.space(7), height: theme.space(7), borderRadius: '50%', backgroundColor: withAlpha(c.primary, 0.14), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="lightbulb" size={theme.space(4)} color={c.primary} />
          </div>
          <div style={{ minWidth: 0, opacity: noteFade }}>
            <div style={{ ...detailText, fontWeight: theme.fontWeights.semibold, letterSpacing: theme.letterSpacing.wide, textTransform: 'uppercase', color: c.primary, marginBottom: theme.space(0.5) }}>
              Step {cur + 1} of {sl.length}
            </div>
            <div style={{ ...titleText, fontSize: theme.fontSizes.body, fontWeight: theme.fontWeights.medium, lineHeight: theme.lineHeights.snug, textWrap: 'pretty' }}>{S.note}</div>
          </div>
        </div>
      )}

      {hasVars && (
        <div
          style={{
            ...nodeBox(0, { tone: toneOf(3) }),
            position: 'absolute',
            right: 0,
            top: panelTop,
            width: varsW,
            padding: `${theme.space(2)}px ${theme.space(2.5)}px`,
            display: 'flex',
            flexDirection: 'column',
            gap: theme.space(1),
            opacity: panelIn,
          }}
        >
          {Object.entries(vars).map(([k, v]) => {
            const changed = cur > 0 && P.vars?.[k] !== v;
            const flash = changed ? Math.max(0, 1 - (frame - (t0 + cur * stepFrames)) / 30) : 0;
            return (
              <div key={k} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: theme.space(2), padding: `${theme.space(0.5)}px ${theme.space(1.25)}px`, borderRadius: theme.radius / 2, backgroundColor: withAlpha(c.primary, 0.16 * flash) }}>
                <span style={{ ...detailText, fontSize: theme.fontSizes.label }}>{k}</span>
                <span style={{ ...titleText, fontSize: theme.fontSizes.body, fontWeight: theme.fontWeights.bold, color: mix(c.text, c.primary, flash) }}>{v}</span>
              </div>
            );
          })}
        </div>
      )}
    </DiagramBox>
  );
};

export default AlgorithmTrace;
