import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { CodeBlock } from '../text/CodeBlock';
import { Terminal, type TerminalLine } from '../ui/Terminal';
import { popAt, riseAt, titleText } from '../diagrams/shared';
import { tileBox, toneOf } from './nodeKit';

export const manifest: ComponentManifest = {
  name: 'code-scene',
  group: 'text',
  oneLine: 'Code with numbered note cards beside or below it (the focus walks the notes), or with its terminal output beside it',
  useWhen: 'a snippet needs explaining (notes) or shows what it prints (output)',
  notIf: 'code alone → code-block; a command and its output only → terminal',
  slots: ['code (≤ 14 lines)', 'title?', 'notes[] (1–4 short lines)', 'output[{kind, text}]?', 'highlightLines?'],
  options: { layout: ['notes', 'stacked', 'split'] },
  stagings: ['build-up', 'focus-and-fade'],
  cost: 4,
  recall: true,
};

export interface CodeSceneProps extends LifecycleProps {
  code: string;
  title?: string;
  language?: 'python' | 'javascript' | 'plain';
  highlightLines?: number[];
  /** notes: code left, numbered notes beside it. stacked: wide code, notes below. split: code with its terminal output beside it. */
  layout?: 'notes' | 'stacked' | 'split';
  /** 1–4 short notes; they appear one by one after the code has typed. */
  notes?: string[];
  /** Terminal output for layout "split". */
  output?: TerminalLine[];
  width: number;
  height: number;
}

interface NotesProps {
  items: string[];
  width: number;
  height: number;
  at: number;
  exitFrame?: number;
  row?: boolean;
}

/** Numbered note cards: each pops in, then the focus walks through them one by one. */
const Notes: React.FC<NotesProps> = ({ items, width, height, at, row }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const n = items.length;
  const gap = theme.space(2);
  const per = 34;
  const walkStart = at + n * 14 + 16;
  const cur = Math.min(Math.max(Math.floor((frame - walkStart) / per), -1), n - 1);
  const cardW = row ? (width - gap * (n - 1)) / n : width;
  const cardH = row ? Math.min(height, theme.space(16)) : Math.min((height - gap * (n - 1)) / n, theme.space(15));
  const disc = Math.min(cardH * 0.5, theme.space(6.5));
  return (
    <div style={{ position: 'relative', width, height, display: 'flex', flexDirection: row ? 'row' : 'column', gap }}>
      {items.map((text, i) => {
        const pop = popAt(frame, fps, at + i * 14);
        const r = riseAt(frame, fps, at + i * 14 + 3);
        const w = cur === i ? easeAt(frame, walkStart + i * per, 8) : cur > i ? 0 : 0;
        const tone = toneOf(i);
        return (
          <div
            key={i}
            style={{
              ...tileBox(w, { tone }),
              width: cardW,
              height: cardH,
              display: 'flex',
              alignItems: 'center',
              gap: theme.space(2),
              padding: `0 ${theme.space(2.5)}px 0 ${theme.space(2)}px`,
              opacity: pop.opacity * (cur >= 0 && cur !== i ? 0.72 : 1),
              transform: `${tileBox(w).transform} translateX(${row ? 0 : r.shift * 30}px) translateY(${row ? r.shift * 24 : 0}px) scale(${0.96 + 0.04 * pop.scale})`,
            }}
          >
            <div
              style={{
                flexShrink: 0,
                width: disc,
                height: disc,
                borderRadius: '50%',
                backgroundImage: w > 0.5 ? undefined : `linear-gradient(135deg, ${tone}, ${theme.colors.tertiary})`,
                backgroundColor: w > 0.5 ? 'rgba(255,255,255,0.24)' : undefined,
                color: theme.onFill(tone),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: theme.fonts.heading,
                fontSize: theme.fontSizes.label,
                fontWeight: theme.fontWeights.bold,
                boxShadow: theme.shadows.card,
              }}
            >
              {i + 1}
            </div>
            <div style={{ ...titleText, color: 'inherit', fontSize: row ? theme.fontSizes.label : theme.fontSizes.body, fontWeight: theme.fontWeights.semibold, lineHeight: theme.lineHeights.snug, textWrap: 'pretty' }}>{text}</div>
          </div>
        );
      })}
    </div>
  );
};

export const CodeScene: React.FC<CodeSceneProps> = ({ code, title, language, highlightLines, layout = 'notes', notes = [], output = [], width, height, startFrame = 0, exitFrame }) => {
  const gap = theme.grid.gutter;
  const items = notes.slice(0, 4);
  const typeFrames = Math.round(Math.min(90, 20 + code.length / 1.5));
  const afterCode = startFrame + typeFrames + 6;
  const codeW = layout === 'stacked' ? width : Math.round(width * (layout === 'split' ? 0.56 : 0.58));
  const sideW = width - codeW - gap;

  return (
    <div style={{ position: 'relative', width, height }}>
      <div style={{ position: 'absolute', left: 0, top: 0 }}>
        <CodeBlock code={code} title={title} language={language} highlightLines={highlightLines} width={codeW} startFrame={startFrame} exitFrame={exitFrame} />
      </div>
      {layout === 'notes' && items.length > 0 && (
        <div style={{ position: 'absolute', left: codeW + gap, top: 0 }}>
          <Notes items={items} width={sideW} height={height} at={afterCode} />
        </div>
      )}
      {layout === 'stacked' && items.length > 0 && (
        <div style={{ position: 'absolute', left: 0, bottom: 0 }}>
          <Notes items={items} width={width} height={theme.space(16)} at={afterCode} row />
        </div>
      )}
      {layout === 'split' && (
        <div style={{ position: 'absolute', left: codeW + gap, top: 0 }}>
          <Terminal lines={output} width={sideW} title="output" startFrame={afterCode} exitFrame={exitFrame} />
        </div>
      )}
    </div>
  );
};

export default CodeScene;
