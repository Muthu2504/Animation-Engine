import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { entranceStyle, lifecycle, linearAt, progressAt, staggerStart, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon } from '../shared/Icon';
import { Caret, cardStyle, TYPE_SPEED, typedChars, typeFrames, withAlpha } from './uiKit';

export const manifest: ComponentManifest = {
  name: 'search-bar',
  group: 'ui',
  oneLine: 'A search box with the query typing in, then result rows dropping in',
  useWhen: 'showing a search, a lookup, a question typed into a tool, or what happens when you search',
  notIf: 'a command typed into a console → terminal; a whole app screen → device-frame',
  slots: ['query', 'results[{title, subtitle?, icon?}]? (0–5)', 'placeholder?'],
  options: { highlight: ['none', 'one-result'], icon: ['search', 'any lucide icon'] },
  stagings: ['all-at-once', 'build-up', 'zoom-into'],
  cost: 2,
  recall: false,
};

export interface SearchResult {
  title: string;
  subtitle?: string;
  icon?: string;
}

export interface SearchBarProps extends LifecycleProps {
  query: string;
  results?: SearchResult[];
  placeholder?: string;
  width?: number;
  icon?: string;
  /** Index of a result to highlight once the rows have landed. */
  highlightIndex?: number;
  charsPerFrame?: number;
}

/** Frames after startFrame when typing begins. */
const TYPE_DELAY = 18;
/** Pause between the last keystroke and the first result. */
const SEARCH_PAUSE = 12;

/** Frame (relative to startFrame) when the first result row appears. */
export const searchResultsFrame = (query: string, charsPerFrame: number = TYPE_SPEED): number =>
  TYPE_DELAY + typeFrames(query, charsPerFrame) + SEARCH_PAUSE;

export const SearchBar: React.FC<SearchBarProps> = ({
  query,
  results = [],
  placeholder = 'Search…',
  width = 880,
  icon = 'search',
  highlightIndex,
  charsPerFrame = TYPE_SPEED,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame }, 'snappy');

  const typeStart = startFrame + TYPE_DELAY;
  const chars = typedChars(frame, typeStart, query, charsPerFrame);
  const typedDone = typeStart + typeFrames(query, charsPerFrame);
  const resultsStart = startFrame + searchResultsFrame(query, charsPerFrame);
  const searching = frame >= typedDone && frame < resultsStart;
  const focus = linearAt(frame, typeStart - 6, 6);
  const submit = frame >= typedDone ? Math.sin(linearAt(frame, typedDone, 10) * Math.PI) : 0;
  const barH = theme.space(11);
  const sw = theme.strokeWidth;
  const rowStagger = 6;
  const highlightAt = resultsStart + results.length * rowStagger + 14;

  return (
    <div style={{ width, display: 'flex', flexDirection: 'column', gap: theme.space(2.5), ...entranceStyle('rise', enter, exit) }}>
      <div
        style={{
          height: barH,
          boxSizing: 'border-box',
          borderRadius: barH / 2,
          backgroundColor: theme.colors.surface,
          border: `${sw}px solid ${focus > 0 ? theme.colors.primary : theme.colors.border}`,
          boxShadow: `0 0 0 ${sw * 2 * focus + submit * sw * 2}px ${withAlpha(theme.colors.primary, 0.22)}, ${theme.shadows.card}`,
          display: 'flex',
          alignItems: 'center',
          gap: theme.space(2.5),
          padding: `0 ${theme.space(4)}px`,
          transform: `scale(${1 + submit * 0.012})`,
        }}
      >
        <div style={{ display: 'flex', transform: searching ? `rotate(${(frame - typedDone) * 30}deg)` : undefined }}>
          <Icon name={searching ? 'loader-circle' : icon} size={theme.space(4.5)} color={focus > 0 ? theme.colors.primary : theme.colors.textMuted} />
        </div>
        <div
          style={{
            flex: 1,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            fontFamily: theme.fonts.body,
            fontSize: theme.fontSizes.body,
            fontWeight: theme.fontWeights.medium,
            color: chars > 0 ? theme.colors.text : theme.colors.textMuted,
            lineHeight: theme.lineHeights.normal,
          }}
        >
          {chars > 0 ? query.slice(0, chars) : focus > 0 ? '' : placeholder}
          {focus > 0 && frame < resultsStart && <Caret frame={frame - typeStart} steady={chars > 0 && chars < query.length} />}
          {chars === 0 && focus > 0 && <span style={{ marginLeft: theme.space(1) }}>{placeholder}</span>}
        </div>
        <div
          style={{
            fontFamily: theme.fonts.mono,
            fontSize: theme.fontSizes.caption,
            color: theme.colors.textMuted,
            border: `${sw / 2}px solid ${theme.colors.border}`,
            borderRadius: theme.radius / 2,
            padding: `${theme.space(0.5)}px ${theme.space(1.5)}px`,
            backgroundColor: withAlpha(theme.colors.primary, submit * 0.3),
          }}
        >
          Enter
        </div>
      </div>

      {results.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space(1.5) }}>
          {results.map((r, i) => {
            const at = staggerStart(resultsStart, i, rowStagger);
            const p = progressAt(frame, fps, at, 'snappy');
            const hl = highlightIndex === i ? progressAt(frame, fps, highlightAt, 'snappy') : 0;
            const iconBox = theme.space(7);
            return (
              <div
                key={i}
                style={{
                  ...cardStyle,
                  display: 'flex',
                  alignItems: 'center',
                  gap: theme.space(2.5),
                  padding: `${theme.space(2)}px ${theme.space(3)}px`,
                  opacity: Math.min(1, p * 1.5),
                  transform: `translateY(${-(1 - p) * 36}px) scale(${1 + hl * 0.02})`,
                  boxShadow: `inset 0 0 0 ${sw * hl}px ${theme.colors.primary}, ${theme.shadows.card}`,
                }}
              >
                <div
                  style={{
                    width: iconBox,
                    height: iconBox,
                    flexShrink: 0,
                    borderRadius: theme.radius,
                    backgroundColor: withAlpha(hl > 0.5 ? theme.colors.primary : theme.colors.textMuted, 0.14),
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon name={r.icon ?? 'file-text'} size={iconBox * 0.52} color={hl > 0.5 ? theme.colors.primary : theme.colors.textMuted} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      color: theme.colors.text,
                      fontFamily: theme.fonts.heading,
                      fontSize: theme.fontSizes.label,
                      fontWeight: theme.fontWeights.semibold,
                      lineHeight: theme.lineHeights.snug,
                    }}
                  >
                    {r.title}
                  </div>
                  {r.subtitle && (
                    <div
                      style={{
                        color: theme.colors.textMuted,
                        fontFamily: theme.fonts.body,
                        fontSize: theme.fontSizes.caption,
                        lineHeight: theme.lineHeights.snug,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {r.subtitle}
                    </div>
                  )}
                </div>
                <div style={{ opacity: hl }}>
                  <Icon name="arrow-up-right" size={theme.space(4)} color={theme.colors.primary} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SearchBar;
