/** Previews for the three motion-set components: one composition per variant, using each set's default content. */
import React from 'react';
import { PreviewStage, type PreviewEntry } from './PreviewStage';
import type { ComponentManifest } from '../components/manifest';
import {
  InteractionKit, StatsMotion, StepsMotion, motionSetDuration,
  interactionKitManifest, statsMotionManifest, stepsMotionManifest,
} from '../components/gallery-additions/MotionSets';
import { ConnectorScene, CONNECTOR_VARIANTS, connectorSceneDuration, manifest as connectorSceneManifest } from '../components/gallery-additions/ConnectorScenes';
import { FocusScene, FOCUS_VARIANTS, focusSceneDuration, manifest as focusSceneManifest } from '../components/gallery-additions/FocusScenes';
import { INTERACTION_VARIANTS, STATS_VARIANTS, STEPS_VARIANTS } from '../components/gallery-additions/MotionSets.manifest';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const g = window as any;
type Content = { kicker: string; heading: string; items: Record<string, unknown>[] };

const make = (engine: 'stats' | 'steps' | 'interaction' | 'comparison', prefix: string, C: React.FC<any>, manifest: ComponentManifest, variants: readonly string[], d: Content): PreviewEntry[] => // eslint-disable-line @typescript-eslint/no-explicit-any
  variants.map((variant) => {
    const Preview: React.FC = () => (
      <PreviewStage manifest={manifest} bare>
        <C variant={variant} items={d.items} kicker={d.kicker} heading={d.heading} />
      </PreviewStage>
    );
    return { id: `${prefix}-${variant}`, component: Preview, durationInFrames: motionSetDuration(engine, variant, d.items.length) };
  });

const CONNECTOR_ITEMS = [
  { title: 'Mobile app', detail: 'Login request', icon: 'smartphone' },
  { title: 'API gateway', detail: 'Token check', icon: 'server' },
  { title: 'Auth service', detail: 'User lookup', icon: 'shield-check' },
  { title: 'Database', detail: 'Profile', icon: 'database' },
  { title: 'Notifications', detail: 'Welcome push', icon: 'bell' },
];
const connectorPreviews: PreviewEntry[] = CONNECTOR_VARIANTS.map((variant) => {
  const Preview: React.FC = () => (
    <PreviewStage manifest={connectorSceneManifest} bare>
      <ConnectorScene variant={variant} items={CONNECTOR_ITEMS} kicker="How it works" heading="What happens when you log in" centerLabel="Sign-in loop" />
    </PreviewStage>
  );
  return { id: `connector-scene-${variant}`, component: Preview, durationInFrames: connectorSceneDuration(variant, CONNECTOR_ITEMS.length) };
});

const FOCUS_ITEMS = [
  { title: 'Sunlight', detail: 'is the energy source', icon: 'sun' },
  { title: 'Water', detail: 'is pulled up from the roots', icon: 'droplet' },
  { title: 'CO₂', detail: 'is taken from the air', icon: 'wind' },
  { title: 'Chlorophyll', detail: 'captures the light', icon: 'leaf' },
];
const focusPreviews: PreviewEntry[] = FOCUS_VARIANTS.map((variant) => {
  const Preview: React.FC = () => (
    <PreviewStage manifest={focusSceneManifest} bare>
      <FocusScene variant={variant} items={FOCUS_ITEMS} heading="What a plant needs to make food" />
    </PreviewStage>
  );
  return { id: `focus-scene-${variant}`, component: Preview, durationInFrames: focusSceneDuration(FOCUS_ITEMS.length) };
});

export const motionSetPreviews: PreviewEntry[] = [
  ...focusPreviews,
  ...connectorPreviews,
  ...make('stats', 'stats-motion', StatsMotion, statsMotionManifest, STATS_VARIANTS, g.StatsMotion.DEFAULT_DATA),
  ...make('steps', 'steps-motion', StepsMotion, stepsMotionManifest, STEPS_VARIANTS, g.StepsMotion.DEFAULT_DATA),
  ...make('interaction', 'interaction-kit', InteractionKit, interactionKitManifest, INTERACTION_VARIANTS, g.InteractionFX.set.defaults),
];
