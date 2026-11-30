import { statsMotionManifest } from '../gallery-additions/MotionSets.manifest';
import type { ComponentManifest } from '../manifest';
import { manifest as barChart } from './BarChart';
import { manifest as statCounter } from './StatCounter';
import { manifest as multiStat } from './MultiStat';
import { manifest as deltaBadge } from './DeltaBadge';
import { manifest as changeStat } from './ChangeStat';
import { manifest as ringStat } from './RingStat';
import { manifest as lineGraph } from './LineGraph';
import { manifest as donutRing } from './DonutRing';
import { manifest as gauge } from './Gauge';
import { manifest as unitPictograph } from './UnitPictograph';
import { manifest as comparisonTable } from './ComparisonTable';
import { manifest as stackedBar } from './StackedBar';
import { manifest as groupedBar } from './GroupedBar';
import { manifest as multiLineGraph } from './MultiLineGraph';
import { manifest as areaChart, stackedAreaManifest as stackedArea } from './AreaChart';
import { manifest as pieChart } from './PieChart';
import { manifest as scatterPlot } from './ScatterPlot';
import { manifest as bubbleChart } from './BubbleChart';
import { manifest as radarChart } from './RadarChart';
import { manifest as heatmapGrid } from './HeatmapGrid';
import { manifest as treemap } from './Treemap';
import { manifest as waterfallChart } from './WaterfallChart';
import { manifest as candlestickChart } from './CandlestickChart';
import { manifest as histogram } from './Histogram';

export const dataManifests: ComponentManifest[] = [
  statsMotionManifest,
  statCounter,
  multiStat,
  deltaBadge,
  changeStat,
  ringStat,
  barChart,
  lineGraph,
  donutRing,
  gauge,
  unitPictograph,
  comparisonTable,
  stackedBar,
  groupedBar,
  multiLineGraph,
  areaChart,
  stackedArea,
  pieChart,
  scatterPlot,
  bubbleChart,
  radarChart,
  heatmapGrid,
  treemap,
  waterfallChart,
  candlestickChart,
  histogram,
];
