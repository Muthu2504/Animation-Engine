import React from 'react';
import { AbsoluteFill } from 'remotion';
import { theme } from '../theme/theme';
import { PreviewStage, type PreviewEntry } from './PreviewStage';
import { BarChart, manifest as barChartManifest } from '../components/data/BarChart';
import { StatCounter, manifest as statCounterManifest } from '../components/data/StatCounter';
import { MultiStat, manifest as multiStatManifest } from '../components/data/MultiStat';
import { DeltaBadge, manifest as deltaBadgeManifest } from '../components/data/DeltaBadge';
import { ChangeStat, manifest as changeStatManifest } from '../components/data/ChangeStat';
import { RingStat, manifest as ringStatManifest } from '../components/data/RingStat';
import { LineGraph, manifest as lineGraphManifest } from '../components/data/LineGraph';
import { DonutRing, manifest as donutRingManifest } from '../components/data/DonutRing';
import { Gauge, manifest as gaugeManifest } from '../components/data/Gauge';
import { UnitPictograph, manifest as unitPictographManifest } from '../components/data/UnitPictograph';
import { ComparisonTable, manifest as comparisonTableManifest } from '../components/data/ComparisonTable';
import { StackedBar, manifest as stackedBarManifest } from '../components/data/StackedBar';
import { GroupedBar, manifest as groupedBarManifest } from '../components/data/GroupedBar';
import { MultiLineGraph, manifest as multiLineGraphManifest } from '../components/data/MultiLineGraph';
import { AreaChart, StackedArea, manifest as areaChartManifest, stackedAreaManifest } from '../components/data/AreaChart';
import { PieChart, manifest as pieChartManifest } from '../components/data/PieChart';
import { ScatterPlot, manifest as scatterPlotManifest } from '../components/data/ScatterPlot';
import { BubbleChart, manifest as bubbleChartManifest } from '../components/data/BubbleChart';
import { RadarChart, manifest as radarChartManifest } from '../components/data/RadarChart';
import { HeatmapGrid, manifest as heatmapGridManifest } from '../components/data/HeatmapGrid';
import { Treemap, manifest as treemapManifest } from '../components/data/Treemap';
import { WaterfallChart, manifest as waterfallChartManifest } from '../components/data/WaterfallChart';
import { CandlestickChart, manifest as candlestickChartManifest } from '../components/data/CandlestickChart';
import { Histogram, manifest as histogramManifest } from '../components/data/Histogram';

/** Top of the usable stage, below the metadata strip. */
const STAGE_TOP = 140;

/** Centers children in the area below the metadata strip. */
const Center: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ top: STAGE_TOP, bottom: theme.grid.marginY / 2, height: 'auto', alignItems: 'center', justifyContent: 'center' }}>
    {children}
  </AbsoluteFill>
);

const BarChartPreview: React.FC = () => {
  const area = theme.grid.area(3, 8, 240, 720);
  return (
    <PreviewStage manifest={barChartManifest}>
      <div style={theme.grid.style(area)}>
        <BarChart
          width={area.width}
          height={area.height}
          startFrame={10}
          data={[
            { label: '2019', value: 42 },
            { label: '2020', value: 58 },
            { label: '2021', value: 71 },
            { label: '2022', value: 94, highlight: true },
            { label: '2023', value: 66 },
          ]}
        />
      </div>
    </PreviewStage>
  );
};

const BarChartHorizontalPreview: React.FC = () => {
  const area = theme.grid.area(2, 10, 220, 720);
  return (
    <PreviewStage manifest={barChartManifest}>
      <div style={theme.grid.style(area)}>
        <BarChart
          orientation="horizontal"
          width={area.width}
          height={area.height}
          startFrame={10}
          data={[
            { label: 'Asia', value: 2.93 },
            { label: 'Europe', value: 0.69 },
            { label: 'Africa', value: 0.57, highlight: true },
            { label: 'Latin America', value: 0.53 },
            { label: 'North America', value: 0.35 },
            { label: 'Oceania', value: 0.03 },
          ]}
        />
      </div>
    </PreviewStage>
  );
};

const StatCounterPreview: React.FC = () => (
  <PreviewStage manifest={statCounterManifest}>
    <Center>
      <StatCounter
        value={5.5}
        suffix="B"
        label="people use the internet — two in every three humans"
        delta={{ value: 4.2, label: 'vs 2023' }}
        emphasis="underline"
        startFrame={10}
      />
    </Center>
  </PreviewStage>
);

const MultiStatPreview: React.FC = () => {
  const area = theme.grid.area(1, 12);
  return (
    <PreviewStage manifest={multiStatManifest}>
      <Center>
        <MultiStat
          width={area.width}
          startFrame={10}
          exitFrame={150}
          stats={[
            { value: 154, suffix: 'M', label: 'lives saved by vaccines since 1974', icon: 'shield-check', highlight: true },
            { value: 84, suffix: '%', label: 'of children get a first measles dose', icon: 'syringe', delta: { value: -2, label: 'vs 2019' } },
            { value: 14.5, suffix: 'M', label: 'children got no vaccines at all in 2023', icon: 'baby', delta: { value: 12, goodWhen: 'down', label: 'vs 2019' } },
          ]}
        />
      </Center>
    </PreviewStage>
  );
};

const StatCounterFromLeftPreview: React.FC = () => (
  <PreviewStage manifest={statCounterManifest}>
    <Center>
      <StatCounter value={48} suffix="k" label="active users this quarter" entrance="from-left" emphasis="underline" delta={{ value: 45, label: 'vs previous' }} startFrame={10} />
    </Center>
  </PreviewStage>
);

const MultiStatFromRightPreview: React.FC = () => {
  const area = theme.grid.area(1, 12);
  return (
    <PreviewStage manifest={multiStatManifest}>
      <Center>
        <MultiStat
          width={area.width}
          startFrame={10}
          exitFrame={150}
          entrance="from-right"
          order="reverse"
          stats={[
            { value: 12, suffix: 'k', label: 'Q1 users', icon: 'user' },
            { value: 33, suffix: 'k', label: 'Q3 users', icon: 'user', delta: { value: 45, label: 'vs previous' } },
            { value: 48, suffix: 'k', label: 'Q4 users', icon: 'user', highlight: true, delta: { value: 45, label: 'vs previous' } },
          ]}
        />
      </Center>
    </PreviewStage>
  );
};

const ChangeStatPreview: React.FC = () => {
  const area = theme.grid.area(1, 12);
  return (
    <PreviewStage manifest={changeStatManifest}>
      <Center>
        <ChangeStat
          width={area.width}
          startFrame={10}
          exitFrame={150}
          entrance="from-left"
          before={{ value: 12, suffix: 'k', label: 'Q1 2025' }}
          after={{ value: 48, suffix: 'k', label: 'Q4 2025' }}
          changeLabel="vs Q1"
        />
      </Center>
    </PreviewStage>
  );
};

const RingStatPreview: React.FC = () => (
  <PreviewStage manifest={ringStatManifest}>
    <Center>
      <RingStat
        startFrame={10}
        exitFrame={150}
        stats={[
          { value: 72, suffix: '%', label: 'Course complete', highlight: true },
          { value: 58, suffix: '%', label: 'Quiz average', delta: { value: 6, label: 'vs last term' } },
          { value: 91, suffix: '%', label: 'Attendance' },
        ]}
      />
    </Center>
  </PreviewStage>
);

const DeltaBadgePreview: React.FC = () => {
  const rowStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: theme.space(4),
    color: theme.colors.text,
    fontSize: theme.fontSizes.body,
    fontWeight: theme.fontWeights.semibold,
  };
  const nameStyle: React.CSSProperties = { width: theme.grid.spanWidth(4) };
  return (
    <PreviewStage manifest={deltaBadgeManifest}>
      <Center>
        <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space(6) }}>
          <div style={rowStyle}>
            <span style={nameStyle}>Solar power capacity</span>
            <DeltaBadge value={32} size="lg" label="in one year" startFrame={10} />
          </div>
          <div style={rowStyle}>
            <span style={nameStyle}>Arctic sea ice (Sept.)</span>
            <DeltaBadge value={-12.2} size="lg" label="per decade" startFrame={22} />
          </div>
          <div style={rowStyle}>
            <span style={nameStyle}>Measles deaths</span>
            <DeltaBadge value={-57} size="lg" goodWhen="down" label="since 2000" startFrame={34} />
          </div>
          <div style={rowStyle}>
            <span style={nameStyle}>Global CO₂ emissions</span>
            <DeltaBadge value={1.1} goodWhen="down" label="vs 2022" startFrame={46} exitFrame={110} />
          </div>
        </div>
      </Center>
    </PreviewStage>
  );
};

const LineGraphPreview: React.FC = () => {
  const area = theme.grid.area(2, 10, 190, 800);
  return (
    <PreviewStage manifest={lineGraphManifest}>
      <div style={theme.grid.style(area)}>
        <LineGraph
          width={area.width}
          height={area.height}
          startFrame={10}
          suffix="°C"
          decimals={1}
          data={[
            { label: '1900', value: -0.08 },
            { label: '1920', value: -0.27 },
            { label: '1940', value: 0.12 },
            { label: '1960', value: -0.03 },
            { label: '1980', value: 0.26 },
            { label: '2000', value: 0.39 },
            { label: '2010', value: 0.72 },
            { label: '2023', value: 1.17 },
          ]}
          mark={{ index: 7, label: 'Hottest year on record' }}
        />
      </div>
    </PreviewStage>
  );
};

const LineGraphComparePreview: React.FC = () => {
  const area = theme.grid.area(2, 10, 170, 820);
  return (
    <PreviewStage manifest={lineGraphManifest}>
      <div style={theme.grid.style(area)}>
        <LineGraph
          width={area.width}
          height={area.height}
          startFrame={10}
          exitFrame={150}
          suffix="%"
          area={false}
          name="High-income countries"
          compare={{ name: 'Low-income countries', values: [1, 2, 4, 7, 12, 17, 22, 27] }}
          data={[
            { label: '2002', value: 38 },
            { label: '2005', value: 51 },
            { label: '2008', value: 62 },
            { label: '2011', value: 70 },
            { label: '2014', value: 77 },
            { label: '2017', value: 83 },
            { label: '2020', value: 89 },
            { label: '2023', value: 93 },
          ]}
          mark={{ index: 4, label: 'Smartphones go mainstream' }}
        />
      </div>
    </PreviewStage>
  );
};

const DonutRingPreview: React.FC = () => (
  <PreviewStage manifest={donutRingManifest}>
    <Center>
      <DonutRing
        size={620}
        startFrame={10}
        explode={0}
        centerLabel="from wind & solar"
        data={[
          { label: 'Wind & solar', value: 13 },
          { label: 'Hydro', value: 14 },
          { label: 'Nuclear', value: 9 },
          { label: 'Fossil fuels', value: 61 },
          { label: 'Other', value: 3 },
        ]}
      />
    </Center>
  </PreviewStage>
);

const GaugePreview: React.FC = () => (
  <PreviewStage manifest={gaugeManifest}>
    <Center>
      <Gauge
        width={820}
        value={84}
        suffix="%"
        target={95}
        scale="good-high"
        label="Children with a first measles dose"
        startFrame={10}
        exitFrame={140}
      />
    </Center>
  </PreviewStage>
);

const UnitPictographPreview: React.FC = () => {
  return (
    <PreviewStage manifest={unitPictographManifest}>
      <AbsoluteFill style={{ top: STAGE_TOP, bottom: theme.grid.marginY / 2, height: 'auto', alignItems: 'center', justifyContent: 'center' }}>
        <UnitPictograph
          total={100}
          filled={27}
          icon="user"
          label="people still lack safe drinking water at home"
          width={theme.grid.spanWidth(7)}
          height={740}
          startFrame={10}
        />
      </AbsoluteFill>
    </PreviewStage>
  );
};

const UnitPictograph10Preview: React.FC = () => (
  <PreviewStage manifest={unitPictographManifest}>
    <Center>
      <UnitPictograph total={10} filled={3} icon="user" label="adults will get the flu vaccine this winter" width={theme.grid.spanWidth(7)} startFrame={10} />
    </Center>
  </PreviewStage>
);

const ComparisonTableKeyRowPreview: React.FC = () => (
  <PreviewStage manifest={comparisonTableManifest}>
    <Center>
      <ComparisonTable
        width={theme.grid.spanWidth(10)}
        startFrame={10}
        columns={['Electric', 'Hybrid', 'Petrol']}
        keyRow={0}
        rows={[
          { label: 'Zero tailpipe emissions', cells: [true, false, false] },
          { label: 'Range on a full tank', cells: ['450 km', '900 km', '700 km'] },
          { label: 'Time to refuel', cells: ['30 min', '5 min', '5 min'] },
        ]}
      />
    </Center>
  </PreviewStage>
);

const ComparisonTablePreview: React.FC = () => (
  <PreviewStage manifest={comparisonTableManifest}>
    <Center>
      <ComparisonTable
        width={theme.grid.spanWidth(10)}
        startFrame={10}
        columns={['Electric', 'Hybrid', 'Petrol']}
        highlightColumn={0}
        highlightTag="Lowest emissions"
        rows={[
          { label: 'Zero tailpipe emissions', cells: [true, false, false] },
          { label: 'Range on a full tank', cells: ['450 km', '900 km', '700 km'] },
          { label: 'Time to refuel', cells: ['30 min', '5 min', '5 min'] },
          { label: 'Cost per 100 km', cells: ['$4', '$7', '$11'] },
          { label: 'Charge at home', cells: [true, false, false] },
        ]}
      />
    </Center>
  </PreviewStage>
);

// ─── Chart types ────────────────────────────────────────────────────────────

/** Deterministic 0–1 noise so previews render identically every frame. */
const noise = (i: number, seed = 1): number => {
  const x = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
  return x - Math.floor(x);
};
/** Roughly bell-shaped noise in [-1, 1]. */
const bell = (i: number, seed = 1): number => (noise(i, seed) + noise(i, seed + 7) + noise(i, seed + 13) + noise(i, seed + 29)) / 2 - 1;

const chartArea = (): ReturnType<typeof theme.grid.area> => theme.grid.area(2, 10, 180, 800);

const StackedBarPreview: React.FC = () => {
  const area = chartArea();
  return (
    <PreviewStage manifest={stackedBarManifest}>
      <div style={theme.grid.style(area)}>
        <StackedBar
          width={area.width}
          height={area.height}
          startFrame={10}
          decimals={1}
          suffix="k"
          categories={['2000', '2005', '2010', '2015', '2020', '2023']}
          series={[
            { name: 'Coal', values: [5.7, 7.3, 8.6, 9.4, 9.4, 10.4] },
            { name: 'Gas', values: [2.8, 3.7, 4.8, 5.6, 6.3, 6.6] },
            { name: 'Hydro & nuclear', values: [5.2, 5.6, 6.2, 6.4, 7.0, 6.9] },
            { name: 'Wind & solar', values: [0.1, 0.1, 0.4, 1.1, 2.4, 3.9] },
          ]}
        />
      </div>
    </PreviewStage>
  );
};

const GroupedBarPreview: React.FC = () => {
  const area = chartArea();
  return (
    <PreviewStage manifest={groupedBarManifest}>
      <div style={theme.grid.style(area)}>
        <GroupedBar
          width={area.width}
          height={area.height}
          startFrame={10}
          exitFrame={150}
          highlight={2}
          categories={['Maths', 'Reading', 'Science', 'History', 'Art']}
          series={[
            { name: 'Class A', values: [68, 74, 71, 80, 77] },
            { name: 'Class B', values: [72, 69, 75, 73, 82] },
            { name: 'Class C (new method)', values: [84, 79, 88, 81, 85] },
          ]}
        />
      </div>
    </PreviewStage>
  );
};

const MultiLineGraphPreview: React.FC = () => {
  const area = chartArea();
  return (
    <PreviewStage manifest={multiLineGraphManifest}>
      <div style={theme.grid.style(area)}>
        <MultiLineGraph
          width={area.width}
          height={area.height}
          startFrame={10}
          suffix="°C"
          endLabels="both"
          labels={['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']}
          series={[
            { name: 'Dubai', values: [24, 25, 29, 33, 38, 40, 41, 41, 39, 35, 30, 26] },
            { name: 'Sydney', values: [26, 26, 25, 23, 20, 17, 17, 18, 20, 22, 24, 25] },
            { name: 'London', values: [8, 9, 12, 15, 18, 21, 23, 23, 20, 16, 11, 9] },
            { name: 'Toronto', values: [-1, 0, 5, 12, 19, 24, 27, 26, 22, 14, 7, 1] },
          ]}
        />
      </div>
    </PreviewStage>
  );
};

const hours = Array.from({ length: 24 }, (_, h) => `${h}:00`);
const trafficAt = (h: number, scale: number): number =>
  Math.round(scale * (120 + 900 * Math.exp(-((h - 11) ** 2) / 10) + 1300 * Math.exp(-((h - 20) ** 2) / 6)));

const AreaChartPreview: React.FC = () => {
  const area = chartArea();
  return (
    <PreviewStage manifest={areaChartManifest}>
      <div style={theme.grid.style(area)}>
        <AreaChart
          width={area.width}
          height={area.height}
          startFrame={10}
          labels={hours}
          series={[
            { name: 'This week', values: hours.map((_, h) => trafficAt(h, 1)) },
            { name: 'Last week', values: hours.map((_, h) => trafficAt(h, 0.72)) },
          ]}
        />
      </div>
    </PreviewStage>
  );
};

const StackedAreaPreview: React.FC = () => {
  const area = chartArea();
  return (
    <PreviewStage manifest={stackedAreaManifest}>
      <div style={theme.grid.style(area)}>
        <StackedArea
          width={area.width}
          height={area.height}
          startFrame={10}
          asPercent
          labels={['1990', '1995', '2000', '2005', '2010', '2015', '2020', '2023']}
          series={[
            { name: 'Coal', values: [4.3, 4.9, 5.7, 7.3, 8.6, 9.4, 9.4, 10.4] },
            { name: 'Gas', values: [1.7, 2.1, 2.8, 3.7, 4.8, 5.6, 6.3, 6.6] },
            { name: 'Hydro & nuclear', values: [4.1, 4.8, 5.2, 5.6, 6.2, 6.4, 7.0, 6.9] },
            { name: 'Wind & solar', values: [0.01, 0.02, 0.1, 0.1, 0.4, 1.1, 2.4, 3.9] },
          ]}
        />
      </div>
    </PreviewStage>
  );
};

const PieChartPreview: React.FC = () => {
  const area = theme.grid.area(2, 10, 170, 820);
  return (
    <PreviewStage manifest={pieChartManifest}>
      <div style={theme.grid.style(area)}>
        <PieChart
          width={area.width}
          height={area.height}
          startFrame={10}
          explode={0}
          data={[
            { label: 'Housing', value: 1400 },
            { label: 'Food', value: 620 },
            { label: 'Transport', value: 380 },
            { label: 'Health', value: 210, color: 'negative' },
            { label: 'Savings', value: 600, color: 'neutral' },
            { label: 'Fun & other', value: 390, color: 'muted' },
          ]}
        />
      </div>
    </PreviewStage>
  );
};

const people = Array.from({ length: 36 }, (_, i) => {
  const h = Math.round(155 + noise(i, 3) * 38);
  const w = Math.round(0.95 * h - 98 + bell(i, 5) * 9);
  return { x: h, y: w };
});

const ScatterPlotPreview: React.FC = () => {
  const area = chartArea();
  const tallest = people.reduce((best, p, i) => (p.x > people[best].x ? i : best), 0);
  return (
    <PreviewStage manifest={scatterPlotManifest}>
      <div style={theme.grid.style(area)}>
        <ScatterPlot
          width={area.width}
          height={area.height}
          startFrame={10}
          points={people}
          xLabel="Height (cm)"
          yLabel="Weight (kg)"
          xFormat={{ suffix: ' cm' }}
          yFormat={{ suffix: ' kg' }}
          trend
          highlight={{ index: tallest, label: 'Tallest in the group' }}
        />
      </div>
    </PreviewStage>
  );
};

const BubbleChartPreview: React.FC = () => {
  const area = chartArea();
  return (
    <PreviewStage manifest={bubbleChartManifest}>
      <div style={theme.grid.style(area)}>
        <BubbleChart
          width={area.width}
          height={area.height}
          startFrame={10}
          xLabel="Income per person (thousand $)"
          yLabel="Life expectancy (years)"
          sizeLabel="Bubble size = population"
          xFormat={{ prefix: '$', suffix: 'k' }}
          xMin={0}
          xMax={80}
          yMin={50}
          yMax={90}
          points={[
            { label: 'China', x: 12.7, y: 78, size: 1410, group: 'Asia' },
            { label: 'India', x: 2.5, y: 70, size: 1430, group: 'Asia' },
            { label: 'USA', x: 76, y: 77.5, size: 335, group: 'Americas' },
            { label: 'Indonesia', x: 4.9, y: 68, size: 277, group: 'Asia' },
            { label: 'Brazil', x: 10, y: 73, size: 216, group: 'Americas' },
            { label: 'Nigeria', x: 2.2, y: 53, size: 224, group: 'Africa' },
            { label: 'Japan', x: 34, y: 84, size: 124, group: 'Asia' },
            { label: 'Germany', x: 48, y: 81, size: 84, group: 'Europe' },
            { label: 'Ethiopia', x: 1.0, y: 65, size: 127, group: 'Africa' },
            { label: 'Mexico', x: 11.5, y: 75, size: 128, group: 'Americas' },
            { label: 'UK', x: 46, y: 81, size: 68, group: 'Europe' },
            { label: 'Egypt', x: 3.5, y: 70, size: 113, group: 'Africa' },
            { label: 'Russia', x: 13, y: 70, size: 144, group: 'Europe' },
          ]}
        />
      </div>
    </PreviewStage>
  );
};

const RadarChartPreview: React.FC = () => {
  const area = chartArea();
  return (
    <PreviewStage manifest={radarChartManifest}>
      <div style={theme.grid.style(area)}>
        <RadarChart
          width={area.width}
          height={area.height}
          startFrame={10}
          max={10}
          rings={5}
          axes={['Communication', 'Coding', 'Design', 'Leadership', 'Data analysis', 'Teamwork']}
          series={[
            { name: 'Alex', values: [8, 9, 5, 6, 9, 7] },
            { name: 'Sam', values: [9, 4, 8, 9, 5, 8] },
          ]}
        />
      </div>
    </PreviewStage>
  );
};

const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const daySlots = ['6am', '8am', '10am', '12pm', '2pm', '4pm', '6pm', '8pm', '10pm'];
const trafficGrid = weekDays.map((_, d) =>
  daySlots.map((__, s) => {
    const hour = 6 + s * 2;
    const weekend = d >= 5;
    const work = weekend ? 0.4 : 1;
    const evening = weekend ? 1.25 : 1;
    return Math.round(
      40 + 380 * work * Math.exp(-((hour - 11) ** 2) / 8) + 520 * evening * Math.exp(-((hour - 20) ** 2) / 6) + noise(d * 9 + s, 2) * 60,
    );
  }),
);

const HeatmapGridPreview: React.FC = () => {
  const area = chartArea();
  return (
    <PreviewStage manifest={heatmapGridManifest}>
      <div style={theme.grid.style(area)}>
        <HeatmapGrid
          width={area.width}
          height={area.height}
          startFrame={10}
          rows={weekDays}
          columns={daySlots}
          values={trafficGrid}
          legendLabel="Visitors per hour"
        />
      </div>
    </PreviewStage>
  );
};

const TreemapPreview: React.FC = () => {
  const area = chartArea();
  return (
    <PreviewStage manifest={treemapManifest}>
      <div style={theme.grid.style(area)}>
        <Treemap
          width={area.width}
          height={area.height}
          startFrame={10}
          suffix="M"
          data={[
            { label: 'India', value: 1430, group: 'Asia' },
            { label: 'China', value: 1410, group: 'Asia' },
            { label: 'USA', value: 335, group: 'Americas' },
            { label: 'Indonesia', value: 277, group: 'Asia' },
            { label: 'Pakistan', value: 240, group: 'Asia' },
            { label: 'Nigeria', value: 224, group: 'Africa' },
            { label: 'Brazil', value: 216, group: 'Americas' },
            { label: 'Bangladesh', value: 173, group: 'Asia' },
            { label: 'Russia', value: 144, group: 'Europe' },
            { label: 'Mexico', value: 128, group: 'Americas' },
            { label: 'Ethiopia', value: 127, group: 'Africa' },
            { label: 'Japan', value: 124, group: 'Asia' },
            { label: 'Philippines', value: 117, group: 'Asia' },
            { label: 'Egypt', value: 113, group: 'Africa' },
            { label: 'Germany', value: 84, group: 'Europe' },
            { label: 'UK', value: 68, group: 'Europe' },
          ]}
        />
      </div>
    </PreviewStage>
  );
};

const WaterfallChartPreview: React.FC = () => {
  const area = chartArea();
  return (
    <PreviewStage manifest={waterfallChartManifest}>
      <div style={theme.grid.style(area)}>
        <WaterfallChart
          width={area.width}
          height={area.height}
          startFrame={10}
          prefix="$"
          start={{ label: 'Salary', value: 4200 }}
          steps={[
            { label: 'Rent', value: -1400 },
            { label: 'Groceries', value: -520 },
            { label: 'Side gig', value: 650 },
            { label: 'Transport', value: -260 },
            { label: 'Bills', value: -310 },
            { label: 'Fun', value: -340 },
          ]}
          totalLabel="Left over"
        />
      </div>
    </PreviewStage>
  );
};

const stockDays = (() => {
  const out: { label: string; open: number; high: number; low: number; close: number }[] = [];
  let price = 182;
  for (let i = 0; i < 24; i++) {
    const open = price;
    const close = Math.round((open + bell(i, 11) * 5 + (i > 12 ? 1.6 : -0.6)) * 100) / 100;
    const high = Math.round((Math.max(open, close) + noise(i, 4) * 3.5 + 0.4) * 100) / 100;
    const low = Math.round((Math.min(open, close) - noise(i, 6) * 3.5 - 0.4) * 100) / 100;
    out.push({ label: `Mar ${i + 4}`, open, high, low, close });
    price = close;
  }
  return out;
})();

const CandlestickChartPreview: React.FC = () => {
  const area = chartArea();
  return (
    <PreviewStage manifest={candlestickChartManifest}>
      <div style={theme.grid.style(area)}>
        <CandlestickChart width={area.width} height={area.height} startFrame={10} prefix="$" decimals={0} movingAverage={5} candles={stockDays} />
      </div>
    </PreviewStage>
  );
};

const testScores = Array.from({ length: 160 }, (_, i) => Math.max(30, Math.min(100, Math.round(71 + bell(i, 17) * 40))));

const HistogramPreview: React.FC = () => {
  const area = chartArea();
  return (
    <PreviewStage manifest={histogramManifest}>
      <div style={theme.grid.style(area)}>
        <Histogram
          width={area.width}
          height={area.height}
          startFrame={10}
          values={testScores}
          binWidth={5}
          mean
          meanLabel="Class average"
          xLabel="Test score"
          yLabel="Students"
          counts
        />
      </div>
    </PreviewStage>
  );
};

export const dataPreviews: PreviewEntry[] = [
  { id: 'bar-chart', component: BarChartPreview, durationInFrames: 120 },
  { id: 'bar-chart-horizontal', component: BarChartHorizontalPreview, durationInFrames: 120 },
  { id: 'stat-counter', component: StatCounterPreview, durationInFrames: 150 },
  { id: 'multi-stat', component: MultiStatPreview, durationInFrames: 180 },
  { id: 'stat-counter-from-left', component: StatCounterFromLeftPreview, durationInFrames: 150 },
  { id: 'multi-stat-from-right', component: MultiStatFromRightPreview, durationInFrames: 180 },
  { id: 'change-stat', component: ChangeStatPreview, durationInFrames: 180 },
  { id: 'ring-stat', component: RingStatPreview, durationInFrames: 180 },
  { id: 'delta-badge', component: DeltaBadgePreview, durationInFrames: 130 },
  { id: 'line-graph', component: LineGraphPreview, durationInFrames: 150 },
  { id: 'line-graph-compare', component: LineGraphComparePreview, durationInFrames: 170 },
  { id: 'donut-ring', component: DonutRingPreview, durationInFrames: 150 },
  { id: 'gauge', component: GaugePreview, durationInFrames: 165 },
  { id: 'unit-pictograph', component: UnitPictographPreview, durationInFrames: 150 },
  { id: 'unit-pictograph-10', component: UnitPictograph10Preview, durationInFrames: 120 },
  { id: 'comparison-table', component: ComparisonTablePreview, durationInFrames: 160 },
  { id: 'comparison-table-key-row', component: ComparisonTableKeyRowPreview, durationInFrames: 160 },
  { id: 'stacked-bar', component: StackedBarPreview, durationInFrames: 150 },
  { id: 'grouped-bar', component: GroupedBarPreview, durationInFrames: 165 },
  { id: 'multi-line-graph', component: MultiLineGraphPreview, durationInFrames: 150 },
  { id: 'area-chart', component: AreaChartPreview, durationInFrames: 130 },
  { id: 'stacked-area', component: StackedAreaPreview, durationInFrames: 130 },
  { id: 'pie-chart', component: PieChartPreview, durationInFrames: 140 },
  { id: 'scatter-plot', component: ScatterPlotPreview, durationInFrames: 150 },
  { id: 'bubble-chart', component: BubbleChartPreview, durationInFrames: 130 },
  { id: 'radar-chart', component: RadarChartPreview, durationInFrames: 120 },
  { id: 'heatmap-grid', component: HeatmapGridPreview, durationInFrames: 120 },
  { id: 'treemap', component: TreemapPreview, durationInFrames: 130 },
  { id: 'waterfall-chart', component: WaterfallChartPreview, durationInFrames: 150 },
  { id: 'candlestick-chart', component: CandlestickChartPreview, durationInFrames: 140 },
  { id: 'histogram', component: HistogramPreview, durationInFrames: 140 },
];
