import React from 'react';
import { theme } from '../../theme/theme';
import { linearAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { arrowHead, DiagramBox, draw, mix, popAt, riseAt, svgFill, titleText, useDiagram, withAlpha, type ActiveProps } from '../diagrams/shared';
import { edgePill, IconDisc, PathDot, toneOf, withWalk } from './nodeKit';

export const manifest: ComponentManifest = {
  name: 'sequence-diagram',
  group: 'diagram',
  oneLine: '2–5 parties with lifelines and the messages they send each other, in order; the focus follows each message',
  useWhen: 'a request and its response, a handshake, a login, a lookup: who says what to whom, step by step',
  notIf: 'steps with no parties → process-steps; work split by role over time → swimlane; a chat on screen → chat-thread',
  slots: ['parties[{label, icon?}] (2–5)', 'messages[{from, to, label, reply?}] (index into parties)', 'active?', 'activeAt?[{index, at}]'],
  options: { reply: ['solid', 'dashed'] },
  stagings: ['build-up', 'focus-and-fade'],
  cost: '1 per message (+1 per party)',
  recall: true,
};

export interface SequenceParty {
  label: string;
  icon?: string;
}

export interface SequenceMessage {
  /** Index into `parties`. */
  from: number;
  to: number;
  label: string;
  /** A reply: drawn dashed. */
  reply?: boolean;
}

export interface SequenceDiagramProps extends LifecycleProps, ActiveProps {
  parties: SequenceParty[];
  messages: SequenceMessage[];
  width: number;
  height: number;
  /** Frames between one message and the next. */
  stagger?: number;
}


const c = theme.colors;

export const SequenceDiagram: React.FC<SequenceDiagramProps> = ({ parties, messages, width, height, stagger = 22, ...props }) => {
  const n = Math.min(parties.length, 5);
  const m = messages.length;
  const { frame, fps, exit, act, start } = useDiagram(withWalk(props, m, 22 + n * 5, stagger));
  if (n < 2) return null;

  const colW = width / n;
  const xOf = (i: number): number => colW * (i + 0.5);
  const headW = Math.min(colW * 0.8, theme.space(34));
  const disc = theme.space(10);
  const headH = disc + theme.space(6);
  const top = headH + theme.space(5);
  const pitch = Math.min((height - top - theme.space(2)) / Math.max(m, 1), theme.space(15));
  const yOf = (k: number): number => top + pitch * (k + 0.5);
  const partyAt = (i: number): number => start + 2 + i * 5;
  const msgAt = (k: number): number => start + 20 + n * 5 + k * stagger;
  const headLen = theme.strokeWidth * 4.5;
  const dash = `${theme.strokeWidth * 3} ${theme.strokeWidth * 2}`;
  const self = theme.space(5);

  return (
    <DiagramBox width={width} height={height} exit={exit}>
      <svg width={width} height={height} style={svgFill}>
        {parties.slice(0, n).map((_, i) => {
          const p = linearAt(frame, partyAt(i) + 4, 16);
          const bandH = (height - headH - theme.space(1)) * p;
          return (
            <g key={i}>
              <rect x={xOf(i) - colW * 0.46} y={headH + theme.space(1)} width={colW * 0.92} height={bandH} rx={theme.radius} fill={withAlpha(toneOf(i), 0.05)} />
              <line x1={xOf(i)} y1={headH + theme.space(1)} x2={xOf(i)} y2={headH + theme.space(1) + bandH} stroke={withAlpha(toneOf(i), 0.45)} strokeWidth={theme.strokeWidth / 2} strokeDasharray={dash} strokeLinecap={theme.lineCap} />
            </g>
          );
        })}
        {messages.map((msg, k) => {
          const a = Math.min(msg.from, n - 1);
          const b = Math.min(msg.to, n - 1);
          const y = yOf(k);
          const p = linearAt(frame, msgAt(k), 12);
          const w = act.weight(k);
          const color = mix(toneOf(a), c.primary, w);
          const sw = theme.strokeWidth * (1.3 + 0.5 * w);
          const op = 0.8 + 0.2 * Math.max(w, 1 - act.any);
          if (a === b) {
            const x = xOf(a);
            const d = `M ${x} ${y - self / 2} L ${x + self} ${y - self / 2} L ${x + self} ${y + self / 2} L ${x + headLen} ${y + self / 2}`;
            return (
              <g key={k} opacity={op}>
                <path d={d} fill="none" stroke={color} strokeWidth={sw} strokeLinejoin={theme.lineJoin} strokeLinecap={theme.lineCap} strokeDasharray={msg.reply && p >= 1 ? dash : undefined} {...(p < 1 ? draw(p) : {})} />
                <polygon points={arrowHead(x, y + self / 2, Math.PI, headLen)} fill={color} opacity={linearAt(frame, msgAt(k) + 9, 3)} />
              </g>
            );
          }
          const dir = b > a ? 1 : -1;
          const x1 = xOf(a) + dir * theme.space(0.5);
          const x2 = xOf(b) - dir * theme.space(0.5);
          return (
            <g key={k} opacity={op}>
              <path d={`M ${x1} ${y} L ${x2 - dir * headLen * 0.7} ${y}`} fill="none" stroke={color} strokeWidth={sw} strokeLinecap={theme.lineCap} strokeDasharray={msg.reply && p >= 1 ? dash : undefined} {...(p < 1 ? draw(p) : {})} />
              <polygon points={arrowHead(x2, y, dir > 0 ? 0 : Math.PI, headLen)} fill={color} opacity={linearAt(frame, msgAt(k) + 9, 3)} />
            </g>
          );
        })}
      </svg>

      {parties.slice(0, n).map((pt, i) => {
        const pop = popAt(frame, fps, partyAt(i));
        return (
          <div key={i} style={{ position: 'absolute', left: xOf(i) - headW / 2, top: 0, width: headW, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: theme.space(1), opacity: pop.opacity, transform: `scale(${pop.scale})` }}>
            <IconDisc icon={pt.icon ?? 'user'} size={disc} tone={toneOf(i)} />
            <div style={{ ...titleText, fontSize: theme.fontSizes.label, fontWeight: theme.fontWeights.bold, lineHeight: theme.lineHeights.tight, textAlign: 'center' }}>{pt.label}</div>
          </div>
        );
      })}

      {messages.map((msg, k) => {
        const a = Math.min(msg.from, n - 1);
        const b = Math.min(msg.to, n - 1);
        if (a === b) return null;
        const run = frame - (msgAt(k) + 16);
        if (run <= 0) return null;
        const x1 = xOf(a);
        const x2 = xOf(b);
        const t = (((run / 42) % 1) + 1) % 1;
        return <PathDot key={`dot${k}`} d={`M ${x1} ${yOf(k)} L ${x2} ${yOf(k)}`} t={t} tone={toneOf(a)} size={theme.space(1.5)} opacity={Math.min(1, t * 8, (1 - t) * 8)} />;
      })}

      {messages.map((msg, k) => {
        const a = Math.min(msg.from, n - 1);
        const b = Math.min(msg.to, n - 1);
        const label = riseAt(frame, fps, msgAt(k) + 4);
        const w = act.weight(k);
        const selfMsg = a === b;
        const cx = selfMsg ? xOf(a) + self + theme.space(1.5) : (xOf(a) + xOf(b)) / 2;
        return (
          <div
            key={k}
            style={{
              ...edgePill(toneOf(a), w),
              position: 'absolute',
              left: cx,
              top: selfMsg ? yOf(k) : yOf(k) - theme.space(1.5),
              transform: `translate(${selfMsg ? '0' : '-50%'}, ${selfMsg ? '-50%' : '-100%'}) translateY(${label.shift * 10}px)`,
              fontSize: theme.fontSizes.label,
              opacity: label.opacity,
            }}
          >
            {msg.label}
          </div>
        );
      })}
    </DiagramBox>
  );
};

export default SequenceDiagram;
