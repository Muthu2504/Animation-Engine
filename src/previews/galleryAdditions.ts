/**
 * The compositions for everything built from the dev-team gallery gaps, grouped for the Studio sidebar.
 * Root.tsx pulls these ids out of their normal group folders and shows them together under
 * "0-New-From-Gallery". Source files for the components are in src/components/gallery-additions/.
 * When you add a new gallery component, add its preview ids to a section here.
 */
export interface GallerySection {
  /** Studio folder name (letters, numbers and hyphens only). */
  folder: string;
  ids: string[];
}

export const GALLERY_FOLDER = '0-New-From-Gallery';

export const gallerySections: GallerySection[] = [
  {
    folder: 'Diagrams',
    ids: [
      'compare', 'compare-side', 'compare-stacked', 'compare-diagonal',
      'flow-shape-converge', 'flow-shape-down', 'flow-shape-diverge', 'flow-shape-transform', 'flow-shape-equation',
      'sequence-diagram', 'architecture-diagram', 'state-machine', 'state-machine-down',
      'data-structure', 'data-structure-linked', 'data-structure-stack', 'data-structure-queue',
      'message-anatomy', 'message-anatomy-stacked', 'git-graph', 'algorithm-trace',
    ],
  },
  {
    folder: 'Text-and-Layout',
    ids: [
      'body', 'callout', 'title-scene', 'title-scene-left', 'title-scene-split',
      'code-scene-notes', 'code-scene-split', 'logo', 'card-grid', 'card-grid-feature', 'card-grid-strip',
    ],
  },
  {
    folder: 'Story-Verbs',
    ids: ['packet-send', 'packet-fail', 'packet-wait', 'packet-stream', 'visit-ring', 'status-mark', 'shake', 'set-text', 'clone', 'merge', 'carry', 'zoom-into'],
  },
  {
    folder: 'Extra-Layouts-of-Existing',
    ids: [
      'timeline-from-left', 'timeline-camera', 'timeline-filmstrip', 'timeline-vertical',
      'process-steps-grid', 'cycle-arc', 'flowchart-auto', 'comparison-table-key-row',
    ],
  },
];
