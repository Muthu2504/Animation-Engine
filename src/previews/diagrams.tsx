import React from 'react';
import { theme, type ThemeName } from '../theme/theme';
import { PreviewStage, type PreviewEntry } from './PreviewStage';
import { Icon } from '../components/shared/Icon';
import { Timeline, manifest as timelineManifest } from '../components/diagrams/Timeline';
import { ProcessSteps, manifest as processStepsManifest } from '../components/diagrams/ProcessSteps';
import { CycleDiagram, manifest as cycleDiagramManifest } from '../components/diagrams/CycleDiagram';
import { Funnel, manifest as funnelManifest } from '../components/diagrams/Funnel';
import { Pyramid, manifest as pyramidManifest } from '../components/diagrams/Pyramid';
import { Venn, manifest as vennManifest } from '../components/diagrams/Venn';
import { TreeDiagram, manifest as treeDiagramManifest } from '../components/diagrams/TreeDiagram';
import { Flowchart, manifest as flowchartManifest } from '../components/diagrams/Flowchart';
import { HubSpoke, manifest as hubSpokeManifest } from '../components/diagrams/HubSpoke';
import { LayerStack, manifest as layerStackManifest } from '../components/diagrams/LayerStack';
import { Matrix2x2, manifest as matrix2x2Manifest } from '../components/diagrams/Matrix2x2';
import { ScaleBalance, manifest as scaleBalanceManifest } from '../components/diagrams/ScaleBalance';
import { BeforeAfter, manifest as beforeAfterManifest } from '../components/diagrams/BeforeAfter';
import { Compare, manifest as compareManifest } from '../components/gallery-additions/Compare';
import { FlowShape, manifest as flowShapeManifest } from '../components/gallery-additions/FlowShape';
import { SequenceDiagram, manifest as sequenceDiagramManifest } from '../components/gallery-additions/SequenceDiagram';
import { ArchitectureDiagram, manifest as architectureDiagramManifest } from '../components/gallery-additions/ArchitectureDiagram';
import { StateMachine, manifest as stateMachineManifest } from '../components/gallery-additions/StateMachine';
import { DataStructure, manifest as dataStructureManifest } from '../components/gallery-additions/DataStructure';
import { MessageAnatomy, manifest as messageAnatomyManifest } from '../components/gallery-additions/MessageAnatomy';
import { GitGraph, manifest as gitGraphManifest } from '../components/gallery-additions/GitGraph';
import { AlgorithmTrace, manifest as algorithmTraceManifest } from '../components/gallery-additions/AlgorithmTrace';
import { MindMap, manifest as mindMapManifest } from '../components/diagrams/MindMap';
import { GanttChart, manifest as ganttChartManifest } from '../components/diagrams/GanttChart';
import { Swimlane, manifest as swimlaneManifest } from '../components/diagrams/Swimlane';
import { SankeyDiagram, manifest as sankeyDiagramManifest } from '../components/diagrams/SankeyDiagram';
import { Roadmap, manifest as roadmapManifest } from '../components/diagrams/Roadmap';
import { TierList, manifest as tierListManifest } from '../components/diagrams/TierList';
import { DecisionTree, manifest as decisionTreeManifest } from '../components/diagrams/DecisionTree';

const C = theme.colors;
const { width: W } = theme.video;

/** Usable stage below the metadata strip. */
const STAGE_TOP = 150;
const STAGE_BOTTOM = 1040;

/** Absolutely positioned box, centered horizontally and vertically in the stage unless told otherwise. */
const Place: React.FC<{ w: number; h: number; x?: number; y?: number; children: React.ReactNode }> = ({ w, h, x, y, children }) => (
  <div
    style={{
      position: 'absolute',
      left: x ?? (W - w) / 2,
      top: y ?? STAGE_TOP + (STAGE_BOTTOM - STAGE_TOP - h) / 2,
      width: w,
      height: h,
    }}
  >
    {children}
  </div>
);

const FULL_W = theme.grid.contentWidth; // 1728

/** Timeline previews can be switched between these in the Props panel (all four themes are offered). */
const timelineThemes: ThemeName[] = ['daylight-clean', 'daylight-plain', 'aurora-night', 'aurora-plain'];

// ─── Timeline ───────────────────────────────────────────────────────────────

const internetHistory = [
  { date: '1969', title: 'ARPANET', detail: 'First message sent between two university computers', icon: 'network' },
  { date: '1983', title: 'TCP/IP', detail: 'One shared language lets networks join up', icon: 'cable' },
  { date: '1991', title: 'World Wide Web', detail: 'Tim Berners-Lee publishes the first website', icon: 'globe' },
  { date: '2007', title: 'Smartphones', detail: 'The internet moves into every pocket', icon: 'smartphone' },
  { date: '2023', title: '5.4 billion online', detail: 'Two in three people now use the internet', icon: 'users' },
];

/** Ribbon timeline, full frame: heading, build-up, then an automatic focus pass over every event. */
const TimelinePreview: React.FC = () => (
  <PreviewStage manifest={timelineManifest}>
    <Place w={1920} h={1080} x={0} y={0}>
      <Timeline
        kicker="Timeline"
        heading="How the internet grew up"
        items={internetHistory}
        width={1920}
        height={1080}
      />
    </Place>
  </PreviewStage>
);

const TimelineFromLeftPreview: React.FC = () => (
  <PreviewStage manifest={timelineManifest}>
    <Place w={1920} h={1080} x={0} y={0}>
      <Timeline
        kicker="Timeline"
        heading="How the internet grew up"
        items={internetHistory}
        width={1920}
        height={1080}
        entrance="from-left" order="reverse"
      />
    </Place>
  </PreviewStage>
);

const TimelineCameraPreview: React.FC = () => (
  <PreviewStage manifest={timelineManifest}>
    <Place w={1920} h={1080} x={0} y={0}>
      <Timeline
        kicker="Timeline"
        heading="How the internet grew up"
        items={internetHistory}
        width={1920}
        height={1080}
        layout="camera"
      />
    </Place>
  </PreviewStage>
);

const TimelineFilmstripPreview: React.FC = () => (
  <PreviewStage manifest={timelineManifest}>
    <Place w={1920} h={1080} x={0} y={0}>
      <Timeline
        kicker="Timeline"
        heading="How the internet grew up"
        items={internetHistory}
        width={1920}
        height={1080}
        layout="filmstrip"
      />
    </Place>
  </PreviewStage>
);

/** Same timeline without a heading, with the highlight driven by narration cues (`activeAt`). */
const TimelineNarratedPreview: React.FC = () => (
  <PreviewStage manifest={timelineManifest}>
    <Place w={FULL_W} h={880}>
      <Timeline
        items={[
          { date: 'Jan 2020', title: 'Virus genome shared', detail: 'Scientists post the code online within days', icon: 'dna' },
          { date: 'Mar 2020', title: 'First human trial', detail: 'An mRNA vaccine is injected 66 days later', icon: 'syringe' },
          { date: 'Nov 2020', title: '95% effective', detail: 'Trial results beat every expectation', icon: 'shield-check' },
          { date: 'Dec 2020', title: 'First approval', detail: 'Vaccination starts in the UK', icon: 'badge-check' },
        ]}
        width={FULL_W}
        height={880}
        startFrame={10}
        activeAt={[
          { index: 1, at: 100 },
          { index: 2, at: 140 },
          { index: 3, at: 180 },
          { index: -1, at: 225 },
        ]}
      />
    </Place>
  </PreviewStage>
);

/**
 * The media slot: each event's card holds something different —
 * a sentence, a stat, a bar chart, a line graph, a donut and a gauge.
 */
const TimelineMediaPreview: React.FC = () => (
  <PreviewStage manifest={timelineManifest}>
    <Place w={1920} h={1080} x={0} y={0}>
      <Timeline
        kicker="Company story"
        heading="From a sketch to a platform"
        width={1920}
        height={1080}
        items={[
          {
            date: '2019',
            title: 'The first sketch',
            detail: 'A whiteboard and a question worth answering',
            media: { kind: 'text', label: 'The idea', text: 'Make learning feel like watching a story' },
          },
          {
            date: '2020',
            title: 'First prototype',
            detail: 'Twelve friendly testers broke everything',
            media: { kind: 'stat', value: 1200, label: 'beta users', delta: { value: 38, label: 'in 3 months' } },
          },
          {
            date: '2021',
            title: 'Public launch',
            detail: 'Revenue by quarter, in thousands',
            media: {
              kind: 'bar',
              data: [
                { label: 'Q1', value: 40 },
                { label: 'Q2', value: 72 },
                { label: 'Q3', value: 95 },
                { label: 'Q4', value: 150, highlight: true },
              ],
            },
          },
          {
            date: '2023',
            title: 'Going global',
            detail: 'Monthly active learners keep climbing',
            media: {
              kind: 'line',
              suffix: 'k',
              data: [
                { label: 'J', value: 12 },
                { label: 'M', value: 18 },
                { label: 'M', value: 31 },
                { label: 'J', value: 44 },
                { label: 'S', value: 68 },
                { label: 'N', value: 92 },
              ],
            },
          },
          {
            date: '2025',
            title: 'What comes next',
            detail: 'Where the platform is used today',
            media: {
              kind: 'donut',
              explode: 0,
              centerLabel: 'schools',
              data: [
                { label: 'Schools', value: 46 },
                { label: 'Companies', value: 31 },
                { label: 'Self-study', value: 23 },
              ],
            },
          },
        ]}
      />
    </Place>
  </PreviewStage>
);

/** Daylight Clean look (light): a business roadmap with mixed media. */
const TimelineDaylightPreview: React.FC = () => (
  <PreviewStage manifest={timelineManifest}>
    <Place w={1920} h={1080} x={0} y={0}>
      <Timeline
        kicker="Roadmap"
        heading="Our product journey"
        width={1920}
        height={1080}
        items={[
          { date: 'Q1', title: 'Discovery', detail: 'Interviews with 40 customers', icon: 'search' },
          { date: 'Q2', title: 'Prototype', detail: 'First clickable version ships', icon: 'layers' },
          {
            date: 'Q3',
            title: 'Private beta',
            detail: 'Early teams start using it daily',
            media: { kind: 'stat', value: 2400, label: 'beta users', delta: { value: 38, label: 'week over week' } },
          },
          {
            date: 'Q4',
            title: 'Public launch',
            detail: 'Open to everyone',
            media: {
              kind: 'bar',
              data: [
                { label: 'Q1', value: 0 },
                { label: 'Q2', value: 40 },
                { label: 'Q3', value: 2400 },
                { label: 'Q4', value: 9800 },
              ],
            },
          },
          { date: 'Next', title: 'Scale up', detail: 'New markets and integrations', icon: 'rocket' },
        ]}
      />
    </Place>
  </PreviewStage>
);

/** Aurora Night look (dark): a science story with glowing accents. */
const TimelineAuroraPreview: React.FC = () => (
  <PreviewStage manifest={timelineManifest}>
    <Place w={1920} h={1080} x={0} y={0}>
      <Timeline
        kicker="Space race"
        heading="Humans beyond Earth"
        width={1920}
        height={1080}
        items={[
          { date: '1957', title: 'Sputnik', detail: 'The first satellite orbits Earth', icon: 'satellite' },
          { date: '1961', title: 'First human in space', detail: 'Yuri Gagarin completes one orbit', icon: 'rocket' },
          {
            date: '1969',
            title: 'Moon landing',
            detail: 'Two people walk on the surface',
            media: { kind: 'stat', value: 384400, suffix: ' km', label: 'from Earth' },
          },
          { date: '1998', title: 'Space station', detail: 'Construction of the ISS begins', icon: 'orbit' },
          { date: '2030s', title: 'Mars', detail: 'The next giant leap', icon: 'globe' },
        ]}
      />
    </Place>
  </PreviewStage>
);

// ─── Process steps ──────────────────────────────────────────────────────────

const ProcessStepsPreview: React.FC = () => (
  <PreviewStage manifest={processStepsManifest}>
    <Place w={FULL_W} h={480}>
      <ProcessSteps
        steps={[
          { title: 'Inject', detail: 'A harmless piece of the virus enters the arm', icon: 'syringe' },
          { title: 'Detect', detail: 'Immune cells spot the unfamiliar shape', icon: 'scan-search' },
          { title: 'Respond', detail: 'B cells make antibodies that fit it', icon: 'shield' },
          { title: 'Remember', detail: 'Memory cells keep the recipe for years', icon: 'brain' },
          { title: 'Protect', detail: 'A real infection is stopped fast', icon: 'shield-check' },
        ]}
        width={FULL_W}
        height={480}
        startFrame={10}
        activeAt={[
          { index: 0, at: 100 },
          { index: 2, at: 125 },
          { index: 4, at: 150 },
        ]}
      />
    </Place>
  </PreviewStage>
);

const ProcessStepsListPreview: React.FC = () => (
  <PreviewStage manifest={processStepsManifest}>
    <Place w={FULL_W} h={560}>
      <ProcessSteps
        layout="list"
        steps={[
          { title: 'Inject', detail: 'A harmless piece of the virus enters the arm', icon: 'syringe' },
          { title: 'Detect', detail: 'Immune cells spot the unfamiliar shape', icon: 'scan-search' },
          { title: 'Respond', detail: 'B cells make antibodies that fit it', icon: 'shield' },
          { title: 'Remember', detail: 'Memory cells keep the recipe for years', icon: 'brain' },
        ]}
        width={FULL_W}
        height={560}
        startFrame={10}
        activeAt={[{ index: 1, at: 100 }, { index: 3, at: 130 }]}
      />
    </Place>
  </PreviewStage>
);

const SequenceDiagramPreview: React.FC = () => (
  <PreviewStage manifest={sequenceDiagramManifest}>
    <Place w={FULL_W} h={780}>
      <SequenceDiagram
        parties={[{ label: 'User', icon: 'user' }, { label: 'Browser', icon: 'monitor' }, { label: 'Server', icon: 'server' }, { label: 'Database', icon: 'database' }]}
        messages={[
          { from: 0, to: 1, label: 'Click Log in' },
          { from: 1, to: 2, label: 'POST /login' },
          { from: 2, to: 2, label: 'Hash password' },
          { from: 2, to: 3, label: 'Find user' },
          { from: 3, to: 2, label: 'User row', reply: true },
          { from: 2, to: 1, label: '200 + token', reply: true },
          { from: 1, to: 0, label: 'Show dashboard', reply: true },
        ]}
        width={FULL_W}
        height={780}
        startFrame={8}
      />
    </Place>
  </PreviewStage>
);

const ArchitectureDiagramPreview: React.FC = () => (
  <PreviewStage manifest={architectureDiagramManifest}>
    <Place w={FULL_W} h={700}>
      <ArchitectureDiagram
        zones={[
          { label: 'Users', items: [{ id: 'web', label: 'Web app', icon: 'monitor' }, { id: 'mobile', label: 'Mobile app', icon: 'smartphone' }, { id: 'partner', label: 'Partner API', icon: 'plug' }] },
          { label: 'Application', items: [{ id: 'gw', label: 'API gateway', icon: 'shield' }, { id: 'auth', label: 'Auth service', icon: 'lock' }, { id: 'orders', label: 'Orders service', icon: 'box' }, { id: 'pay', label: 'Payments', icon: 'credit-card' }] },
          { label: 'Data', items: [{ id: 'cache', label: 'Cache', icon: 'zap' }, { id: 'db', label: 'Database', icon: 'database' }, { id: 'search', label: 'Search index', icon: 'search' }] },
        ]}
        links={[
          { from: 'web', to: 'gw' }, { from: 'mobile', to: 'gw' }, { from: 'partner', to: 'gw' },
          { from: 'gw', to: 'auth' }, { from: 'gw', to: 'orders' }, { from: 'orders', to: 'pay' },
          { from: 'auth', to: 'cache' }, { from: 'orders', to: 'db', label: 'SQL' }, { from: 'pay', to: 'search' },
        ]}
        width={FULL_W}
        height={700}
        startFrame={8}
      />
    </Place>
  </PreviewStage>
);

const StateMachinePreview: React.FC = () => (
  <PreviewStage manifest={stateMachineManifest}>
    <Place w={FULL_W} h={520}>
      <StateMachine
        states={[{ label: 'Idle', icon: 'circle-pause', initial: true }, { label: 'Connecting', icon: 'loader' }, { label: 'Connected', icon: 'wifi' }, { label: 'Streaming', icon: 'radio' }, { label: 'Closing', icon: 'door-closed' }, { label: 'Closed', icon: 'circle-x', final: true }]}
        transitions={[
          { from: 'Idle', to: 'Connecting', label: 'dial' },
          { from: 'Connecting', to: 'Connected', label: 'ack' },
          { from: 'Connected', to: 'Streaming', label: 'subscribe' },
          { from: 'Streaming', to: 'Closing', label: 'stop' },
          { from: 'Closing', to: 'Closed', label: 'done' },
          { from: 'Connecting', to: 'Idle', label: 'timeout' },
        ]}
        width={FULL_W}
        height={520}
        startFrame={8}
      />
    </Place>
  </PreviewStage>
);

const StateMachineDownPreview: React.FC = () => (
  <PreviewStage manifest={stateMachineManifest}>
    <Place w={1200} h={760}>
      <StateMachine
        layout="down"
        states={[{ label: 'Cart', icon: 'shopping-cart', initial: true }, { label: 'Paid', icon: 'credit-card' }, { label: 'Shipped', icon: 'truck' }, { label: 'Delivered', icon: 'package-check', final: true }]}
        transitions={[
          { from: 'Cart', to: 'Paid', label: 'pay' },
          { from: 'Paid', to: 'Shipped', label: 'ship' },
          { from: 'Shipped', to: 'Delivered', label: 'deliver' },
          { from: 'Paid', to: 'Cart', label: 'refund' },
        ]}
        width={1200}
        height={760}
        startFrame={8}
      />
    </Place>
  </PreviewStage>
);

const DataStructureArrayPreview: React.FC = () => (
  <PreviewStage manifest={dataStructureManifest}>
    <Place w={FULL_W} h={460}>
      <DataStructure
        items={[12, 7, 31, 4, 19, 8]}
        pointers={[{ label: 'i', index: 1 }, { label: 'j', index: 4 }]}
        width={FULL_W}
        height={460}
        startFrame={8}
      />
    </Place>
  </PreviewStage>
);

const DataStructureLinkedPreview: React.FC = () => (
  <PreviewStage manifest={dataStructureManifest}>
    <Place w={FULL_W} h={460}>
      <DataStructure
        kind="linked-list"
        items={['A', 'B', 'C', 'D']}
        width={FULL_W}
        height={460}
        startFrame={8}
      />
    </Place>
  </PreviewStage>
);

const DataStructureStackPreview: React.FC = () => (
  <PreviewStage manifest={dataStructureManifest}>
    <Place w={1000} h={640}>
      <DataStructure
        kind="stack"
        items={['push(1)', 'push(2)', 'push(3)', 'push(4)']}
        width={1000}
        height={640}
        startFrame={8}
      />
    </Place>
  </PreviewStage>
);

const DataStructureQueuePreview: React.FC = () => (
  <PreviewStage manifest={dataStructureManifest}>
    <Place w={FULL_W} h={460}>
      <DataStructure
        kind="queue"
        items={['job 1', 'job 2', 'job 3', 'job 4', 'job 5']}
        width={FULL_W}
        height={460}
        startFrame={8}
      />
    </Place>
  </PreviewStage>
);

const MessageAnatomyPreview: React.FC = () => (
  <PreviewStage manifest={messageAnatomyManifest}>
    <Place w={FULL_W} h={560}>
      <MessageAnatomy
        parts={[
          { text: 'https://', label: 'scheme', detail: 'how to talk', icon: 'lock' },
          { text: 'api.example.com', label: 'host', detail: 'which server', icon: 'server' },
          { text: '/v2/users', label: 'path', detail: 'which resource', icon: 'folder' },
          { text: '?page=2', label: 'query', detail: 'extra options', icon: 'sliders-horizontal' },
        ]}
        width={FULL_W}
        height={560}
        startFrame={8}
      />
    </Place>
  </PreviewStage>
);

const MessageAnatomyStackedPreview: React.FC = () => (
  <PreviewStage manifest={messageAnatomyManifest}>
    <Place w={FULL_W} h={560}>
      <MessageAnatomy
        layout="stacked"
        parts={[
          { text: 'eyJhbGciOiJIUzI1NiJ9', label: 'Header', detail: 'algorithm and token type', icon: 'file-text' },
          { text: 'eyJzdWIiOiIxMjM0NSJ9', label: 'Payload', detail: 'the claims about the user', icon: 'user' },
          { text: 'SflKxwRJSMeKKF2QT4f', label: 'Signature', detail: 'proves it was not changed', icon: 'shield-check' },
        ]}
        width={FULL_W}
        height={560}
        startFrame={8}
      />
    </Place>
  </PreviewStage>
);

const GitGraphPreview: React.FC = () => (
  <PreviewStage manifest={gitGraphManifest}>
    <Place w={FULL_W} h={560}>
      <GitGraph
        branches={['main', 'feature', 'hotfix']}
        commits={[
          { label: 'init', branch: 0 },
          { label: 'api', branch: 0 },
          { label: 'login form', branch: 1, from: 1 },
          { label: 'fix crash', branch: 2, from: 1 },
          { label: 'validate', branch: 1 },
          { label: 'v1.1', branch: 0, merge: 3 },
          { label: 'polish', branch: 1 },
          { label: 'v1.2', branch: 0, merge: 6 },
        ]}
        width={FULL_W}
        height={560}
        startFrame={8}
      />
    </Place>
  </PreviewStage>
);

const AlgorithmTracePreview: React.FC = () => (
  <PreviewStage manifest={algorithmTraceManifest}>
    <Place w={FULL_W} h={620}>
      <AlgorithmTrace
        items={[3, 9, 14, 21, 27, 33, 41, 52, 60]}
        steps={[
          { pointers: [{ label: 'lo', index: 0 }, { label: 'hi', index: 8 }], note: 'Look for 41 in the sorted list.', vars: { target: 41, lo: 0, hi: 8 } },
          { highlight: [4], pointers: [{ label: 'lo', index: 0 }, { label: 'mid', index: 4 }, { label: 'hi', index: 8 }], note: '27 is smaller than 41, so drop the left half.', vars: { target: 41, lo: 0, mid: 4, hi: 8 } },
          { highlight: [6], dim: [0, 1, 2, 3, 4], pointers: [{ label: 'lo', index: 5 }, { label: 'mid', index: 6 }, { label: 'hi', index: 8 }], note: 'mid is 41. That is the target.', vars: { target: 41, lo: 5, mid: 6, hi: 8 } },
          { found: [6], dim: [0, 1, 2, 3, 4, 5, 7, 8], pointers: [{ label: 'found', index: 6 }], note: 'Found at index 6 in 2 checks.', vars: { index: 6, checks: 2 } },
        ]}
        width={FULL_W}
        height={620}
        startFrame={8}
      />
    </Place>
  </PreviewStage>
);

const FlowShapeConvergePreview: React.FC = () => (
  <PreviewStage manifest={flowShapeManifest}>
    <Place w={FULL_W} h={640}>
      <FlowShape
        inputs={[{ label: 'Rain', icon: 'cloud-rain' }, { label: 'Snowmelt', icon: 'snowflake' }, { label: 'Springs', icon: 'droplet' }]}
        hub={{ label: 'River', icon: 'waves' }}
        width={FULL_W}
        height={640}
        startFrame={8}
      />
    </Place>
  </PreviewStage>
);

const FlowShapeDownPreview: React.FC = () => (
  <PreviewStage manifest={flowShapeManifest}>
    <Place w={FULL_W} h={700}>
      <FlowShape
        inputs={[{ label: 'Rain', icon: 'cloud-rain' }, { label: 'Snowmelt', icon: 'snowflake' }, { label: 'Springs', icon: 'droplet' }]}
        hub={{ label: 'River', icon: 'waves' }}
        layout="down"
        width={FULL_W}
        height={700}
        startFrame={8}
      />
    </Place>
  </PreviewStage>
);

const FlowShapeDivergePreview: React.FC = () => (
  <PreviewStage manifest={flowShapeManifest}>
    <Place w={FULL_W} h={700}>
      <FlowShape
        hub={{ label: 'Solar energy', icon: 'sun' }}
        outputs={[{ label: 'Electricity', icon: 'zap' }, { label: 'Heat', icon: 'flame' }, { label: 'Light', icon: 'lightbulb' }, { label: 'Plant growth', icon: 'leaf' }]}
        layout="around"
        width={FULL_W}
        height={700}
        startFrame={8}
      />
    </Place>
  </PreviewStage>
);

const FlowShapeTransformPreview: React.FC = () => (
  <PreviewStage manifest={flowShapeManifest}>
    <Place w={FULL_W} h={640}>
      <FlowShape
        inputs={[{ label: 'Sunlight', icon: 'sun' }, { label: 'Water', icon: 'droplet' }, { label: 'Carbon dioxide', icon: 'wind' }]}
        hub={{ label: 'Photosynthesis', icon: 'leaf' }}
        outputs={[{ label: 'Glucose', icon: 'candy' }, { label: 'Oxygen', icon: 'wind' }]}
        width={FULL_W}
        height={640}
        startFrame={8}
      />
    </Place>
  </PreviewStage>
);

const FlowShapeEquationPreview: React.FC = () => (
  <PreviewStage manifest={flowShapeManifest}>
    <Place w={FULL_W} h={400}>
      <FlowShape
        inputs={[{ label: 'Sunlight', icon: 'sun' }, { label: 'Water', icon: 'droplet' }, { label: 'Carbon dioxide', icon: 'wind' }]}
        hub={{ label: 'Photosynthesis', icon: 'leaf' }}
        outputs={[{ label: 'Glucose', icon: 'candy' }, { label: 'Oxygen', icon: 'wind' }]}
        layout="equation"
        width={FULL_W}
        height={400}
        startFrame={8}
      />
    </Place>
  </PreviewStage>
);

const ComparePreview: React.FC = () => (
  <PreviewStage manifest={compareManifest}>
    <Place w={FULL_W} h={640}>
      <Compare
        layout="vs"
        left={{ title: 'GET', text: 'Data travels in the address and can be saved or shared', icon: 'link' }}
        right={{ title: 'POST', text: 'Data travels in the body and stays out of the address', icon: 'lock' }}
        width={FULL_W}
        height={640}
        startFrame={8}
      />
    </Place>
  </PreviewStage>
);

const CompareSidePreview: React.FC = () => (
  <PreviewStage manifest={compareManifest}>
    <Place w={FULL_W} h={640}>
      <Compare
        layout="side" winner="right"
        left={{ title: 'GET', text: 'Data travels in the address and can be saved or shared', icon: 'link' }}
        right={{ title: 'POST', text: 'Data travels in the body and stays out of the address', icon: 'lock' }}
        width={FULL_W}
        height={640}
        startFrame={8}
      />
    </Place>
  </PreviewStage>
);

const CompareStackedPreview: React.FC = () => (
  <PreviewStage manifest={compareManifest}>
    <Place w={FULL_W} h={640}>
      <Compare
        layout="stacked"
        left={{ title: 'GET', text: 'Data travels in the address and can be saved or shared', icon: 'link' }}
        right={{ title: 'POST', text: 'Data travels in the body and stays out of the address', icon: 'lock' }}
        width={FULL_W}
        height={640}
        startFrame={8}
      />
    </Place>
  </PreviewStage>
);

const CompareDiagonalPreview: React.FC = () => (
  <PreviewStage manifest={compareManifest}>
    <Place w={FULL_W} h={640}>
      <Compare
        layout="diagonal"
        left={{ title: 'GET', text: 'Data travels in the address and can be saved or shared', icon: 'link' }}
        right={{ title: 'POST', text: 'Data travels in the body and stays out of the address', icon: 'lock' }}
        width={FULL_W}
        height={640}
        startFrame={8}
      />
    </Place>
  </PreviewStage>
);

const ProcessStepsGridPreview: React.FC = () => (
  <PreviewStage manifest={processStepsManifest}>
    <Place w={FULL_W} h={720}>
      <ProcessSteps
        layout="grid"
        steps={[
          { title: 'Plan', detail: 'Decide what to build', icon: 'clipboard-list' },
          { title: 'Design', detail: 'Sketch the screens', icon: 'pen-tool' },
          { title: 'Build', detail: 'Write and review the code', icon: 'hammer' },
          { title: 'Test', detail: 'Break it before users do', icon: 'flask-conical' },
          { title: 'Review', detail: 'A second pair of eyes', icon: 'eye' },
          { title: 'Ship', detail: 'Release to everyone', icon: 'rocket' },
        ]}
        width={FULL_W}
        height={720}
        startFrame={10}
      />
    </Place>
  </PreviewStage>
);

const CycleArcPreview: React.FC = () => (
  <PreviewStage manifest={cycleDiagramManifest}>
    <Place w={FULL_W} h={640}>
      <CycleDiagram
        layout="arc"
        stages={[
          { label: 'Evaporation', detail: 'Sun warms the sea', icon: 'sun' },
          { label: 'Condensation', detail: 'Vapour cools into clouds', icon: 'cloud' },
          { label: 'Rain', detail: 'Water falls back down', icon: 'cloud-rain' },
          { label: 'Runoff', detail: 'It flows downhill', icon: 'waves' },
          { label: 'Collection', detail: 'It gathers in the sea', icon: 'droplets' },
        ]}
        width={FULL_W}
        height={640}
        startFrame={8}
      />
    </Place>
  </PreviewStage>
);

const TimelineVerticalPreview: React.FC = () => (
  <PreviewStage manifest={timelineManifest}>
    <Place w={FULL_W} h={800}>
      <Timeline kicker="Timeline" heading="How the internet grew up" items={internetHistory} layout="vertical" width={FULL_W} height={800} />
    </Place>
  </PreviewStage>
);

const FlowchartAutoPreview: React.FC = () => (
  <PreviewStage manifest={flowchartManifest}>
    <Place w={1500} h={700}>
      <Flowchart
        auto="across"
        path={['a', 'b', 'c', 'e']}
        nodes={[
          { id: 'a', kind: 'start', label: 'Request' },
          { id: 'b', kind: 'decision', label: 'Cached?' },
          { id: 'c', kind: 'process', label: 'Serve from cache' },
          { id: 'd', kind: 'process', label: 'Fetch from server' },
          { id: 'e', kind: 'end', label: 'Response' },
        ]}
        edges={[
          { from: 'a', to: 'b' },
          { from: 'b', to: 'c', label: 'Yes', tone: 'yes' },
          { from: 'b', to: 'd', label: 'No', tone: 'no' },
          { from: 'c', to: 'e' },
          { from: 'd', to: 'e' },
        ]}
        width={1500}
        height={700}
        startFrame={8}
      />
    </Place>
  </PreviewStage>
);

const ProcessStepsFromLeftPreview: React.FC = () => (
  <PreviewStage manifest={processStepsManifest}>
    <Place w={FULL_W} h={480}>
      <ProcessSteps
        entrance="from-left"
        order="forward"
        steps={[
          { title: 'Inject', detail: 'A harmless piece of the virus enters the arm', icon: 'syringe' },
          { title: 'Detect', detail: 'Immune cells spot the unfamiliar shape', icon: 'scan-search' },
          { title: 'Respond', detail: 'B cells make antibodies that fit it', icon: 'shield' },
          { title: 'Remember', detail: 'Memory cells keep the recipe for years', icon: 'brain' },
        ]}
        width={FULL_W}
        height={480}
        startFrame={10}
      />
    </Place>
  </PreviewStage>
);

const ProcessStepsChevronsPreview: React.FC = () => (
  <PreviewStage manifest={processStepsManifest}>
    <Place w={FULL_W} h={360}>
      <ProcessSteps
        layout="chevrons"
        steps={[
          { title: 'Collect', detail: 'Gather thousands of labelled examples', icon: 'database' },
          { title: 'Clean', detail: 'Fix gaps, errors and duplicates', icon: 'sparkles' },
          { title: 'Train', detail: 'The model learns patterns from the data', icon: 'brain' },
          { title: 'Evaluate', detail: 'Test it on examples it has never seen', icon: 'flask-conical' },
          { title: 'Deploy', detail: 'Put it to work in a real app', icon: 'rocket' },
        ]}
        width={FULL_W}
        height={360}
        startFrame={10}
        activeAt={[
          { index: 2, at: 100 },
          { index: 3, at: 130 },
        ]}
      />
    </Place>
  </PreviewStage>
);

const ProcessStepsStaircasePreview: React.FC = () => (
  <PreviewStage manifest={processStepsManifest}>
    <Place w={1500} h={800}>
      <ProcessSteps
        layout="staircase"
        steps={[
          { title: 'Seed', detail: 'Water wakes the embryo' },
          { title: 'Sprout', detail: 'A root pushes down, a shoot up' },
          { title: 'Seedling', detail: 'First true leaves start to photosynthesise' },
          { title: 'Sapling', detail: 'The stem turns to wood' },
          { title: 'Tree', detail: 'Flowers, fruit and new seeds' },
        ]}
        width={1500}
        height={800}
        startFrame={10}
        activeAt={[
          { index: 1, at: 100 },
          { index: 4, at: 130 },
        ]}
      />
    </Place>
  </PreviewStage>
);

const ProcessStepsArchPreview: React.FC = () => (
  <PreviewStage manifest={processStepsManifest}>
    <Place w={FULL_W} h={640}>
      <ProcessSteps
        layout="arch"
        steps={[
          { title: 'Mine', detail: 'Bauxite ore dug from the ground', icon: 'pickaxe' },
          { title: 'Make', detail: 'Smelted into a can', icon: 'factory' },
          { title: 'Use', detail: 'Filled, sold and emptied', icon: 'cup-soda' },
          { title: 'Collect', detail: 'Dropped into a recycling bin', icon: 'recycle' },
          { title: 'Remelt', detail: 'Back on the shelf in 60 days', icon: 'flame' },
        ]}
        width={FULL_W}
        height={640}
        startFrame={10}
        activeAt={[
          { index: 2, at: 100 },
          { index: 3, at: 130 },
        ]}
      />
    </Place>
  </PreviewStage>
);

// ─── Cycle ──────────────────────────────────────────────────────────────────

const CycleDiagramPreview: React.FC = () => (
  <PreviewStage manifest={cycleDiagramManifest}>
    <Place w={1500} h={860}>
      <CycleDiagram
        stages={[
          { label: 'Evaporation', detail: 'The sun turns sea water into vapour', icon: 'sun' },
          { label: 'Condensation', detail: 'Vapour cools into cloud droplets', icon: 'cloud' },
          { label: 'Precipitation', detail: 'Droplets fall as rain or snow', icon: 'cloud-rain' },
          { label: 'Collection', detail: 'Rivers carry water back to the sea', icon: 'waves' },
        ]}
        center={{ label: 'The water cycle', icon: 'droplet' }}
        width={1500}
        height={860}
        startFrame={10}
        activeAt={[
          { index: 0, at: 80 },
          { index: 1, at: 105 },
          { index: 2, at: 130 },
          { index: 3, at: 155 },
        ]}
      />
    </Place>
  </PreviewStage>
);

// ─── Funnel ─────────────────────────────────────────────────────────────────

const FunnelPreview: React.FC = () => (
  <PreviewStage manifest={funnelManifest}>
    <Place w={1500} h={760}>
      <Funnel
        stages={[
          { label: 'Compounds screened in the lab', value: 10000 },
          { label: 'Pass animal and safety tests', value: 250 },
          { label: 'Enter human clinical trials', value: 10 },
          { label: 'Approved as a new medicine', value: 1 },
        ]}
        width={1500}
        height={760}
        startFrame={10}
        activeAt={[
          { index: 1, at: 90 },
          { index: 3, at: 120 },
        ]}
      />
    </Place>
  </PreviewStage>
);

// ─── Pyramid ────────────────────────────────────────────────────────────────

const PyramidPreview: React.FC = () => (
  <PreviewStage manifest={pyramidManifest}>
    <Place w={1500} h={800}>
      <Pyramid
        tiers={[
          { label: 'Sweets and fats', detail: 'Only now and then', icon: 'candy', color: 'negative' },
          { label: 'Meat, fish and dairy', detail: '2–3 servings a day', icon: 'fish', color: 'secondary' },
          { label: 'Fruit and vegetables', detail: '5 or more servings a day', icon: 'apple', color: 'positive' },
          { label: 'Grains and bread', detail: 'The base of most meals', icon: 'wheat', color: 'primary' },
        ]}
        width={1500}
        height={800}
        startFrame={10}
        activeAt={[
          { index: 3, at: 90 },
          { index: 2, at: 115 },
          { index: 0, at: 140 },
        ]}
      />
    </Place>
  </PreviewStage>
);

const PyramidInvertedPreview: React.FC = () => (
  <PreviewStage manifest={pyramidManifest}>
    <Place w={1500} h={720}>
      <Pyramid
        inverted
        tiers={[
          { label: 'The lead', detail: 'Who, what, when, where — in one sentence', icon: 'newspaper' },
          { label: 'Key details', detail: 'Quotes, numbers and evidence', icon: 'list' },
          { label: 'Background', detail: 'Context for readers who stay', icon: 'book-open' },
        ]}
        width={1500}
        height={720}
        startFrame={10}
        activeAt={[
          { index: 0, at: 80 },
          { index: 2, at: 110 },
        ]}
      />
    </Place>
  </PreviewStage>
);

// ─── Venn ───────────────────────────────────────────────────────────────────

const VennPreview: React.FC = () => (
  <PreviewStage manifest={vennManifest}>
    <Place w={1300} h={860}>
      <Venn
        sets={[
          { label: 'Maths & statistics' },
          { label: 'Computer science' },
          { label: 'Domain knowledge' },
        ]}
        intersection="Data science"
        width={1300}
        height={860}
        startFrame={10}
        activeAt={[
          { index: 0, at: 80 },
          { index: 1, at: 100 },
          { index: 3, at: 125 },
        ]}
      />
    </Place>
  </PreviewStage>
);

const VennTwoPreview: React.FC = () => (
  <PreviewStage manifest={vennManifest}>
    <Place w={1500} h={700}>
      <Venn
        sets={[
          { label: 'Viruses', detail: 'Need a host cell to copy themselves', color: 'secondary' },
          { label: 'Bacteria', detail: 'Living cells; antibiotics work on them', color: 'primary' },
        ]}
        intersection="Can make you sick"
        width={1500}
        height={700}
        startFrame={10}
        activeAt={[
          { index: 0, at: 80 },
          { index: 1, at: 100 },
          { index: 2, at: 125 },
        ]}
      />
    </Place>
  </PreviewStage>
);

// ─── Tree ───────────────────────────────────────────────────────────────────

const TreeDiagramPreview: React.FC = () => (
  <PreviewStage manifest={treeDiagramManifest}>
    <Place w={FULL_W} h={760}>
      <TreeDiagram
        root={{
          label: 'Animals',
          icon: 'paw-print',
          children: [
            {
              label: 'Vertebrates',
              children: [{ label: 'Mammals' }, { label: 'Birds' }, { label: 'Fish' }, { label: 'Reptiles' }],
            },
            {
              label: 'Invertebrates',
              children: [{ label: 'Insects' }, { label: 'Molluscs' }],
            },
          ],
        }}
        width={FULL_W}
        height={760}
        startFrame={10}
        activeAt={[
          { index: 1, at: 85 },
          { index: 3, at: 110 },
          { index: 2, at: 135 },
        ]}
      />
    </Place>
  </PreviewStage>
);

const TreeDiagramLeftRightPreview: React.FC = () => (
  <PreviewStage manifest={treeDiagramManifest}>
    <Place w={1500} h={800}>
      <TreeDiagram
        direction="left-right"
        root={{
          label: 'Computer',
          icon: 'monitor',
          children: [
            { label: 'Hardware', icon: 'cpu', children: [{ label: 'Processor' }, { label: 'Memory' }, { label: 'Storage' }] },
            { label: 'Software', icon: 'code', children: [{ label: 'Operating system' }, { label: 'Apps' }] },
          ],
        }}
        width={1500}
        height={800}
        startFrame={10}
        activeAt={[
          { index: 1, at: 85 },
          { index: 2, at: 115 },
          { index: 6, at: 140 },
        ]}
      />
    </Place>
  </PreviewStage>
);

// ─── Flowchart ──────────────────────────────────────────────────────────────

const FlowchartPreview: React.FC = () => (
  <PreviewStage manifest={flowchartManifest}>
    <Place w={1400} h={860}>
      <Flowchart
        nodes={[
          { id: 'start', kind: 'start', label: 'An email arrives', row: 0, col: 0 },
          { id: 'sender', kind: 'decision', label: 'Expected sender?', row: 1, col: 0 },
          { id: 'link', kind: 'decision', label: 'Link goes to the real site?', row: 2, col: 0 },
          { id: 'report', kind: 'end', label: 'Report as phishing', row: 1, col: 1 },
          { id: 'open', kind: 'end', label: 'Safe to open', row: 3, col: 0 },
        ]}
        edges={[
          { from: 'start', to: 'sender' },
          { from: 'sender', to: 'report', label: 'No', tone: 'no' },
          { from: 'sender', to: 'link', label: 'Yes', tone: 'yes' },
          { from: 'link', to: 'report', label: 'No', tone: 'no' },
          { from: 'link', to: 'open', label: 'Yes', tone: 'yes' },
        ]}
        path={['start', 'sender', 'link', 'report']}
        width={1400}
        height={860}
        startFrame={10}
      />
    </Place>
  </PreviewStage>
);

// ─── Hub & spoke ────────────────────────────────────────────────────────────

const HubSpokePreview: React.FC = () => (
  <PreviewStage manifest={hubSpokeManifest}>
    <Place w={FULL_W} h={840}>
      <HubSpoke
        center={{ label: 'Renewable energy', icon: 'leaf' }}
        items={[
          { label: 'Solar', detail: 'Panels turn sunlight into power', icon: 'sun' },
          { label: 'Wind', detail: 'Turbines catch moving air', icon: 'wind' },
          { label: 'Hydro', detail: 'Falling water spins generators', icon: 'waves' },
          { label: 'Geothermal', detail: 'Heat from deep underground', icon: 'flame' },
          { label: 'Biomass', detail: 'Burning plants and waste', icon: 'sprout' },
          { label: 'Tidal', detail: 'The pull of the moon on the sea', icon: 'moon' },
        ]}
        width={FULL_W}
        height={840}
        startFrame={10}
        activeAt={[
          { index: 0, at: 90 },
          { index: 1, at: 115 },
          { index: 3, at: 140 },
        ]}
      />
    </Place>
  </PreviewStage>
);

const HubSpokeSidesPreview: React.FC = () => (
  <PreviewStage manifest={hubSpokeManifest}>
    <Place w={FULL_W} h={760}>
      <HubSpoke
        layout="sides"
        center={{ label: 'The internet', icon: 'globe' }}
        items={[
          { label: 'Messaging', icon: 'message-circle' },
          { label: 'Video', icon: 'video' },
          { label: 'Shopping', icon: 'shopping-cart' },
          { label: 'Music', icon: 'music' },
          { label: 'Learning', icon: 'graduation-cap' },
          { label: 'Banking', icon: 'landmark' },
        ]}
        width={FULL_W}
        height={760}
        startFrame={10}
        activeAt={[
          { index: 1, at: 90 },
          { index: 4, at: 120 },
        ]}
      />
    </Place>
  </PreviewStage>
);

const HubSpokeHalfArcPreview: React.FC = () => (
  <PreviewStage manifest={hubSpokeManifest}>
    <Place w={FULL_W} h={760}>
      <HubSpoke
        layout="half-arc"
        center={{ label: 'Healthy heart', icon: 'heart-pulse' }}
        items={[
          { label: 'Exercise', icon: 'bike' },
          { label: 'Sleep', icon: 'bed' },
          { label: 'Eat well', icon: 'apple' },
          { label: 'No smoking', icon: 'cigarette-off' },
          { label: 'Less stress', icon: 'smile' },
        ]}
        width={FULL_W}
        height={760}
        startFrame={10}
        activeAt={[
          { index: 0, at: 85 },
          { index: 2, at: 115 },
        ]}
      />
    </Place>
  </PreviewStage>
);

// ─── Layer stack ────────────────────────────────────────────────────────────

const LayerStackPreview: React.FC = () => (
  <PreviewStage manifest={layerStackManifest}>
    <Place w={1500} h={840}>
      <LayerStack
        layers={[
          { tag: '7', label: 'Application', detail: 'Web browser, email', color: 'primary' },
          { tag: '6', label: 'Presentation', detail: 'Encryption, formats', color: 'teal' },
          { tag: '5', label: 'Session', detail: 'Opens and closes talks', color: 'positive' },
          { tag: '4', label: 'Transport', detail: 'TCP splits data into packets', color: 'violet' },
          { tag: '3', label: 'Network', detail: 'IP addresses and routing', color: 'secondary' },
          { tag: '2', label: 'Data link', detail: 'Wi-Fi and Ethernet frames', color: 'negative' },
          { tag: '1', label: 'Physical', detail: 'Cables, radio waves, light', color: 'primary' },
        ]}
        width={1500}
        height={840}
        startFrame={10}
        activeAt={[
          { index: 3, at: 100 },
          { index: 4, at: 135 },
        ]}
      />
    </Place>
  </PreviewStage>
);

// ─── Matrix ─────────────────────────────────────────────────────────────────

const Matrix2x2Preview: React.FC = () => (
  <PreviewStage manifest={matrix2x2Manifest}>
    <Place w={1400} h={860}>
      <Matrix2x2
        xAxis={{ label: 'Urgency', low: 'Can wait', high: 'Urgent' }}
        yAxis={{ label: 'Importance', low: 'Minor', high: 'Important' }}
        quadrants={['Schedule it', 'Do it now', 'Drop it', 'Delegate it']}
        highlightQuadrant={1}
        items={[
          { label: 'Exam tomorrow', x: 0.86, y: 0.88 },
          { label: 'Start exercising', x: 0.22, y: 0.78 },
          { label: 'Most phone calls', x: 0.8, y: 0.3 },
          { label: 'Scrolling social media', x: 0.2, y: 0.14, color: 'secondary' },
          { label: 'Plan the project', x: 0.1, y: 0.56 },
        ]}
        width={1400}
        height={860}
        startFrame={10}
        activeAt={[
          { index: 0, at: 95 },
          { index: 1, at: 125 },
        ]}
      />
    </Place>
  </PreviewStage>
);

// ─── Scale balance ──────────────────────────────────────────────────────────

const ScaleBalancePreview: React.FC = () => (
  <PreviewStage manifest={scaleBalanceManifest}>
    <Place w={1500} h={820}>
      <ScaleBalance
        left={{ label: 'CO₂ per kWh from coal', value: 820, display: '820 g', icon: 'factory', color: 'secondary' }}
        right={{ label: 'CO₂ per kWh from wind', value: 11, display: '11 g', icon: 'wind', color: 'positive' }}
        width={1500}
        height={820}
        startFrame={10}
        activeAt={[
          { index: 0, at: 90 },
          { index: 1, at: 120 },
        ]}
      />
    </Place>
  </PreviewStage>
);

// ─── Before / after ─────────────────────────────────────────────────────────

const STREET_W = 1500;
const STREET_H = 760;

/** One full-size street scene; `lit` switches it from smog to clean power. */
const Street: React.FC<{ lit: boolean }> = ({ lit }) => {
  const accent = lit ? C.positive : C.muted;
  const sky = lit ? C.surfaceRaised : C.surface;
  const iconColor = lit ? C.text : C.textMuted;
  const roofIcons = lit ? ['sun', 'wind', 'wind'] : ['cloud-fog', 'factory', 'cloud-fog'];
  return (
    <div style={{ position: 'absolute', inset: 0, backgroundColor: sky }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: theme.space(12), display: 'flex', justifyContent: 'space-around' }}>
        {roofIcons.map((n, i) => (
          <Icon key={i} name={n} size={theme.space(14)} color={lit && n === 'sun' ? C.secondary : iconColor} />
        ))}
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: theme.space(36), display: 'flex', justifyContent: 'space-around' }}>
        {Array.from({ length: 6 }, (_, i) => (
          <Icon key={i} name={lit ? 'house-plug' : 'house'} size={theme.space(13)} color={lit ? C.primary : C.muted} />
        ))}
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: theme.space(54), height: theme.strokeWidth, backgroundColor: C.border }} />
      <div
        style={{
          position: 'absolute',
          bottom: theme.space(7),
          ...(lit ? { right: theme.space(7), textAlign: 'right' as const } : { left: theme.space(7) }),
          width: STREET_W / 2 - theme.space(14),
        }}
      >
        <div style={{ color: accent, fontFamily: theme.fonts.heading, fontSize: theme.fontSizes.h2, fontWeight: theme.fontWeights.bold, lineHeight: theme.lineHeights.tight }}>
          {lit ? '11 g CO₂' : '820 g CO₂'}
        </div>
        <div style={{ color: C.textMuted, fontSize: theme.fontSizes.label, marginTop: theme.space(1) }}>
          {lit ? 'per kWh — homes on wind and solar' : 'per kWh — homes on coal power'}
        </div>
      </div>
    </div>
  );
};

const BeforeAfterPreview: React.FC = () => (
  <PreviewStage manifest={beforeAfterManifest}>
    <Place w={STREET_W} h={STREET_H}>
      <BeforeAfter
        before={<Street lit={false} />}
        after={<Street lit />}
        beforeLabel="Coal town, 1990"
        afterLabel="Same town, 2030"
        width={STREET_W}
        height={STREET_H}
        startFrame={10}
      />
    </Place>
  </PreviewStage>
);

// ─── Mind map ───────────────────────────────────────────────────────────────

const MindMapPreview: React.FC = () => (
  <PreviewStage manifest={mindMapManifest}>
    <Place w={FULL_W} h={840}>
      <MindMap
        center={{ label: 'Climate change', icon: 'thermometer' }}
        branches={[
          { label: 'Causes', children: ['Burning fossil fuels', 'Cutting down forests', 'Farming livestock'] },
          { label: 'Effects', children: ['Heatwaves', 'Rising seas', 'Failed harvests'] },
          { label: 'Solutions', children: ['Solar and wind', 'Electric transport', 'Planting trees'] },
          { label: 'Who acts', children: ['Governments', 'Companies', 'You'] },
        ]}
        width={FULL_W}
        height={840}
        startFrame={10}
        activeAt={[
          { index: 0, at: 100 },
          { index: 2, at: 130 },
        ]}
      />
    </Place>
  </PreviewStage>
);

// ─── Process steps: zigzag ──────────────────────────────────────────────────

const ProcessStepsZigzagPreview: React.FC = () => (
  <PreviewStage manifest={processStepsManifest}>
    <Place w={FULL_W} h={660}>
      <ProcessSteps
        layout="zigzag"
        steps={[
          { title: 'Idea', detail: 'A citizen or MP spots a problem', icon: 'lightbulb' },
          { title: 'Draft', detail: 'Lawyers write it up as a bill', icon: 'file-pen' },
          { title: 'Debate', detail: 'MPs argue for and against', icon: 'messages-square' },
          { title: 'Vote', detail: 'Both houses must say yes', icon: 'vote' },
          { title: 'Law', detail: 'Royal assent makes it official', icon: 'landmark' },
        ]}
        width={FULL_W}
        height={660}
        startFrame={10}
        activeAt={[
          { index: 2, at: 100 },
          { index: 3, at: 130 },
        ]}
      />
    </Place>
  </PreviewStage>
);

// ─── Gantt chart ────────────────────────────────────────────────────────────

const GanttChartPreview: React.FC = () => (
  <PreviewStage manifest={ganttChartManifest}>
    <Place w={FULL_W} h={820}>
      <GanttChart
        unit="week"
        span={9}
        today={4.6}
        tasks={[
          { id: 'topic', label: 'Pick a topic', start: 0, end: 1, group: 'Research' },
          { id: 'read', label: 'Read sources', start: 1, end: 3, group: 'Research', after: ['topic'] },
          { id: 'ok', label: 'Proposal approved', start: 3, milestone: true, group: 'Research', after: ['read'] },
          { id: 'build', label: 'Build the setup', start: 3, end: 4, group: 'Experiment', after: ['ok'] },
          { id: 'trials', label: 'Run trials', start: 4, end: 6, group: 'Experiment', after: ['build'] },
          { id: 'analyse', label: 'Analyse results', start: 6, end: 7, group: 'Experiment', after: ['trials'] },
          { id: 'poster', label: 'Make the poster', start: 6, end: 8, group: 'Present', after: ['trials'] },
          { id: 'fair', label: 'Science fair', start: 8.5, milestone: true, group: 'Present', after: ['poster'] },
        ]}
        width={FULL_W}
        height={820}
        startFrame={10}
        activeAt={[{ index: 4, at: 140 }]}
      />
    </Place>
  </PreviewStage>
);

// ─── Swimlane ───────────────────────────────────────────────────────────────

const SwimlanePreview: React.FC = () => (
  <PreviewStage manifest={swimlaneManifest}>
    <Place w={FULL_W} h={820}>
      <Swimlane
        lanes={[
          { label: 'Patient', icon: 'user' },
          { label: 'Reception', icon: 'clipboard-list' },
          { label: 'Doctor', icon: 'stethoscope' },
          { label: 'Lab', icon: 'flask-conical' },
        ]}
        steps={[
          { id: 'unwell', lane: 0, label: 'Feels unwell', icon: 'thermometer' },
          { id: 'checkin', lane: 1, label: 'Checks in', icon: 'clipboard-check' },
          { id: 'exam', lane: 2, label: 'Examines', icon: 'stethoscope' },
          { id: 'test', lane: 3, label: 'Blood test', icon: 'test-tube' },
          { id: 'results', lane: 2, label: 'Reads results', icon: 'file-text' },
          { id: 'home', lane: 0, label: 'Gets treatment', icon: 'pill' },
        ]}
        links={[
          { from: 'unwell', to: 'checkin' },
          { from: 'checkin', to: 'exam' },
          { from: 'exam', to: 'test', label: 'sample' },
          { from: 'test', to: 'results', label: 'report' },
          { from: 'results', to: 'home', label: 'prescription' },
        ]}
        path={['unwell', 'checkin', 'exam', 'test', 'results', 'home']}
        tokenTravel={14}
        stagger={8}
        width={FULL_W}
        height={820}
        startFrame={10}
      />
    </Place>
  </PreviewStage>
);

// ─── Sankey ─────────────────────────────────────────────────────────────────

const SankeyDiagramPreview: React.FC = () => (
  <PreviewStage manifest={sankeyDiagramManifest}>
    <Place w={FULL_W} h={820}>
      <SankeyDiagram
        unit="%"
        nodes={[
          { id: 'gas', label: 'Natural gas', column: 0, color: 'secondary' },
          { id: 'oil', label: 'Oil', column: 0, color: 'negative' },
          { id: 'renew', label: 'Renewables', column: 0, color: 'positive' },
          { id: 'nuclear', label: 'Nuclear', column: 0, color: 'violet' },
          { id: 'coal', label: 'Coal', column: 0, color: 'muted' },
          { id: 'elec', label: 'Electricity', column: 1, color: 'primary' },
          { id: 'fuel', label: 'Burned directly', column: 1, color: 'secondary' },
          { id: 'homes', label: 'Homes', column: 2, color: 'teal' },
          { id: 'transport', label: 'Transport', column: 2, color: 'primary' },
          { id: 'industry', label: 'Industry', column: 2, color: 'violet' },
          { id: 'waste', label: 'Lost as heat', column: 2, color: 'muted' },
        ]}
        flows={[
          { from: 'gas', to: 'elec', value: 12 },
          { from: 'gas', to: 'fuel', value: 22 },
          { from: 'oil', to: 'fuel', value: 36 },
          { from: 'renew', to: 'elec', value: 14 },
          { from: 'renew', to: 'fuel', value: 4 },
          { from: 'nuclear', to: 'elec', value: 8 },
          { from: 'coal', to: 'elec', value: 3 },
          { from: 'coal', to: 'fuel', value: 1 },
          { from: 'elec', to: 'homes', value: 10 },
          { from: 'elec', to: 'industry', value: 9 },
          { from: 'elec', to: 'transport', value: 1 },
          { from: 'elec', to: 'waste', value: 17 },
          { from: 'fuel', to: 'homes', value: 18 },
          { from: 'fuel', to: 'transport', value: 26 },
          { from: 'fuel', to: 'industry', value: 11 },
          { from: 'fuel', to: 'waste', value: 8 },
        ]}
        paths={[
          ['oil', 'fuel', 'transport'],
          ['renew', 'elec', 'homes'],
        ]}
        width={FULL_W}
        height={820}
        startFrame={10}
        activeAt={[
          { index: 0, at: 105 },
          { index: 1, at: 140 },
        ]}
      />
    </Place>
  </PreviewStage>
);

// ─── Roadmap ────────────────────────────────────────────────────────────────

const RoadmapPreview: React.FC = () => (
  <PreviewStage manifest={roadmapManifest}>
    <Place w={FULL_W} h={860}>
      <Roadmap
        milestones={[
          { date: '2024 Q1', title: 'Beta launch', detail: 'The first 1,000 users try the app', icon: 'rocket' },
          { date: '2024 Q4', title: 'Mobile apps', detail: 'iPhone and Android versions ship', icon: 'smartphone' },
          { date: '2025', title: 'Team accounts', detail: 'Shared workspaces for companies', icon: 'users' },
          { date: '2026', title: 'AI assistant', detail: 'Smart suggestions on every screen', icon: 'sparkles' },
          { date: '2027', title: 'Go global', detail: '20 languages in 5 regions', icon: 'globe' },
        ]}
        width={FULL_W}
        height={860}
        startFrame={10}
        activeAt={[{ index: 3, at: 160 }]}
      />
    </Place>
  </PreviewStage>
);

// ─── Tier list ──────────────────────────────────────────────────────────────

const TierListPreview: React.FC = () => (
  <PreviewStage manifest={tierListManifest}>
    <Place w={1560} h={820}>
      <TierList
        items={[
          { label: 'Wind', tier: 'S', icon: 'wind' },
          { label: 'Biomass', tier: 'C', icon: 'leaf' },
          { label: 'Solar', tier: 'S', icon: 'sun' },
          { label: 'Tidal', tier: 'B', icon: 'waves' },
          { label: 'Hydro', tier: 'A', icon: 'droplets' },
          { label: 'Wood burning', tier: 'D', icon: 'tree-pine' },
          { label: 'Geothermal', tier: 'A', icon: 'flame' },
          { label: 'Wave power', tier: 'B', icon: 'audio-waveform' },
        ]}
        width={1560}
        height={820}
        startFrame={10}
        activeAt={[{ index: 2, at: 125 }]}
      />
    </Place>
  </PreviewStage>
);

// ─── Decision tree ──────────────────────────────────────────────────────────

const DecisionTreePreview: React.FC = () => (
  <PreviewStage manifest={decisionTreeManifest}>
    <Place w={FULL_W} h={820}>
      <DecisionTree
        root={{
          label: 'Is it raining now?',
          icon: 'cloud-rain',
          children: [
            { answer: 'Yes', label: 'Bring an umbrella', tone: 'positive', icon: 'umbrella' },
            {
              answer: 'No',
              label: 'Is rain forecast?',
              icon: 'cloud-sun',
              children: [
                {
                  answer: 'Yes',
                  label: 'Out for long?',
                  icon: 'clock',
                  children: [
                    { answer: 'Yes', label: 'Bring an umbrella', tone: 'positive', icon: 'umbrella' },
                    { answer: 'No', label: 'A hood will do', tone: 'neutral', icon: 'shirt' },
                  ],
                },
                { answer: 'No', label: 'Leave it at home', tone: 'negative', icon: 'sun' },
              ],
            },
          ],
        }}
        path={['No', 'Yes', 'Yes']}
        levelStagger={16}
        width={FULL_W}
        height={820}
        startFrame={10}
      />
    </Place>
  </PreviewStage>
);

export const diagramsPreviews: PreviewEntry[] = [
  { id: 'timeline', component: TimelinePreview, durationInFrames: 405, themes: timelineThemes },
  { id: 'timeline-from-left', component: TimelineFromLeftPreview, durationInFrames: 405, themes: timelineThemes },
  { id: 'timeline-camera', component: TimelineCameraPreview, durationInFrames: 525, themes: timelineThemes },
  { id: 'timeline-filmstrip', component: TimelineFilmstripPreview, durationInFrames: 600, themes: timelineThemes },
  { id: 'timeline-narrated', component: TimelineNarratedPreview, durationInFrames: 260, themes: timelineThemes },
  { id: 'timeline-media', component: TimelineMediaPreview, durationInFrames: 405, themes: timelineThemes },
  { id: 'timeline-daylight-clean', component: TimelineDaylightPreview, durationInFrames: 405, theme: 'daylight-clean', themes: timelineThemes },
  { id: 'timeline-aurora-night', component: TimelineAuroraPreview, durationInFrames: 405, theme: 'aurora-night', themes: timelineThemes },
  { id: 'process-steps', component: ProcessStepsPreview, durationInFrames: 180 },
  { id: 'sequence-diagram', component: SequenceDiagramPreview, durationInFrames: 420 },
  { id: 'architecture-diagram', component: ArchitectureDiagramPreview, durationInFrames: 480 },
  { id: 'state-machine', component: StateMachinePreview, durationInFrames: 360 },
  { id: 'state-machine-down', component: StateMachineDownPreview, durationInFrames: 300 },
  { id: 'data-structure', component: DataStructureArrayPreview, durationInFrames: 260 },
  { id: 'data-structure-linked', component: DataStructureLinkedPreview, durationInFrames: 240 },
  { id: 'data-structure-stack', component: DataStructureStackPreview, durationInFrames: 240 },
  { id: 'data-structure-queue', component: DataStructureQueuePreview, durationInFrames: 260 },
  { id: 'message-anatomy', component: MessageAnatomyPreview, durationInFrames: 240 },
  { id: 'message-anatomy-stacked', component: MessageAnatomyStackedPreview, durationInFrames: 200 },
  { id: 'git-graph', component: GitGraphPreview, durationInFrames: 380 },
  { id: 'algorithm-trace', component: AlgorithmTracePreview, durationInFrames: 300 },
  { id: 'flow-shape-converge', component: FlowShapeConvergePreview, durationInFrames: 130 },
  { id: 'flow-shape-down', component: FlowShapeDownPreview, durationInFrames: 130 },
  { id: 'flow-shape-diverge', component: FlowShapeDivergePreview, durationInFrames: 140 },
  { id: 'flow-shape-transform', component: FlowShapeTransformPreview, durationInFrames: 150 },
  { id: 'flow-shape-equation', component: FlowShapeEquationPreview, durationInFrames: 110 },
  { id: 'compare', component: ComparePreview, durationInFrames: 120 },
  { id: 'compare-side', component: CompareSidePreview, durationInFrames: 120 },
  { id: 'compare-stacked', component: CompareStackedPreview, durationInFrames: 120 },
  { id: 'compare-diagonal', component: CompareDiagonalPreview, durationInFrames: 120 },
  { id: 'process-steps-grid', component: ProcessStepsGridPreview, durationInFrames: 220 },
  { id: 'cycle-arc', component: CycleArcPreview, durationInFrames: 200 },
  { id: 'timeline-vertical', component: TimelineVerticalPreview, durationInFrames: 330 },
  { id: 'flowchart-auto', component: FlowchartAutoPreview, durationInFrames: 300 },
  { id: 'process-steps-list', component: ProcessStepsListPreview, durationInFrames: 170 },
  { id: 'process-steps-from-left', component: ProcessStepsFromLeftPreview, durationInFrames: 170 },
  { id: 'process-steps-chevrons', component: ProcessStepsChevronsPreview, durationInFrames: 160 },
  { id: 'process-steps-staircase', component: ProcessStepsStaircasePreview, durationInFrames: 160 },
  { id: 'process-steps-arch', component: ProcessStepsArchPreview, durationInFrames: 160 },
  { id: 'cycle-diagram', component: CycleDiagramPreview, durationInFrames: 190 },
  { id: 'funnel', component: FunnelPreview, durationInFrames: 150 },
  { id: 'pyramid', component: PyramidPreview, durationInFrames: 170 },
  { id: 'pyramid-inverted', component: PyramidInvertedPreview, durationInFrames: 150 },
  { id: 'venn', component: VennPreview, durationInFrames: 160 },
  { id: 'venn-two', component: VennTwoPreview, durationInFrames: 160 },
  { id: 'tree-diagram', component: TreeDiagramPreview, durationInFrames: 170 },
  { id: 'tree-diagram-left-right', component: TreeDiagramLeftRightPreview, durationInFrames: 170 },
  { id: 'flowchart', component: FlowchartPreview, durationInFrames: 210 },
  { id: 'hub-spoke', component: HubSpokePreview, durationInFrames: 170 },
  { id: 'hub-spoke-sides', component: HubSpokeSidesPreview, durationInFrames: 150 },
  { id: 'hub-spoke-half-arc', component: HubSpokeHalfArcPreview, durationInFrames: 150 },
  { id: 'layer-stack', component: LayerStackPreview, durationInFrames: 170 },
  { id: 'matrix-2x2', component: Matrix2x2Preview, durationInFrames: 160 },
  { id: 'scale-balance', component: ScaleBalancePreview, durationInFrames: 150 },
  { id: 'before-after', component: BeforeAfterPreview, durationInFrames: 180 },
  { id: 'mind-map', component: MindMapPreview, durationInFrames: 170 },
  { id: 'process-steps-zigzag', component: ProcessStepsZigzagPreview, durationInFrames: 160 },
  { id: 'gantt-chart', component: GanttChartPreview, durationInFrames: 180 },
  { id: 'swimlane', component: SwimlanePreview, durationInFrames: 210 },
  { id: 'sankey-diagram', component: SankeyDiagramPreview, durationInFrames: 180 },
  { id: 'roadmap', component: RoadmapPreview, durationInFrames: 200 },
  { id: 'tier-list', component: TierListPreview, durationInFrames: 170 },
  { id: 'decision-tree', component: DecisionTreePreview, durationInFrames: 210 },
];
