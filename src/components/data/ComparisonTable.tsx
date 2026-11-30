import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, lifecycle, progressAt, staggerStart, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon } from '../shared/Icon';
import { tabularNums, withAlpha } from './numbers';

export const manifest: ComponentManifest = {
  name: 'comparison-table',
  group: 'data',
  oneLine: 'Options in columns, features in rows, filled row by row',
  useWhen: 'comparing 2–4 options across a few features',
  notIf: 'only two sides with free text → pros-cons; one measure across options → bar-chart',
  slots: ['columns[] (2–4)', 'rows[{label, cells[text | number | true | false]}] (2–7)', 'highlightColumn?', 'highlightRow?', 'keyRow?'],
  options: { emphasis: ['highlight-column', 'highlight-row'], cells: ['text', 'check-x'] },
  stagings: ['all-at-once', 'build-up', 'focus-and-fade'],
  cost: '3 (+1 per row over 4)',
  recall: true,
};

export type TableCell = string | number | boolean;

export interface ComparisonRow {
  label: string;
  cells: TableCell[];
}

export interface ComparisonTableProps extends LifecycleProps {
  columns: string[];
  rows: ComparisonRow[];
  width: number;
  /** Column (0-based, among `columns`) to emphasize, e.g. the recommended option. */
  highlightColumn?: number;
  /** Row (0-based) to emphasize. */
  highlightRow?: number;
  /** The row that matters most: after it fills in, it flips to the text colour (white on black). */
  keyRow?: number;
  /** Small tag above the highlighted column, e.g. "Best". */
  highlightTag?: string;
  staggerFrames?: number;
}

export const ComparisonTable: React.FC<ComparisonTableProps> = ({
  columns,
  rows,
  width,
  highlightColumn,
  highlightRow,
  keyRow,
  highlightTag,
  staggerFrames = 7,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame });

  const pad = theme.space(4);
  const innerW = width - pad * 2;
  const labelColW = innerW * (columns.length <= 2 ? 0.4 : 0.34);
  const colW = (innerW - labelColW) / Math.max(1, columns.length);
  const headerH = theme.space(12);
  const rowH = theme.space(11);
  const tableH = headerH + rowH * rows.length;
  const iconSize = theme.fontSizes.h3;

  const headerP = progressAt(frame, fps, startFrame + 4, 'snappy');
  const rowsStart = startFrame + 12;
  const lastRowStart = staggerStart(rowsStart, rows.length - 1, staggerFrames);
  const colP = highlightColumn === undefined ? 0 : progressAt(frame, fps, lastRowStart + 10, 'snappy');
  const hlColX = highlightColumn === undefined ? 0 : pad + labelColW + highlightColumn * colW;

  const renderCell = (cell: TableCell, emphasized: boolean, p: number, inverse = false): React.ReactNode => {
    if (typeof cell === 'boolean') {
      const color = cell ? theme.colors.positive : theme.colors.negative;
      return (
        <div
          style={{
            width: iconSize * 1.4,
            height: iconSize * 1.4,
            borderRadius: theme.radius,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: withAlpha(color, 0.14),
            transform: `scale(${p})`,
          }}
        >
          <Icon name={cell ? 'check' : 'x'} size={iconSize} color={color} />
        </div>
      );
    }
    return (
      <span
        style={{
          color: inverse ? theme.colors.background : emphasized ? theme.colors.text : theme.colors.textMuted,
          fontSize: theme.fontSizes.body,
          fontWeight: emphasized ? theme.fontWeights.bold : theme.fontWeights.medium,
          ...tabularNums,
        }}
      >
        {typeof cell === 'number' ? cell.toLocaleString('en-US') : cell}
      </span>
    );
  };

  return (
    <div
      style={{
        position: 'relative',
        width,
        boxSizing: 'border-box',
        padding: `${theme.space(2)}px ${pad}px`,
        borderRadius: theme.radius,
        backgroundColor: theme.colors.surface,
        boxShadow: theme.shadows.card,
        fontFamily: theme.fonts.body,
        opacity: Math.min(1, enter * 1.5) * (1 - exit),
        transform: `translateY(${(1 - enter) * 30 + exit * 12}px)`,
      }}
    >
      {/* Highlighted column band, grows top → bottom once all rows are in */}
      {highlightColumn !== undefined && (
        <div
          style={{
            position: 'absolute',
            left: hlColX,
            top: -theme.space(2),
            width: colW,
            height: (tableH + theme.space(6)) * Math.min(1, colP),
            borderRadius: theme.radius,
            backgroundColor: withAlpha(theme.colors.primary, 0.12),
            boxShadow: `inset 0 0 0 ${theme.strokeWidth}px ${theme.colors.primary}`,
            opacity: Math.min(1, colP * 2),
          }}
        />
      )}
      {highlightColumn !== undefined && highlightTag && (
        <div
          style={{
            position: 'absolute',
            left: hlColX + colW / 2,
            top: -theme.space(2),
            transform: `translate(-50%, -50%) scale(${progressAt(frame, fps, lastRowStart + 18, 'bouncy')})`,
            padding: `${theme.space(0.5)}px ${theme.space(2)}px`,
            borderRadius: theme.radius,
            backgroundColor: theme.colors.primary,
            color: theme.colors.onAccent,
            fontSize: theme.fontSizes.caption,
            fontWeight: theme.fontWeights.bold,
            letterSpacing: theme.letterSpacing.wide,
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
          }}
        >
          {highlightTag}
        </div>
      )}

      {/* Header */}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          height: headerH,
          alignItems: 'center',
          opacity: headerP,
          transform: `translateY(${(1 - headerP) * -16}px)`,
          borderBottom: `${theme.strokeWidth / 2}px solid ${theme.colors.border}`,
        }}
      >
        <div style={{ width: labelColW }} />
        {columns.map((c, ci) => {
          const hl = ci === highlightColumn;
          return (
            <div
              key={`${c}-${ci}`}
              style={{
                width: colW,
                textAlign: 'center',
                color: hl ? theme.colors.primary : theme.colors.text,
                fontFamily: theme.fonts.heading,
                fontSize: theme.fontSizes.body,
                fontWeight: theme.fontWeights.bold,
              }}
            >
              {c}
            </div>
          );
        })}
      </div>

      {/* Rows */}
      {rows.map((r, ri) => {
        const start = staggerStart(rowsStart, ri, staggerFrames);
        const p = progressAt(frame, fps, start, 'snappy');
        const hlRow = ri === highlightRow;
        const isKey = ri === keyRow;
        const flip = isKey ? easeAt(frame, start + 22, 10) : 0;
        const inv = flip > 0.5;
        return (
          <div
            key={`${r.label}-${ri}`}
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              height: rowH,
              opacity: Math.min(1, p * 1.5),
              transform: `translateX(${(1 - p) * -40}px)`,
              borderBottom: ri < rows.length - 1 ? `${theme.strokeWidth / 2}px solid ${withAlpha(theme.colors.border, 0.6)}` : undefined,
            }}
          >
            {hlRow && (
              <div
                style={{
                  position: 'absolute',
                  left: -pad,
                  right: -pad,
                  top: 0,
                  bottom: 0,
                  backgroundColor: withAlpha(theme.colors.secondary, 0.1),
                  borderLeft: `${theme.strokeWidth * 1.5}px solid ${theme.colors.secondary}`,
                }}
              />
            )}
            {isKey && (
              <div style={{ position: 'absolute', left: -pad, right: -pad, top: 0, bottom: 0, backgroundColor: theme.colors.text, borderRadius: theme.radius / 2, opacity: flip }} />
            )}
            <div
              style={{
                position: 'relative',
                width: labelColW,
                color: inv ? theme.colors.background : theme.colors.text,
                fontSize: theme.fontSizes.body,
                fontWeight: hlRow ? theme.fontWeights.bold : theme.fontWeights.semibold,
              }}
            >
              {r.label}
            </div>
            {columns.map((_, ci) => {
              const cell = r.cells[ci];
              const cellP = progressAt(frame, fps, start + 3 + ci * 2, 'bouncy');
              return (
                <div
                  key={ci}
                  style={{ position: 'relative', width: colW, display: 'flex', justifyContent: 'center', alignItems: 'center' }}
                >
                  {cell === undefined ? null : renderCell(cell, ci === highlightColumn || hlRow || isKey, cellP, inv)}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
};

export default ComparisonTable;
