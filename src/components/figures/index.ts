import type { ComponentManifest } from '../manifest';
import { manifest as illustration } from './Illustration';
import { manifest as anatomyFigure } from './AnatomyFigure';
import { manifest as geoMap } from './GeoMap';
import { manifest as character } from './Character';

export const figuresManifests: ComponentManifest[] = [illustration, anatomyFigure, geoMap, character];

export { Illustration, PhotosynthesisScene, photosynthesisLayers } from './Illustration';
export type { IllustrationLayer, IllustrationProps, LayerMotion } from './Illustration';
export { AnatomyFigure } from './AnatomyFigure';
export type { AnatomyFigureProps, AnatomyRegion, AnatomyLabel, AnatomyBeat } from './AnatomyFigure';
export { GeoMap } from './GeoMap';
export type { GeoMapProps, GeoPin, GeoRoute } from './GeoMap';
export { Character } from './Character';
export type { CharacterProps, CharacterPose, CharacterExpression, CharacterBeat } from './Character';
