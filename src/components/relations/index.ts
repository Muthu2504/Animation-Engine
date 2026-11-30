import { manifest as connectorScene } from '../gallery-additions/ConnectorScenes';
import type { ComponentManifest } from '../manifest';
import { manifest as connector } from './Connector';
import { manifest as stepNode } from './StepNode';
import { manifest as groupBracket } from './GroupBracket';
import { manifest as linkLabel } from './LinkLabel';
import { manifest as calloutLabel } from './CalloutLabel';
import { manifest as blockArrow } from './BlockArrow';
import { manifest as flowLine } from './FlowLine';
import { manifest as branchConnector } from './BranchConnector';
import { manifest as cycleArrows } from './CycleArrows';
import { manifest as handDrawnPointer } from './HandDrawnPointer';
import { manifest as dimensionLine } from './DimensionLine';

export const relationsManifests: ComponentManifest[] = [
  connectorScene,
  connector,
  stepNode,
  groupBracket,
  linkLabel,
  calloutLabel,
  blockArrow,
  flowLine,
  branchConnector,
  cycleArrows,
  handDrawnPointer,
  dimensionLine,
];
