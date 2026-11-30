import type React from 'react';
import { withTheme, type ThemedProps } from '../theme/ThemeScope';
import { registry } from '../components/registry';
import type { ComponentManifest } from '../components/manifest';
import type { PreviewEntry } from '../previews/PreviewStage';
import { HOLDS, type Hold } from './holds';
import type { SceneContent } from './story';
import { textPreviews } from '../previews/text';
import { dataPreviews } from '../previews/data';
import { visualPreviews } from '../previews/visual';
import { figuresPreviews } from '../previews/figures';
import { relationsPreviews } from '../previews/relations';
import { focusPreviews } from '../previews/focus';
import { layoutPreviews } from '../previews/layout';
import { diagramsPreviews } from '../previews/diagrams';
import { uiPreviews } from '../previews/ui';
import { cameraPreviews } from '../previews/camera';

export interface CatalogEntry {
  /** Preview id (kebab-case). Equals the component's semantic name, or `name-variant` for extra demos. */
  id: string;
  groupId: string;
  groupLabel: string;
  Comp: React.FC<ThemedProps>;
  frames: number;
  /** Where the entrance finishes and the exit begins, so a scene can stretch the steady middle. */
  hold?: Hold;
  /** The component's self-description, when the id matches a registered component. */
  meta?: ComponentManifest;
  /** Human title, e.g. "Bar chart horizontal". */
  title: string;
}

export const GROUPS: { id: string; label: string; entries: PreviewEntry[] }[] = [
  { id: 'text', label: 'Text', entries: textPreviews },
  { id: 'data', label: 'Numbers & data', entries: dataPreviews },
  { id: 'visual', label: 'Visual subjects', entries: visualPreviews },
  { id: 'figures', label: 'Figures & maps', entries: figuresPreviews },
  { id: 'relations', label: 'Relationships', entries: relationsPreviews },
  { id: 'focus', label: 'Focus & FX', entries: focusPreviews },
  { id: 'layout', label: 'Backgrounds & containers', entries: layoutPreviews },
  { id: 'diagrams', label: 'Diagrams', entries: diagramsPreviews },
  { id: 'ui', label: 'UI & social', entries: uiPreviews },
  { id: 'camera', label: 'Camera & motion', entries: cameraPreviews },
];

const byName = new Map(registry.map((m) => [m.name, m]));
const titleCase = (id: string): string => {
  const words = id.replace(/-/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

export const CATALOG: CatalogEntry[] = GROUPS.flatMap((g) =>
  g.entries.map((e) => ({
    id: e.id,
    groupId: g.id,
    groupLabel: g.label,
    Comp: withTheme(e.component),
    frames: HOLDS[e.component.name]?.end ?? e.durationInFrames,
    hold: HOLDS[e.component.name],
    meta: byName.get(e.id),
    title: titleCase(e.id),
  })),
);

export const findEntry = (id: string | null | undefined): CatalogEntry | undefined => CATALOG.find((c) => c.id === id);

export interface StoryScene {
  entryId: string | null;
  text: string;
  /** Seconds this scene lasts. Unset = worked out from the narration. */
  dur?: number;
  /** What the scene says. When the chosen component can draw it, the component shows this instead of its sample content. */
  content?: SceneContent;
}

export const MIN_SCENES = 5;
export const MAX_SCENES = 6;
