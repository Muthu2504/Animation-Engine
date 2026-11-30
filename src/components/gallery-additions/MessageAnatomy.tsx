import React from 'react';
import { theme } from '../../theme/theme';
import { linearAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { colorOf, DiagramBox, popAt, riseAt, svgFill, titleText, useDiagram, type ActiveProps } from '../diagrams/shared';
import { IconDisc, NodeLabel, nodeBox, tileBox, withWalk } from './nodeKit';

export const manifest: ComponentManifest = {
  name: 'message-anatomy',
  group: 'diagram',
  oneLine: 'A URL, request line, token or any one-line string split into labelled parts',
  useWhen: 'taking apart a URL, an HTTP request, a JWT, a file path, a command: each part named and explained',
  notIf: 'code with notes on lines → code-scene; who sends what to whom → sequence-diagram; parts of a product → labelled-diagram',
  slots: ['parts[{text, label, detail?}] (2–6)', 'layout (bar | stacked)', 'active?', 'activeAt?[{index, at}]'],
  options: { layout: ['bar', 'stacked'] },
  stagings: ['build-up', 'focus-and-fade'],
  cost: '1 per part',
  recall: true,
};

export interface MessagePart {
  /** The characters as they appear, e.g. "https://". */
  text: string;
  /** What it is called, e.g. "scheme". */
  label: string;
  /** One short line of explanation. */
  detail?: string;
  /** Icon beside the label. */
  icon?: string;
}

export interface MessageAnatomyProps extends LifecycleProps, ActiveProps {
  parts: MessagePart[];
  /** bar: the whole string on one line, labels alternate below and above. stacked: one row per part. */
  layout?: 'bar' | 'stacked';
  width: number;
  height: number;
  /** Frames between one part and the next. */
  stagger?: number;
}


export const MessageAnatomy: React.FC<MessageAnatomyProps> = ({ parts, layout = 'bar', width, height, stagger = 12, ...rest }) => {
  const nParts = Math.min(parts.length, 6);
  const { frame, fps, exit, act, start } = useDiagram(withWalk(rest, nParts, 3 + nParts * stagger + 14, 34));
  const list = parts.slice(0, 6);
  const n = list.length;
  if (n < 1) return null;
  const at = (i: number): number => start + 3 + i * stagger;
  const pad = theme.space(2);
  const gapSeg = theme.space(1);

  if (layout === 'stacked') {
    const rowH = Math.min(theme.space(19), (height * 0.94) / n);
    const rowGap = theme.space(2.5);
    const pitch = Math.min(rowH + rowGap, height / n);
    const segW = width * 0.46;
    const fs = Math.min(theme.fontSizes.h3, rowH * 0.3, (segW - theme.space(6)) / (Math.max(...list.map((p) => p.text.length)) * 0.62));
    const top = (height - (n * pitch - rowGap)) / 2;
    const cardX = segW + theme.space(9);
    return (
      <DiagramBox width={width} height={height} exit={exit}>
        <svg width={width} height={height} style={svgFill}>
          {list.map((_, i) => {
            const p = linearAt(frame, at(i) + 5, 12);
            const y = top + i * pitch + rowH / 2;
            const tone = colorOf(undefined, i);
            return (
              <g key={i}>
                <line x1={segW + theme.space(1)} y1={y} x2={segW + theme.space(1) + theme.space(8) * p} y2={y} stroke={tone} strokeWidth={theme.strokeWidth * 1.2} strokeLinecap={theme.lineCap} strokeDasharray={`${theme.strokeWidth * 2.5} ${theme.strokeWidth * 2}`} />
                <circle cx={segW + theme.space(1)} cy={y} r={theme.space(0.9)} fill={tone} opacity={p} />
              </g>
            );
          })}
        </svg>
        {list.map((pt, i) => {
          const pop = popAt(frame, fps, at(i));
          const r = riseAt(frame, fps, at(i) + 5);
          const w = act.weight(i);
          const tone = colorOf(undefined, i);
          const y = top + i * pitch;
          return (
            <React.Fragment key={i}>
              <div
                style={{
                  ...titleText,
                  ...tileBox(w, { tone, accent: tone }),
                  position: 'absolute',
                  left: 0,
                  top: y,
                  width: segW,
                  height: rowH,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: `0 ${theme.space(3)}px`,
                  fontFamily: theme.fonts.mono,
                  fontSize: fs,
                  fontWeight: theme.fontWeights.semibold,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  opacity: pop.opacity * act.dim(i),
                  transform: `${tileBox(w).transform} scale(${pop.scale})`,
                }}
              >
                {pt.text}
              </div>
              <div
                style={{
                  ...nodeBox(w, { tone, accent: tone }),
                  position: 'absolute',
                  left: cardX,
                  top: y,
                  width: width - cardX,
                  height: rowH,
                  display: 'flex',
                  alignItems: 'center',
                  gap: theme.space(2.5),
                  padding: `0 ${theme.space(3)}px 0 ${theme.space(2)}px`,
                  opacity: r.opacity * act.dim(i),
                  transform: `translateX(${r.shift * 24}px)`,
                }}
              >
                <IconDisc icon={pt.icon} size={rowH * 0.58} tone={w > 0.5 ? theme.colors.surface : tone} solid={w < 0.5} style={w >= 0.5 ? { backgroundColor: 'rgba(255,255,255,0.22)', boxShadow: 'none' } : undefined} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ ...titleText, fontSize: theme.fontSizes.body, fontWeight: theme.fontWeights.bold, lineHeight: theme.lineHeights.tight, color: 'inherit' }}>{pt.label}</div>
                  {pt.detail && <div style={{ fontFamily: theme.fonts.body, fontSize: theme.fontSizes.label, lineHeight: theme.lineHeights.snug, marginTop: theme.space(0.5), opacity: 0.75 }}>{pt.detail}</div>}
                </div>
              </div>
            </React.Fragment>
          );
        })}
      </DiagramBox>
    );
  }

  // bar: size the font so the whole string fits one line
  const chars = list.reduce((s, p) => s + p.text.length, 0);
  const avail = width * 0.96 - n * (pad * 2 + theme.strokeWidth * 2) - (n - 1) * gapSeg;
  const fs = Math.min(theme.fontSizes.h3 ?? theme.fontSizes.body * 1.4, avail / Math.max(chars, 1) / 0.62);
  const segs = list.map((p) => p.text.length * fs * 0.62 + pad * 2 + theme.strokeWidth * 2);
  const totalW = segs.reduce((s, v) => s + v, 0) + (n - 1) * gapSeg;
  const segH = fs * 2.2;
  const x0 = (width - totalW) / 2;
  const y0 = height / 2 - segH / 2;
  const xs: number[] = [];
  segs.reduce((acc, w, i) => {
    xs[i] = acc;
    return acc + w + gapSeg;
  }, x0);
  const tick = theme.space(5);

  return (
    <DiagramBox width={width} height={height} exit={exit}>
      <svg width={width} height={height} style={svgFill}>
        {list.map((_, i) => {
          const below = i % 2 === 0;
          const p = linearAt(frame, at(i) + 5, 10);
          const cx = xs[i] + segs[i] / 2;
          const yA = below ? y0 + segH + theme.space(1) : y0 - theme.space(1);
          const yB = below ? yA + tick * p : yA - tick * p;
          return <line key={i} x1={cx} y1={yA} x2={cx} y2={yB} stroke={colorOf(undefined, i)} strokeWidth={theme.strokeWidth} strokeLinecap={theme.lineCap} />;
        })}
      </svg>
      {list.map((pt, i) => {
        const pop = popAt(frame, fps, at(i));
        const r = riseAt(frame, fps, at(i) + 5);
        const w = act.weight(i);
        const below = i % 2 === 0;
        const cx = xs[i] + segs[i] / 2;
        return (
          <React.Fragment key={i}>
            <div
              style={{
                ...titleText,
                position: 'absolute',
                left: xs[i],
                top: y0,
                width: segs[i],
                height: segH,
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                ...nodeBox(w, { tone: colorOf(undefined, i), accent: colorOf(undefined, i) }),
                fontFamily: theme.fonts.mono,
                fontSize: fs,
                whiteSpace: 'nowrap',
                opacity: pop.opacity * act.dim(i),
                transform: `scale(${pop.scale})`,
              }}
            >
              {pt.text}
            </div>
            <div
              style={{
                position: 'absolute',
                left: cx,
                width: Math.max(segs[i], theme.space(26)),
                ...(below ? { top: y0 + segH + theme.space(1) + tick + theme.space(1) } : { top: y0 - theme.space(1) - tick - theme.space(1) }),
                textAlign: 'center',
                opacity: r.opacity * act.dim(i),
                transform: `translate(-50%, ${below ? 0 : '-100%'}) translateY(${r.shift * 10}px)`,
              }}
            >
              <NodeLabel icon={pt.icon} title={pt.label} detail={pt.detail} tone={colorOf(undefined, i)} center />
            </div>
          </React.Fragment>
        );
      })}
    </DiagramBox>
  );
};

export default MessageAnatomy;
