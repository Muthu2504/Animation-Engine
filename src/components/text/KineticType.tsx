import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { durations, easeAt, lifecycle, linearAt, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { DEFAULT_HEIGHT, DEFAULT_WIDTH, exitStyle, findPhrase, splitWords, wordRevealLength, wordStyle } from './textKit';

export const manifest: ComponentManifest = {
  name: 'kinetic-type',
  group: 'text',
  oneLine: 'Big, punchy kinetic-typography headline with 8 motion presets',
  useWhen:
    'a short headline (2–8 words) IS the moment: hooks, punchlines, chapter slams; highlight-swap when one word changes ("cheap → expensive")',
  notIf: 'kicker + subtitle → title-block; calm key sentence with a marker → big-statement; long text → key-points',
  slots: ['text (use \\n for line breaks)', 'highlight?', 'swap{word, to, at?}? (highlight-swap)'],
  options: {
    preset: ['pop-words', 'slide-stack', 'scale-punch', 'typewriter-bold', 'split-reveal', 'wave', 'rotate-in', 'highlight-swap'],
    size: ['display', 'h1'],
    align: ['center', 'left'],
    accent: ['primary', 'secondary'],
  },
  stagings: ['big-type', 'hero-fullbleed'],
  cost: '1–2',
  recall: true,
};

export type KineticPreset =
  | 'pop-words'
  | 'slide-stack'
  | 'scale-punch'
  | 'typewriter-bold'
  | 'split-reveal'
  | 'wave'
  | 'rotate-in'
  | 'highlight-swap';

export interface KineticTypeProps extends LifecycleProps {
  text: string;
  preset?: KineticPreset;
  /** Word or phrase inside `text` drawn in the accent colour. */
  highlight?: string;
  /** highlight-swap: the word in `text` that flips to `to` at frame `at`. */
  swap?: { word: string; to: string; at?: number };
  size?: 'display' | 'h1';
  align?: 'center' | 'left';
  accent?: 'primary' | 'secondary';
  width?: number;
  height?: number;
}

interface Word {
  text: string;
  line: number;
  index: number;
}

/** Lines from explicit "\n", else (slide-stack) one line per word or 2–3 words per line. */
const toLines = (text: string, stack: boolean): string[][] => {
  const explicit = text.split('\n').map(splitWords).filter((l) => l.length > 0);
  if (explicit.length > 1 || !stack) return explicit;
  const words = explicit[0] ?? [];
  if (words.length <= 4) return words.map((w) => [w]);
  const per = Math.ceil(words.length / 3);
  const out: string[][] = [];
  for (let i = 0; i < words.length; i += per) out.push(words.slice(i, i + per));
  return out;
};

export const KineticType: React.FC<KineticTypeProps> = ({
  text,
  preset = 'pop-words',
  highlight,
  swap,
  size = 'display',
  align = 'center',
  accent = 'primary',
  width = DEFAULT_WIDTH,
  height = DEFAULT_HEIGHT,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const fontSize = theme.fontSizes[size];
  const accentC = theme.colors[accent];
  const centered = align === 'center';

  const lines = toLines(text, preset === 'slide-stack');
  const words: Word[] = [];
  lines.forEach((l, li) => l.forEach((w) => words.push({ text: w, line: li, index: words.length })));
  const flat = words.map((w) => w.text);
  const hl = findPhrase(flat, highlight);
  const isHl = (i: number): boolean => hl !== null && i >= hl[0] && i < hl[1];
  const colorOf = (i: number): string => (isHl(i) ? accentC : theme.colors.text);

  const base: React.CSSProperties = {
    fontFamily: theme.fonts.heading,
    fontSize,
    fontWeight: theme.fontWeights.bold,
    lineHeight: theme.lineHeights.tight,
    letterSpacing: theme.letterSpacing.tight,
    color: theme.colors.text,
    textAlign: centered ? 'center' : 'left',
  };

  /** Render lines with a per-word renderer (keeps line breaks and spaces). */
  const byWord = (render: (w: Word) => React.ReactNode, lineStyle?: (li: number) => React.CSSProperties): React.ReactNode =>
    lines.map((_, li) => (
      <div key={li} style={lineStyle?.(li)}>
        {words
          .filter((w) => w.line === li)
          .map((w, k) => (
            <React.Fragment key={w.index}>
              {k > 0 ? ' ' : null}
              {render(w)}
            </React.Fragment>
          ))}
      </div>
    ));

  let body: React.ReactNode;
  let blockTransform: string | undefined;

  switch (preset) {
    case 'pop-words': {
      body = byWord((w) => {
        const p = progressAt(frame, fps, startFrame + w.index * 4, 'bouncy');
        return (
          <span
            style={{
              display: 'inline-block',
              color: colorOf(w.index),
              opacity: Math.min(1, p * 3),
              transform: `translateY(${(1 - p) * fontSize * 0.25}px) scale(${0.25 + 0.75 * p})`,
            }}
          >
            {w.text}
          </span>
        );
      });
      break;
    }
    case 'slide-stack': {
      body = lines.map((_l, li) => {
        const p = progressAt(frame, fps, startFrame + li * 6, 'snappy');
        const from = li % 2 === 0 ? -1 : 1;
        const bar = easeAt(frame, startFrame + li * 6 + 4, 12);
        const lineWords = words.filter((w) => w.line === li);
        return (
          <div key={li} style={{ overflow: 'hidden', padding: `0 ${fontSize * 0.08}px ${fontSize * 0.06}px` }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: fontSize * 0.18, transform: `translateX(${(1 - p) * from * 110}%)` }}>
              {!centered && (
                <span
                  style={{
                    display: 'inline-block',
                    width: fontSize * 0.12,
                    height: fontSize * 0.8,
                    borderRadius: theme.radius / 2,
                    backgroundColor: li % 2 === 0 ? accentC : theme.colors.border,
                    transform: `scaleY(${bar})`,
                  }}
                />
              )}
              <span>
                {lineWords.map((w, k) => (
                  <React.Fragment key={w.index}>
                    {k > 0 ? ' ' : null}
                    <span style={{ color: colorOf(w.index) }}>{w.text}</span>
                  </React.Fragment>
                ))}
              </span>
            </div>
          </div>
        );
      });
      break;
    }
    case 'scale-punch': {
      const gap = 7;
      let shake = 0;
      words.forEach((w) => {
        const since = frame - (startFrame + w.index * gap + 5);
        if (since > 0 && since < 10) shake += Math.sin(since * 2.6) * (10 - since) * 0.9;
      });
      blockTransform = `translate(${shake}px, ${shake * 0.4}px)`;
      body = byWord((w) => {
        const s = startFrame + w.index * gap;
        const p = progressAt(frame, fps, s, 'snappy');
        const o = linearAt(frame, s, 4);
        return (
          <span
            style={{
              display: 'inline-block',
              color: colorOf(w.index),
              opacity: o,
              transform: `scale(${1 + (1 - p) * 1.8})`,
              filter: p < 0.98 ? `blur(${((1 - p) * 10).toFixed(1)}px)` : undefined,
            }}
          >
            {w.text}
          </span>
        );
      });
      break;
    }
    case 'typewriter-bold': {
      const total = words.reduce((n, w) => n + w.text.length + 1, 0);
      const rate = Math.min(1.6, 40 / Math.max(1, total));
      const typed = Math.max(0, Math.floor((frame - startFrame) / rate));
      const done = typed >= total;
      const blinkOn = !done || Math.floor((frame - startFrame) / 12) % 2 === 0;
      let c = 0;
      const cursor = (
        <span style={{ position: 'relative', display: 'inline-block', width: 0 }}>
          <span
            style={{
              position: 'absolute',
              left: fontSize * 0.04,
              top: -fontSize * 0.82,
              width: fontSize * 0.1,
              height: fontSize * 0.95,
              backgroundColor: accentC,
              opacity: blinkOn && frame >= startFrame ? 1 : 0,
            }}
          />
        </span>
      );
      // Index of the last character already typed (separators between words are skipped).
      let lastTyped = -1;
      {
        let k = 0;
        for (const w of words) {
          for (let ci = 0; ci < w.text.length; ci++) if (k + ci < typed) lastTyped = k + ci;
          k += w.text.length + 1;
        }
      }
      body = byWord((w) => {
        const start = c;
        c += w.text.length + 1;
        return (
          <span style={{ whiteSpace: 'nowrap' }}>
            {Array.from(w.text).map((ch, ci) => {
              const idx = start + ci;
              const shown = idx < typed;
              const place = idx === lastTyped;
              const before = lastTyped < 0 && idx === 0;
              const justTyped = shown && typed - idx <= 2 && !done;
              return (
                <React.Fragment key={ci}>
                  {before && cursor}
                  <span style={{ opacity: shown ? 1 : 0, color: justTyped ? accentC : colorOf(w.index) }}>{ch}</span>
                  {place && cursor}
                </React.Fragment>
              );
            })}
          </span>
        );
      });
      break;
    }
    case 'split-reveal': {
      const p = progressAt(frame, fps, startFrame, 'snappy');
      // A quick accent slash at the seam while the halves are still apart.
      const seam = easeAt(frame, startFrame, 6) * (1 - easeAt(frame, startFrame + 6, 8));
      const plain = byWord((w) => <span style={{ color: colorOf(w.index) }}>{w.text}</span>);
      const half = (top: boolean): React.ReactNode => (
        <div
          style={{
            position: top ? 'relative' : 'absolute',
            inset: top ? undefined : 0,
            clipPath: top ? 'inset(-20% -5% 50% -5%)' : 'inset(50% -5% -20% -5%)',
            transform: `translateX(${(1 - p) * (top ? -1 : 1) * width * 0.6}px)`,
            opacity: Math.min(1, p * 2),
          }}
        >
          {plain}
        </div>
      );
      body = (
        <div style={{ position: 'relative' }}>
          {half(true)}
          {half(false)}
          <div
            style={{
              position: 'absolute',
              left: '-4%',
              right: '-4%',
              top: '50%',
              height: theme.strokeWidth,
              marginTop: -theme.strokeWidth / 2,
              backgroundColor: accentC,
              transform: `scaleX(${seam})`,
              opacity: seam,
            }}
          />
        </div>
      );
      break;
    }
    case 'wave': {
      let ci = 0;
      const allIn = startFrame + text.length * 1.2 + durations.enter;
      const waveAmp = easeAt(frame, allIn, 20) * fontSize * 0.045;
      body = byWord((w) => (
        <span style={{ whiteSpace: 'nowrap' }}>
          {Array.from(w.text).map((ch, k) => {
            const i = ci++;
            const s = startFrame + i * 1.2;
            const p = progressAt(frame, fps, s, 'bouncy');
            const y = (1 - p) * fontSize * 0.6 + Math.sin((frame - s) / 5 - i * 0.55) * waveAmp;
            return (
              <span key={k} style={{ display: 'inline-block', opacity: Math.min(1, p * 2.5), transform: `translateY(${y}px)`, color: colorOf(w.index) }}>
                {ch}
              </span>
            );
          })}
        </span>
      ));
      break;
    }
    case 'rotate-in': {
      body = byWord(
        (w) => {
          const p = progressAt(frame, fps, startFrame + w.index * 4, 'snappy');
          return (
            <span
              style={{
                display: 'inline-block',
                color: colorOf(w.index),
                opacity: Math.min(1, p * 2),
                transformOrigin: '50% 100%',
                transform: `perspective(${fontSize * 8}px) rotateX(${(1 - p) * -100}deg)`,
              }}
            >
              {w.text}
            </span>
          );
        },
      );
      break;
    }
    case 'highlight-swap': {
      const target = findPhrase(flat, swap?.word) ?? [Math.max(0, words.length - 1), words.length];
      const revealEnd = startFrame + wordRevealLength(words.length - (target[1] - target[0]) + 1);
      const swapAt = swap?.at ?? revealEnd + 24;
      const q = progressAt(frame, fps, swapAt, 'snappy');
      const hlBar = easeAt(frame, swapAt + 4, 12);
      const oldText = flat.slice(target[0], target[1]).join(' ');
      const newText = swap?.to ?? oldText;
      let slot = 0;
      body = lines.map((_, li) => {
        const lw = words.filter((w) => w.line === li);
        const parts: React.ReactNode[] = [];
        lw.forEach((w, k) => {
          if (w.index > target[0] && w.index < target[1]) return; // merged into the slot
          if (k > 0) parts.push(' ');
          const visualIndex = w.index <= target[0] ? w.index : w.index - (target[1] - target[0]) + 1;
          if (w.index === target[0]) {
            slot = visualIndex;
            const enter = wordStyle(frame, fps, startFrame + slot * 3, fontSize * 0.35);
            parts.push(
              <span key={w.index} style={{ ...enter, position: 'relative' }}>
                {/* highlight bar behind the new word */}
                <span
                  style={{
                    position: 'absolute',
                    left: -fontSize * 0.08,
                    right: -fontSize * 0.08,
                    top: '12%',
                    bottom: '4%',
                    borderRadius: theme.radius,
                    backgroundColor: accentC,
                    opacity: 0.22,
                    transform: `scaleX(${hlBar})`,
                    transformOrigin: 'left center',
                  }}
                />
                <span style={{ display: 'inline-grid', justifyItems: 'start', overflow: 'hidden', verticalAlign: 'bottom', paddingBottom: fontSize * 0.08 }}>
                  <span style={{ gridArea: '1 / 1', transform: `translateY(${-q * 110}%)`, opacity: 1 - q, color: theme.colors.textMuted }}>
                    {oldText}
                  </span>
                  <span style={{ gridArea: '1 / 1', transform: `translateY(${(1 - q) * 110}%)`, color: accentC }}>{newText}</span>
                </span>
              </span>,
            );
          } else {
            parts.push(
              <span key={w.index} style={{ ...wordStyle(frame, fps, startFrame + visualIndex * 3, fontSize * 0.35), color: colorOf(w.index) }}>
                {w.text}
              </span>,
            );
          }
        });
        return <div key={li}>{parts}</div>;
      });
      break;
    }
  }

  return (
    <div
      style={{
        width,
        height,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: centered ? 'center' : 'flex-start',
        ...exitStyle(exit),
      }}
    >
      <div style={{ ...base, maxWidth: width, transform: blockTransform }}>{body}</div>
    </div>
  );
};

export default KineticType;
