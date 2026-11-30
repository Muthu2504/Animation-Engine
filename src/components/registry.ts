/**
 * Every component's manifest in one list — the catalogue the LLM chooses from.
 */
import type { ComponentManifest } from './manifest';
import { textManifests } from './text';
import { dataManifests } from './data';
import { visualManifests } from './visual';
import { figuresManifests } from './figures';
import { relationsManifests } from './relations';
import { focusManifests } from './focus';
import { layoutManifests } from './layout';
import { diagramsManifests } from './diagrams';
import { uiManifests } from './ui';
import { cameraManifests } from './camera';

export const registry: ComponentManifest[] = [
  ...textManifests,
  ...dataManifests,
  ...visualManifests,
  ...figuresManifests,
  ...relationsManifests,
  ...focusManifests,
  ...layoutManifests,
  ...diagramsManifests,
  ...uiManifests,
  ...cameraManifests,
];

export const findComponent = (name: string): ComponentManifest | undefined =>
  registry.find((m) => m.name === name);
