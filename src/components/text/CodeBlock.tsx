import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { liveObject } from '../../theme/live';
import { easeAt, entranceStyle, lifecycle, linearAt, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { DEFAULT_WIDTH, exitStyle } from './textKit';

export const manifest: ComponentManifest = {
  name: 'code-block',
  group: 'text',
  oneLine: 'Code in an editor card with line numbers, typed out, with a focus line',
  useWhen: 'programming topics: showing a snippet and pointing at the line that matters',
  notIf: 'a maths/chemistry relation → formula; terminal output or a full app UI → a device mockup',
  slots: ['code (≤ 14 lines)', 'title? (file name)', 'highlightLines? (1-based)'],
  options: {
    reveal: ['typewriter', 'line-by-line', 'all'],
    language: ['python', 'javascript', 'plain'],
    size: ['body', 'label'],
    emphasis: ['highlight-line', 'dim-others'],
  },
  stagings: ['all-at-once', 'focus-and-fade', 'zoom-into'],
  cost: 3,
  recall: true,
};

export interface CodeBlockProps extends LifecycleProps {
  code: string;
  title?: string;
  language?: 'python' | 'javascript' | 'plain';
  /** 1-based line numbers to highlight once the code is in. */
  highlightLines?: number[];
  reveal?: 'typewriter' | 'line-by-line' | 'all';
  /** Typing speed for the typewriter reveal. */
  charsPerFrame?: number;
  size?: 'body' | 'label';
  /** Dim the non-highlighted lines when the highlight lands. */
  dimOthers?: boolean;
  width?: number;
}

// ─── Tiny tokenizer (enough for clean explainer colouring) ──────────────────

type TokenKind = 'keyword' | 'string' | 'number' | 'comment' | 'call' | 'plain';
interface Token {
  text: string;
  kind: TokenKind;
}

const KEYWORDS: Record<NonNullable<CodeBlockProps['language']>, Set<string>> = {
  python: new Set(
    'def return if elif else for while in not and or import from as class with try except finally lambda yield pass break continue True False None is global'.split(
      ' ',
    ),
  ),
  javascript: new Set(
    'function return if else for while const let var new class import from export default async await try catch finally of in true false null undefined this typeof'.split(
      ' ',
    ),
  ),
  plain: new Set(),
};

const TOKEN_RE = /(#.*$|\/\/.*$)|("(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?|`[^`]*`?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)|(\s+)|(.)/g;

const tokenize = (line: string, language: NonNullable<CodeBlockProps['language']>): Token[] => {
  if (language === 'plain') return [{ text: line, kind: 'plain' }];
  const out: Token[] = [];
  const commentStart = language === 'python' ? '#' : '//';
  let m: RegExpExecArray | null;
  TOKEN_RE.lastIndex = 0;
  while ((m = TOKEN_RE.exec(line)) !== null) {
    const [text, comment, str, num, word] = m;
    if (comment && comment.startsWith(commentStart)) out.push({ text, kind: 'comment' });
    else if (comment) out.push({ text, kind: 'plain' });
    else if (str) out.push({ text, kind: 'string' });
    else if (num) out.push({ text, kind: 'number' });
    else if (word) {
      const next = line.slice(TOKEN_RE.lastIndex).trimStart();
      out.push({ text, kind: KEYWORDS[language].has(word) ? 'keyword' : next.startsWith('(') ? 'call' : 'plain' });
    } else out.push({ text, kind: 'plain' });
  }
  return out;
};

const TOKEN_COLOR: Record<TokenKind, string> = liveObject(() => ({
  keyword: theme.colors.primary,
  string: theme.colors.positive,
  number: theme.colors.secondary,
  comment: theme.colors.textMuted,
  call: theme.colors.secondary,
  plain: theme.colors.text,
}));

// ─── Component ──────────────────────────────────────────────────────────────

export const CodeBlock: React.FC<CodeBlockProps> = ({
  code,
  title,
  language = 'python',
  highlightLines = [],
  reveal = 'typewriter',
  charsPerFrame = 1.6,
  size = 'body',
  dimOthers = true,
  width = DEFAULT_WIDTH,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });

  const lines = code.replace(/\s+$/, '').split('\n');
  const fontSize = theme.fontSizes[size];
  const lineHeight = Math.round(fontSize * theme.lineHeights.normal);
  const gutterChars = String(lines.length).length;

  const cardP = progressAt(frame, fps, startFrame);
  const typeStart = startFrame + 10;

  // cumulative character offsets (newline counts as one char)
  const lineOffsets: number[] = [];
  let total = 0;
  for (const l of lines) {
    lineOffsets.push(total);
    total += l.length + 1;
  }
  const LINE_STAGGER = 4;
  const revealLength =
    reveal === 'typewriter' ? Math.ceil(total / charsPerFrame) : reveal === 'line-by-line' ? lines.length * LINE_STAGGER + 10 : 10;
  const typed = reveal === 'typewriter' ? Math.max(0, (frame - typeStart) * charsPerFrame) : Infinity;
  const doneAt = typeStart + revealLength;
  const typing = reveal === 'typewriter' && typed < total;

  const focus = highlightLines.length > 0 ? easeAt(frame, doneAt + 8, 14) : 0;

  // cursor position (typewriter only)
  let cursorLine = lines.length - 1;
  if (reveal === 'typewriter') {
    const idx = lines.findIndex((l, i) => typed < lineOffsets[i] + l.length + 1);
    if (idx !== -1) cursorLine = idx;
  }
  const cursorOn = typing || Math.floor((frame - doneAt) / 15) % 2 === 0;

  const pad = theme.space(4);

  return (
    <div style={{ width, ...exitStyle(exit) }}>
      <div
        style={{
          backgroundColor: theme.colors.surface,
          borderRadius: theme.radius,
          boxShadow: theme.shadows.card,
          overflow: 'hidden',
          ...entranceStyle('rise', cardP),
        }}
      >
        {/* title bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: theme.space(1.5),
            padding: `${theme.space(2)}px ${pad}px`,
            backgroundColor: theme.colors.surfaceRaised,
            borderBottom: `1px solid ${theme.colors.border}`,
          }}
        >
          {[theme.colors.negative, theme.colors.secondary, theme.colors.positive].map((c, i) => (
            <div key={i} style={{ width: theme.space(2), height: theme.space(2), borderRadius: '50%', backgroundColor: c }} />
          ))}
          {title && (
            <span
              style={{
                marginLeft: theme.space(2),
                fontFamily: theme.fonts.mono,
                fontSize: theme.fontSizes.caption,
                color: theme.colors.textMuted,
              }}
            >
              {title}
            </span>
          )}
        </div>
        {/* code area */}
        <div style={{ position: 'relative', padding: `${pad}px ${pad}px ${pad}px 0` }}>
          {/* highlight bands */}
          {highlightLines.map((ln) =>
            ln >= 1 && ln <= lines.length ? (
              <div
                key={`band-${ln}`}
                style={{ position: 'absolute', left: 0, right: 0, top: pad + (ln - 1) * lineHeight, height: lineHeight }}
              >
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    backgroundColor: theme.colors.primary,
                    opacity: 0.18,
                    transform: `scaleX(${focus})`,
                    transformOrigin: 'left',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: theme.strokeWidth,
                    backgroundColor: theme.colors.primary,
                    opacity: focus,
                  }}
                />
              </div>
            ) : null,
          )}
          {lines.map((line, i) => {
            const lineNo = i + 1;
            const isHl = highlightLines.includes(lineNo);
            let visibleChars = line.length;
            let lineOpacity = 1;
            let lineShift = 0;
            if (reveal === 'typewriter') {
              visibleChars = Math.max(0, Math.min(line.length, Math.floor(typed - lineOffsets[i])));
              lineOpacity = typed >= lineOffsets[i] ? 1 : 0;
            } else {
              const p = progressAt(frame, fps, typeStart + (reveal === 'line-by-line' ? i * LINE_STAGGER : 0));
              lineOpacity = p;
              lineShift = (1 - p) * 16;
            }
            const dim = dimOthers && highlightLines.length > 0 && !isHl ? 1 - focus * 0.4 : 1;

            // slice tokens to the visible character count
            let remaining = visibleChars;
            const tokens = tokenize(line, language);
            const shown: React.ReactNode[] = [];
            for (let t = 0; t < tokens.length && remaining > 0; t++) {
              const text = tokens[t].text.slice(0, remaining);
              remaining -= text.length;
              shown.push(
                <span key={t} style={{ color: TOKEN_COLOR[tokens[t].kind], fontStyle: tokens[t].kind === 'comment' ? 'italic' : undefined }}>
                  {text}
                </span>,
              );
            }
            const showCursor = reveal === 'typewriter' && i === cursorLine && cursorOn;

            return (
              <div
                key={i}
                style={{
                  position: 'relative',
                  display: 'flex',
                  height: lineHeight,
                  alignItems: 'center',
                  fontFamily: theme.fonts.mono,
                  fontSize,
                  whiteSpace: 'pre',
                  opacity: dim,
                }}
              >
                <span
                  style={{
                    width: `${gutterChars + 3}ch`,
                    flexShrink: 0,
                    textAlign: 'right',
                    paddingRight: '1.5ch',
                    boxSizing: 'border-box',
                    color: isHl && focus > 0.5 ? theme.colors.primary : theme.colors.textMuted,
                    opacity: lineOpacity,
                  }}
                >
                  {lineNo}
                </span>
                <span style={{ opacity: lineOpacity, transform: `translateY(${lineShift}px)`, display: 'inline-block' }}>
                  {shown}
                  {showCursor && (
                    <span
                      style={{
                        display: 'inline-block',
                        width: '0.6ch',
                        height: fontSize * 1.1,
                        verticalAlign: 'middle',
                        backgroundColor: theme.colors.primary,
                        opacity: linearAt(frame, typeStart - 2, 2),
                      }}
                    />
                  )}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default CodeBlock;
