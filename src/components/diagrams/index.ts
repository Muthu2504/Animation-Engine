import { stepsMotionManifest, comparisonMotionManifest } from '../gallery-additions/MotionSets.manifest';
import type { ComponentManifest } from '../manifest';
import { manifest as timeline } from './Timeline';
import { manifest as processSteps } from './ProcessSteps';
import { manifest as cycleDiagram } from './CycleDiagram';
import { manifest as funnel } from './Funnel';
import { manifest as pyramid } from './Pyramid';
import { manifest as venn } from './Venn';
import { manifest as treeDiagram } from './TreeDiagram';
import { manifest as flowchart } from './Flowchart';
import { manifest as hubSpoke } from './HubSpoke';
import { manifest as layerStack } from './LayerStack';
import { manifest as matrix2x2 } from './Matrix2x2';
import { manifest as scaleBalance } from './ScaleBalance';
import { manifest as beforeAfter } from './BeforeAfter';
import { manifest as compare } from '../gallery-additions/Compare';
import { manifest as flowShape } from '../gallery-additions/FlowShape';
import { manifest as sequenceDiagram } from '../gallery-additions/SequenceDiagram';
import { manifest as architectureDiagram } from '../gallery-additions/ArchitectureDiagram';
import { manifest as stateMachine } from '../gallery-additions/StateMachine';
import { manifest as dataStructure } from '../gallery-additions/DataStructure';
import { manifest as messageAnatomy } from '../gallery-additions/MessageAnatomy';
import { manifest as gitGraph } from '../gallery-additions/GitGraph';
import { manifest as algorithmTrace } from '../gallery-additions/AlgorithmTrace';
import { manifest as mindMap } from './MindMap';
import { manifest as ganttChart } from './GanttChart';
import { manifest as swimlane } from './Swimlane';
import { manifest as sankeyDiagram } from './SankeyDiagram';
import { manifest as roadmap } from './Roadmap';
import { manifest as tierList } from './TierList';
import { manifest as decisionTree } from './DecisionTree';

export const diagramsManifests: ComponentManifest[] = [
  stepsMotionManifest,
  comparisonMotionManifest,
  timeline,
  processSteps,
  cycleDiagram,
  funnel,
  pyramid,
  venn,
  treeDiagram,
  flowchart,
  hubSpoke,
  layerStack,
  matrix2x2,
  scaleBalance,
  beforeAfter,
  compare,
  flowShape,
  sequenceDiagram,
  architectureDiagram,
  stateMachine,
  dataStructure,
  messageAnatomy,
  gitGraph,
  algorithmTrace,
  mindMap,
  ganttChart,
  swimlane,
  sankeyDiagram,
  roadmap,
  tierList,
  decisionTree,
];
