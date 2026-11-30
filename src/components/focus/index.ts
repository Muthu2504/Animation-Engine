import { manifest as focusScene } from '../gallery-additions/FocusScenes';
import type { ComponentManifest } from '../manifest';
import { manifest as spotlight } from './Spotlight';
import { manifest as pulseRing } from './PulseRing';
import { manifest as loupe } from './Loupe';
import { manifest as markerSweep } from './MarkerSweep';
import { manifest as strike } from './Strike';
import { manifest as sceneTransition } from './SceneTransition';
import { manifest as accent } from './Accent';
import { manifest as packetSend } from '../gallery-additions/PacketSend';
import { manifest as visitRing } from '../gallery-additions/VisitRing';
import { manifest as statusMark } from '../gallery-additions/StatusMark';
import { manifest as shake } from '../gallery-additions/Shake';
import { manifest as setText } from '../gallery-additions/SetText';
import { manifest as cloneMerge } from '../gallery-additions/CloneMerge';
import { manifest as carry } from '../gallery-additions/Carry';
import { manifest as zoomInto } from '../gallery-additions/ZoomInto';

export const focusManifests: ComponentManifest[] = [
  focusScene,
  spotlight,
  pulseRing,
  loupe,
  markerSweep,
  strike,
  sceneTransition,
  accent,
  packetSend,
  visitRing,
  statusMark,
  shake,
  setText,
  cloneMerge,
  carry,
  zoomInto,
];
