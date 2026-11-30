/**
 * Self-description every component ships with. This is what the LLM reads to
 * choose and fill a component — keep every string short and in words the
 * model already knows.
 */
export type ComponentGroup = 'text' | 'data' | 'visual' | 'relation' | 'focus' | 'fx' | 'layout' | 'diagram' | 'ui' | 'camera';

export type Staging =
  | 'all-at-once'
  | 'build-up'
  | 'focus-and-fade'
  | 'card-deck'
  | 'carousel'
  | 'hero-fullbleed'
  | 'zoom-into'
  | 'big-type'
  | 'split-reveal';

export interface ComponentManifest {
  /** kebab-case semantic name, e.g. "stat-counter" */
  name: string;
  group: ComponentGroup;
  /** One line: what it is. */
  oneLine: string;
  /** When the LLM should pick it. */
  useWhen: string;
  /** When NOT to pick it, and what to use instead. */
  notIf?: string;
  /** Content slots the LLM fills. `?` marks optional. */
  slots: string[];
  /** Variation options and their allowed values. */
  options?: Record<string, readonly string[]>;
  /** Stagings this component works well in. */
  stagings?: Staging[];
  /** Cost points (see docs/explainer-component-inventory.md §3). */
  cost: number | string;
  /** Can it be stored and recalled later in the video? */
  recall: boolean;
}
