/**
 * Comparison compositions — registered explicitly in Root.tsx (one <Composition> per variant, literal defaultProps),
 * so the Studio Props panel can edit and save them: theme, variant, side names, rows, pace, kicker, heading.
 * The scene itself is ComparisonScene (a pure function of the frame).
 */
import React from 'react';
import { z } from 'zod';
import type { CalculateMetadataFunction } from 'remotion';
import { themeNameList } from '../theme/themes';
import { ThemeScope } from '../theme/ThemeScope';
import { PreviewStage } from '../previews/PreviewStage';
import { ComparisonScene, COMPARISON_SCENE_VARIANTS, comparisonSceneDuration } from '../components/gallery-additions/ComparisonScenes';
import { comparisonMotionManifest } from '../components/gallery-additions/MotionSets.manifest';

export const comparisonSchema = z.object({
  theme: z.enum(themeNameList),
  variant: z.enum(COMPARISON_SCENE_VARIANTS),
  kicker: z.string(),
  heading: z.string(),
  leftName: z.string(),
  rightName: z.string(),
  pace: z.enum(['relaxed', 'normal', 'snappy']),
  rows: z.array(z.object({ left: z.string(), right: z.string(), icon: z.string() })).min(1).max(5),
});
export type ComparisonCompositionProps = z.infer<typeof comparisonSchema>;

export const ComparisonComposition: React.FC<ComparisonCompositionProps> = ({ theme, variant, kicker, heading, leftName, rightName, pace, rows }) => (
  <ThemeScope name={theme}>
    <PreviewStage manifest={comparisonMotionManifest} bare>
      <ComparisonScene variant={variant} sides={[leftName, rightName]} rows={rows} kicker={kicker} heading={heading} pace={pace} />
    </PreviewStage>
  </ThemeScope>
);

/** Length follows the rows and the pace. */
export const comparisonMetadata: CalculateMetadataFunction<ComparisonCompositionProps> = ({ props }) => ({
  durationInFrames: comparisonSceneDuration(props.rows.length, props.pace),
});
