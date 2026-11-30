import type { ComponentManifest } from '../manifest';
import { manifest as cameraMove } from './CameraMove';
import { manifest as cameraTilt3d } from './CameraTilt3D';
import { manifest as rackFocus } from './RackFocus';
import { manifest as parallaxScene } from './ParallaxScene';
import { manifest as emphasis } from './Emphasis';
import { manifest as shapeMorph } from './ShapeMorph';

export const cameraManifests: ComponentManifest[] = [
  cameraMove,
  cameraTilt3d,
  rackFocus,
  parallaxScene,
  emphasis,
  shapeMorph,
];
