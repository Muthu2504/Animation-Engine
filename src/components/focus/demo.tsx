/**
 * Small demo layouts used only by the focus/FX previews, so each tool has
 * something to act on. Not part of the component library.
 */
import React from 'react';
import { theme, type GridRect } from '../../theme/theme';
import { Icon } from '../shared/Icon';
import { IconDisc, tileBox, toneOf } from '../gallery-additions/nodeKit';
import { mix, withAlpha } from '../diagrams/shared';

export interface DemoCard {
  icon: string;
  title: string;
  note: string;
}

export const DEMO_CARDS: DemoCard[] = [
  { icon: 'sun', title: 'Sunlight', note: 'Energy source' },
  { icon: 'droplet', title: 'Water', note: 'Pulled up from roots' },
  { icon: 'wind', title: 'CO₂', note: 'Taken from the air' },
  { icon: 'leaf', title: 'Chlorophyll', note: 'Captures the light' },
];

/** Card rectangles for a row of 4 cards (absolute, canvas coordinates). */
export const demoCardRects = (y = 330, height = 420): GridRect[] => theme.grid.columnsOf(4, y, height);

/** Centre of a card's icon. */
export const demoIconCenter = (rect: GridRect): { x: number; y: number } => ({
  x: rect.x + rect.width / 2,
  y: rect.y + theme.space(6) + 64,
});

export const DemoCardRow: React.FC<{ y?: number; height?: number; title?: string; cards?: DemoCard[] }> = ({
  y = 330,
  height = 420,
  title = 'What a plant needs to make food',
  cards = DEMO_CARDS,
}) => {
  const rects = demoCardRects(y, height);
  return (
    <>
      <div
        style={{
          position: 'absolute',
          left: theme.grid.marginX,
          top: y - theme.space(16),
          color: theme.colors.text,
          fontFamily: theme.fonts.heading,
          fontSize: theme.fontSizes.h2,
          fontWeight: theme.fontWeights.bold,
          letterSpacing: theme.letterSpacing.tight,
        }}
      >
        {title}
      </div>
      {rects.map((r, i) => {
        const c = cards[i % cards.length];
        const tone = toneOf(i);
        return (
          <div
            key={c.title}
            style={{
              ...tileBox(0, { tone, accent: tone, radius: theme.radius * 1.25 }),
              ...theme.grid.style(r),
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              paddingTop: theme.space(6),
              gap: theme.space(3),
            }}
          >
            <div style={{ position: 'absolute', right: -r.width * 0.2, top: -r.width * 0.25, width: r.width * 0.85, height: r.width * 0.85, borderRadius: '50%', background: `radial-gradient(circle, ${withAlpha(tone, 0.2)}, ${withAlpha(tone, 0)} 70%)` }} />
            <div style={{ position: 'absolute', left: theme.space(2), top: theme.space(1.5), color: withAlpha(tone, 0.85), fontFamily: theme.fonts.heading, fontSize: theme.fontSizes.caption, fontWeight: theme.fontWeights.bold, letterSpacing: theme.letterSpacing.wide }}>
              {String(i + 1).padStart(2, '0')}
            </div>
            <IconDisc icon={c.icon} size={128} tone={tone} style={{ boxShadow: `0 0 0 ${theme.space(1.5)}px ${withAlpha(tone, 0.14)}` }} />
            <div style={{ position: 'relative', color: theme.colors.text, fontFamily: theme.fonts.heading, fontSize: theme.fontSizes.h3, fontWeight: theme.fontWeights.bold }}>
              {c.title}
            </div>
            <div style={{ position: 'relative', color: mix(theme.colors.textMuted, tone, 0.25), fontSize: theme.fontSizes.label, textAlign: 'center', padding: `0 ${theme.space(3)}px` }}>
              {c.note}
            </div>
          </div>
        );
      })}
    </>
  );
};

/** Full-bleed demo scene for transitions. */
export const DemoScene: React.FC<{ kicker: string; title: string; icon: string; tone: 'background' | 'surface' | 'primary' | 'secondary' }> = ({
  kicker,
  title,
  icon,
  tone,
}) => {
  const onAccent = tone === 'primary' || tone === 'secondary';
  const fg = onAccent ? theme.colors.onAccent : theme.colors.text;
  const base = theme.colors[tone];
  const t1 = onAccent ? theme.colors.onAccent : theme.colors.primary;
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: base,
        backgroundImage: onAccent ? `linear-gradient(135deg, ${base}, ${mix(base, theme.colors.tertiary, 0.5)})` : `radial-gradient(circle at 78% 20%, ${withAlpha(theme.colors.primary, 0.16)}, ${withAlpha(theme.colors.primary, 0)} 55%), radial-gradient(circle at 12% 90%, ${withAlpha(theme.colors.tertiary, 0.14)}, ${withAlpha(theme.colors.tertiary, 0)} 50%)`,
        display: 'flex',
        alignItems: 'center',
        padding: `0 ${theme.grid.marginX + theme.space(8)}px`,
        gap: theme.space(8),
        fontFamily: theme.fonts.heading,
      }}
    >
      <div style={{ position: 'relative', width: 340, height: 340, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: `${theme.strokeWidth}px dashed ${withAlpha(t1, 0.45)}` }} />
        <div style={{ position: 'absolute', inset: 24, borderRadius: '50%', background: `radial-gradient(circle, ${withAlpha(t1, 0.22)}, ${withAlpha(t1, 0)} 70%)` }} />
        {onAccent ? (
          <div style={{ width: 280, height: 280, borderRadius: '50%', backgroundColor: 'rgba(255,255,255,0.22)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={icon} size={140} color={theme.colors.onAccent} />
          </div>
        ) : (
          <IconDisc icon={icon} size={280} tone={theme.colors.primary} strong />
        )}
      </div>
      <div>
        <div
          style={{
            display: 'inline-block',
            padding: `${theme.space(1)}px ${theme.space(2.5)}px`,
            borderRadius: 999,
            backgroundColor: onAccent ? 'rgba(255,255,255,0.22)' : withAlpha(theme.colors.primary, 0.12),
            color: onAccent ? fg : theme.colors.primary,
            fontSize: theme.fontSizes.label,
            fontWeight: theme.fontWeights.bold,
            letterSpacing: theme.letterSpacing.wide,
            textTransform: 'uppercase',
          }}
        >
          {kicker}
        </div>
        <div
          style={{
            color: fg,
            fontSize: theme.fontSizes.h1,
            fontWeight: theme.fontWeights.bold,
            letterSpacing: theme.letterSpacing.tight,
            lineHeight: theme.lineHeights.tight,
            marginTop: theme.space(3),
          }}
        >
          {title}
        </div>
      </div>
    </div>
  );
};

/** A leaf-cell close-up with fine detail, for the loupe. Width 1200 × height 640. */
export const DEMO_CELL_SIZE = { width: 1200, height: 640 };

export const DemoCellDiagram: React.FC = () => {
  const { width, height } = DEMO_CELL_SIZE;
  const cols = 5;
  const rows = 2;
  const gap = theme.space(3);
  const cw = (width - gap * (cols + 1)) / cols;
  const ch = (height - gap * (rows + 1) - 60) / rows;
  const cells: React.ReactNode[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = gap + c * (cw + gap);
      const y = gap + r * (ch + gap);
      const idx = r * cols + c;
      const dots: React.ReactNode[] = [];
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2 + idx;
        dots.push(
          <ellipse
            key={k}
            cx={x + cw / 2 + Math.cos(a) * cw * 0.3}
            cy={y + ch / 2 + Math.sin(a) * ch * 0.3}
            rx={9}
            ry={5}
            transform={`rotate(${(a * 180) / Math.PI} ${x + cw / 2 + Math.cos(a) * cw * 0.3} ${y + ch / 2 + Math.sin(a) * ch * 0.3})`}
            fill={theme.colors.positive}
            opacity={0.85}
          />,
        );
      }
      cells.push(
        <g key={idx}>
          <rect x={x} y={y} width={cw} height={ch} rx={theme.radius * 2} fill={theme.colors.surface} stroke={theme.colors.border} strokeWidth={theme.strokeWidth} />
          <circle cx={x + cw / 2} cy={y + ch / 2} r={14} fill={theme.colors.muted} />
          {dots}
        </g>,
      );
    }
  }
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: 'absolute', left: 0, top: 0 }}>
      {cells}
      <text x={width / 2} y={height - 18} textAnchor="middle" fill={theme.colors.textMuted} style={{ fontFamily: theme.fonts.body, fontSize: theme.fontSizes.label }}>
        Leaf tissue — each green speck is a chloroplast
      </text>
      {/* Fine print only legible through the loupe */}
      <text x={gap + cw / 2} y={gap + ch - 14} textAnchor="middle" fill={theme.colors.textMuted} style={{ fontFamily: theme.fonts.mono, fontSize: theme.fontSizes.caption / 2 }}>
        chloroplast ≈ 5 µm
      </text>
      <text x={gap + 3 * (cw + gap) + cw / 2} y={gap * 2 + ch * 2 - 14} textAnchor="middle" fill={theme.colors.textMuted} style={{ fontFamily: theme.fonts.mono, fontSize: theme.fontSizes.caption / 2 }}>
        nucleus
      </text>
    </svg>
  );
};
