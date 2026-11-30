import React from 'react';
import { Composition, Folder } from 'remotion';
import { z } from 'zod';
import './theme/fonts';
import { DEFAULT_THEME, theme } from './theme/theme';
import { themeNameList, themeNames, themes, type ThemeName } from './theme/themes';
import { withTheme } from './theme/ThemeScope';
import type { PreviewEntry } from './previews/PreviewStage';
import { textPreviews } from './previews/text';
import { dataPreviews } from './previews/data';
import { visualPreviews } from './previews/visual';
import { figuresPreviews } from './previews/figures';
import { relationsPreviews } from './previews/relations';
import { focusPreviews } from './previews/focus';
import { layoutPreviews } from './previews/layout';
import { diagramsPreviews } from './previews/diagrams';
import { uiPreviews } from './previews/ui';
import { cameraPreviews } from './previews/camera';
import { themesPreviews } from './previews/themes';
import { videoPreviews } from './previews/videos';
import { motionSetPreviews } from './previews/motionSets';
import { ComparisonComposition, comparisonMetadata, comparisonSchema } from './compositions/Comparison';
import { GALLERY_FOLDER, gallerySections } from './previews/galleryAdditions';

const { width, height, fps } = theme.video;

/** Every composition takes a `theme` prop — change it in the Studio's Props panel to restyle the whole preview. */
const baseSchema = z.object({ theme: z.enum(themeNameList) });

/** Themes offered everywhere. Timeline-only themes are added per preview (see PreviewEntry.themes). */
const everywhere: ThemeName[] = themeNames.filter((name) => themes[name].scope === 'all');

const schemas = new Map<string, typeof baseSchema>();
/** One dropdown schema per distinct list of allowed themes. */
const schemaFor = (allowed: ThemeName[]): typeof baseSchema => {
  const key = allowed.join(',');
  let schema = schemas.get(key);
  if (!schema) {
    schema = z.object({ theme: z.enum(allowed as [ThemeName, ...ThemeName[]]) }) as typeof baseSchema;
    schemas.set(key, schema);
  }
  return schema;
};

const groups: { folder: string; entries: PreviewEntry[] }[] = [
  { folder: 'A-Text', entries: textPreviews },
  { folder: 'B-Numbers-and-Data', entries: dataPreviews },
  { folder: 'C-Visual-Subjects', entries: visualPreviews },
  { folder: 'C2-Figures-and-Maps', entries: figuresPreviews },
  { folder: 'D-Relationships', entries: relationsPreviews },
  { folder: 'E-Focus-and-FX', entries: focusPreviews },
  { folder: 'F-Backgrounds-and-Containers', entries: layoutPreviews },
  { folder: 'G-Diagrams', entries: diagramsPreviews },
  { folder: 'H-UI-and-Social', entries: uiPreviews },
  { folder: 'I-Camera-and-Motion', entries: cameraPreviews },
  { folder: 'J-Themes', entries: themesPreviews },
  { folder: 'K-Videos', entries: videoPreviews },
  { folder: 'L-Motion-Sets', entries: motionSetPreviews },
];

// Everything built from the dev-team gallery gaps is shown together, first, under one folder.
const galleryIds = new Set(gallerySections.flatMap((s) => s.ids));
const byId = new Map(groups.flatMap((g) => g.entries).map((e) => [e.id, e] as const));
const gallery = gallerySections.map(({ folder, ids }) => ({
  folder,
  items: ids.flatMap((id) => {
    const entry = byId.get(id);
    return entry ? [{ entry, Component: withTheme(entry.component) }] : [];
  }),
}));

// Wrap each preview once (at load) so its identity is stable across re-renders.
const folders = groups.map(({ folder, entries }) => ({
  folder,
  items: entries.filter((entry) => !galleryIds.has(entry.id)).map((entry) => ({ entry, Component: withTheme(entry.component) })),
}));

const renderItems = (items: { entry: PreviewEntry; Component: ReturnType<typeof withTheme> }[]): React.ReactNode =>
  items.map(({ entry, Component }) => (
    <Composition
      key={entry.id}
      id={entry.id}
      component={Component}
      schema={schemaFor(entry.themes ?? everywhere)}
      defaultProps={{ theme: entry.theme ?? DEFAULT_THEME }}
      durationInFrames={entry.durationInFrames}
      fps={fps}
      width={width}
      height={height}
    />
  ));

export const RemotionRoot: React.FC = () => (
  <>
    {/* Comparison — explicit compositions so the Props panel can edit and save them. */}
    <Folder name="Comparison">
      <Composition
        id="comparison-split"
        component={ComparisonComposition}
        schema={comparisonSchema}
        calculateMetadata={comparisonMetadata}
        durationInFrames={420}
        fps={fps}
        width={width}
        height={height}
        defaultProps={{
          theme: 'daylight-clean',
          variant: 'split',
          kicker: 'Before vs after',
          heading: 'Manual reports vs automated reports',
          leftName: 'Manual',
          rightName: 'Automated',
          pace: 'normal',
          rows: [
            { left: '3 days to build', right: 'Ready in 5 minutes', icon: 'clock' },
            { left: 'Copy-paste errors', right: 'Checked on every sync', icon: 'shield-check' },
            { left: 'Stale by Monday', right: 'Live, every hour', icon: 'chart-line' },
            { left: 'One person knows how', right: 'Anyone can share it', icon: 'users' },
          ],
        }}
      />
      <Composition
        id="comparison-columns"
        component={ComparisonComposition}
        schema={comparisonSchema}
        calculateMetadata={comparisonMetadata}
        durationInFrames={420}
        fps={fps}
        width={width}
        height={height}
        defaultProps={{
          theme: 'daylight-clean',
          variant: 'columns',
          kicker: 'Before vs after',
          heading: 'Manual reports vs automated reports',
          leftName: 'Manual',
          rightName: 'Automated',
          pace: 'normal',
          rows: [
            { left: '3 days to build', right: 'Ready in 5 minutes', icon: 'clock' },
            { left: 'Copy-paste errors', right: 'Checked on every sync', icon: 'shield-check' },
            { left: 'Stale by Monday', right: 'Live, every hour', icon: 'chart-line' },
            { left: 'One person knows how', right: 'Anyone can share it', icon: 'users' },
          ],
        }}
      />
      <Composition
        id="comparison-balance"
        component={ComparisonComposition}
        schema={comparisonSchema}
        calculateMetadata={comparisonMetadata}
        durationInFrames={420}
        fps={fps}
        width={width}
        height={height}
        defaultProps={{
          theme: 'daylight-clean',
          variant: 'balance',
          kicker: 'Before vs after',
          heading: 'Manual reports vs automated reports',
          leftName: 'Manual',
          rightName: 'Automated',
          pace: 'normal',
          rows: [
            { left: '3 days to build', right: 'Ready in 5 minutes', icon: 'clock' },
            { left: 'Copy-paste errors', right: 'Checked on every sync', icon: 'shield-check' },
            { left: 'Stale by Monday', right: 'Live, every hour', icon: 'chart-line' },
            { left: 'One person knows how', right: 'Anyone can share it', icon: 'users' },
          ],
        }}
      />
      <Composition
        id="comparison-flip"
        component={ComparisonComposition}
        schema={comparisonSchema}
        calculateMetadata={comparisonMetadata}
        durationInFrames={420}
        fps={fps}
        width={width}
        height={height}
        defaultProps={{
          theme: 'daylight-clean',
          variant: 'flip',
          kicker: 'Before vs after',
          heading: 'Manual reports vs automated reports',
          leftName: 'Manual',
          rightName: 'Automated',
          pace: 'normal',
          rows: [
            { left: '3 days to build', right: 'Ready in 5 minutes', icon: 'clock' },
            { left: 'Copy-paste errors', right: 'Checked on every sync', icon: 'shield-check' },
            { left: 'Stale by Monday', right: 'Live, every hour', icon: 'chart-line' },
            { left: 'One person knows how', right: 'Anyone can share it', icon: 'users' },
          ],
        }}
      />
      <Composition
        id="comparison-versus"
        component={ComparisonComposition}
        schema={comparisonSchema}
        calculateMetadata={comparisonMetadata}
        durationInFrames={420}
        fps={fps}
        width={width}
        height={height}
        defaultProps={{
          theme: 'daylight-clean',
          variant: 'versus',
          kicker: 'Before vs after',
          heading: 'Manual reports vs automated reports',
          leftName: 'Manual',
          rightName: 'Automated',
          pace: 'normal',
          rows: [
            { left: '3 days to build', right: 'Ready in 5 minutes', icon: 'clock' },
            { left: 'Copy-paste errors', right: 'Checked on every sync', icon: 'shield-check' },
            { left: 'Stale by Monday', right: 'Live, every hour', icon: 'chart-line' },
            { left: 'One person knows how', right: 'Anyone can share it', icon: 'users' },
          ],
        }}
      />
    </Folder>
    <Folder name={GALLERY_FOLDER}>
      {gallery.map(({ folder, items }) => (
        <Folder key={folder} name={folder}>
          {renderItems(items)}
        </Folder>
      ))}
    </Folder>
    {folders.map(({ folder, items }) => (
      <Folder key={folder} name={folder}>
        {renderItems(items)}
      </Folder>
    ))}
  </>
);
