import type { ComponentManifest } from '../manifest';
import { manifest as iconBadge } from './IconBadge';
import { manifest as logo } from '../gallery-additions/Logo';
import { manifest as heroVisual } from './HeroVisual';
import { manifest as mediaFrame } from './MediaFrame';
import { manifest as deviceFrame } from './DeviceFrame';
import { manifest as sketchIcon } from './SketchIcon';
import { manifest as styledIcon } from './StyledIcon';
import { manifest as iconCluster } from './IconCluster';
import { manifest as iconMorph } from './IconMorph';
import { manifest as animatedIcon } from './AnimatedIcon';

export const visualManifests: ComponentManifest[] = [
  iconBadge,
  logo,
  heroVisual,
  mediaFrame,
  deviceFrame,
  sketchIcon,
  styledIcon,
  iconCluster,
  iconMorph,
  animatedIcon,
];
