import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { liveObject } from '../../theme/live';
import { entranceStyle, lifecycle, linearAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Caret, cardStyle, typedChars, typeFrames } from './uiKit';

export const manifest: ComponentManifest = {
  name: 'terminal',
  group: 'ui',
  oneLine: 'Command-line window: a command types in, output lines print below',
  useWhen: 'running a command, installing something, a script, logs, or "what the computer does"',
  notIf: 'source code to read → code-block; a search box → search-bar',
  slots: ['lines[{kind, text}] (2–10)', 'title?', 'prompt?'],
  options: { kind: ['command', 'output', 'success', 'error', 'comment'] },
  stagings: ['all-at-once', 'build-up', 'zoom-into'],
  cost: 2,
  recall: false,
};

export type TerminalLineKind = 'command' | 'output' | 'success' | 'error' | 'comment';

export interface TerminalLine {
  kind: TerminalLineKind;
  text: string;
}

export interface TerminalProps extends LifecycleProps {
  lines: TerminalLine[];
  width?: number;
  title?: string;
  prompt?: string;
  /** Visible rows; older lines scroll up when there are more. Default: all lines. */
  rows?: number;
}

const FIRST_AT = 16;
const CMD_SPEED = 1.1;
const AFTER_CMD = 10;
const LINE_FRAMES = 5;

/** Start frame (relative to startFrame) of every line, plus the total length. */
export const terminalTimeline = (lines: TerminalLine[]): { starts: number[]; end: number } => {
  let t = FIRST_AT;
  const starts = lines.map((l, i) => {
    // A short pause before each new command so the output can be read.
    if (l.kind === 'command' && i > 0) t += AFTER_CMD;
    const at = t;
    t += l.kind === 'command' ? typeFrames(l.text, CMD_SPEED) + AFTER_CMD : LINE_FRAMES;
    return at;
  });
  return { starts, end: t };
};

const lineColor: Record<TerminalLineKind, string> = liveObject(() => ({
  command: theme.colors.text,
  output: theme.colors.textMuted,
  success: theme.colors.positive,
  error: theme.colors.negative,
  comment: theme.colors.textMuted,
}));

export const Terminal: React.FC<TerminalProps> = ({
  lines,
  width = 960,
  title = 'terminal',
  prompt = '$',
  rows,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame }, 'snappy');
  const { starts, end } = terminalTimeline(lines);

  const fontSize = theme.fontSizes.label;
  const lineH = Math.round(fontSize * 1.6);
  // One extra row for the idle prompt that appears once everything has run.
  const visibleRows = rows ?? lines.length + 1;
  const local = frame - startFrame;
  // Rows revealed so far (fractional while a row scrolls in), incl. the idle prompt.
  let shown = linearAt(local, end - 3, 3);
  starts.forEach((s) => {
    shown += linearAt(local, s - 3, 3);
  });
  const scroll = Math.max(0, shown - visibleRows) * lineH;
  const dot = theme.space(2);
  const pad = theme.space(3.5);
  const allDone = local >= end;
  const activeIndex = starts.reduce((acc, s, i) => (local >= s ? i : acc), -1);

  return (
    <div style={{ ...cardStyle, width, overflow: 'hidden', boxShadow: theme.shadows.raised, ...entranceStyle('rise', enter, exit) }}>
      <div
        style={{
          height: theme.space(7),
          display: 'flex',
          alignItems: 'center',
          gap: theme.space(1.25),
          padding: `0 ${theme.space(2.5)}px`,
          backgroundColor: theme.colors.surfaceRaised,
          borderBottom: `${theme.strokeWidth / 2}px solid ${theme.colors.border}`,
          position: 'relative',
        }}
      >
        {[theme.colors.negative, theme.colors.secondary, theme.colors.positive].map((c) => (
          <div key={c} style={{ width: dot, height: dot, borderRadius: '50%', backgroundColor: c }} />
        ))}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            textAlign: 'center',
            color: theme.colors.textMuted,
            fontFamily: theme.fonts.mono,
            fontSize: theme.fontSizes.caption,
          }}
        >
          {title}
        </div>
      </div>

      <div style={{ padding: pad, backgroundColor: theme.colors.background }}>
        <div style={{ height: visibleRows * lineH, overflow: 'hidden' }}>
          <div
            style={{
              transform: `translateY(${-scroll}px)`,
              fontFamily: theme.fonts.mono,
              fontSize,
              lineHeight: `${lineH}px`,
              whiteSpace: 'pre',
            }}
          >
            {lines.map((l, i) => {
              if (local < starts[i]) return null;
              const isCmd = l.kind === 'command';
              const chars = isCmd ? typedChars(local, starts[i], l.text, CMD_SPEED) : l.text.length;
              const isActive = i === activeIndex;
              return (
                <div key={i} style={{ height: lineH, color: lineColor[l.kind], overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {isCmd && (
                    <span style={{ color: theme.colors.primary, fontWeight: theme.fontWeights.bold }}>{prompt} </span>
                  )}
                  <span style={{ fontWeight: isCmd ? theme.fontWeights.medium : theme.fontWeights.regular }}>
                    {l.text.slice(0, chars)}
                  </span>
                  {isCmd && isActive && !allDone && <Caret frame={local} block color={theme.colors.text} steady={chars < l.text.length} />}
                </div>
              );
            })}
            {allDone && (
              <div style={{ height: lineH }}>
                <span style={{ color: theme.colors.primary, fontWeight: theme.fontWeights.bold }}>{prompt} </span>
                <Caret frame={local - end} block color={theme.colors.text} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Terminal;
