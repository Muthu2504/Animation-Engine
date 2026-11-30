import React from 'react';
import { useCurrentFrame } from 'remotion';
import { theme } from '../theme/theme';
import { PreviewStage, type PreviewEntry } from './PreviewStage';
import { TitleBlock, manifest as titleBlockManifest } from '../components/text/TitleBlock';
import { BigStatement, manifest as bigStatementManifest } from '../components/text/BigStatement';
import { Definition, manifest as definitionManifest } from '../components/text/Definition';
import { KeyPoints, manifest as keyPointsManifest } from '../components/text/KeyPoints';
import { Quote, manifest as quoteManifest } from '../components/text/Quote';
import { Formula, manifest as formulaManifest } from '../components/text/Formula';
import { CodeBlock, manifest as codeBlockManifest } from '../components/text/CodeBlock';
import { CodeScene, manifest as codeSceneManifest } from '../components/gallery-additions/CodeScene';
import { Body, manifest as bodyManifest } from '../components/gallery-additions/Body';
import { Callout, manifest as calloutManifest } from '../components/gallery-additions/Callout';
import { TitleScene, manifest as titleSceneManifest } from '../components/gallery-additions/TitleScene';
import { ProsCons, manifest as prosConsManifest } from '../components/text/ProsCons';
import { KineticType, manifest as kineticTypeManifest, type KineticPreset } from '../components/text/KineticType';
import { SourceTag, manifest as sourceTagManifest } from '../components/text/SourceTag';
import { BarChart } from '../components/data/BarChart';

/** Everything below the PreviewStage metadata strip. */
const STAGE_TOP = 150;
const STAGE_HEIGHT = 1080 - STAGE_TOP - theme.grid.marginY + 16;

const TitleBlockPreview: React.FC = () => {
  const area = theme.grid.area(1, 12, STAGE_TOP, STAGE_HEIGHT);
  return (
    <PreviewStage manifest={titleBlockManifest}>
      {/* 1) centered hero slam, exits */}
      <div style={theme.grid.style(area)}>
        <TitleBlock
          kicker="Chapter 2"
          headline="The Water Cycle"
          subtitle="How the same water has been travelling around Earth for four billion years"
          align="center"
          size="hero"
          entrance="slam"
          width={area.width}
          height={area.height}
          startFrame={6}
          exitFrame={80}
        />
      </div>
      {/* 2) left-aligned write */}
      <div style={theme.grid.style(area)}>
        <TitleBlock
          kicker="Biology basics"
          headline="How plants turn sunlight into sugar"
          subtitle="Photosynthesis, step by step"
          align="left"
          entrance="write"
          width={theme.grid.spanWidth(10)}
          height={area.height}
          startFrame={96}
        />
      </div>
    </PreviewStage>
  );
};

const BigStatementPreview: React.FC = () => {
  const area = theme.grid.area(1, 12, STAGE_TOP, STAGE_HEIGHT);
  return (
    <PreviewStage manifest={bigStatementManifest}>
      <div style={theme.grid.style(area)}>
        <BigStatement
          text="Vaccines train your immune system before the real fight."
          highlight="before the real fight"
          width={area.width}
          height={area.height}
          startFrame={8}
          exitFrame={130}
        />
      </div>
    </PreviewStage>
  );
};

const DefinitionPreview: React.FC = () => {
  const area = theme.grid.area(2, 10, STAGE_TOP, STAGE_HEIGHT);
  return (
    <PreviewStage manifest={definitionManifest}>
      <div style={theme.grid.style(area)}>
        <Definition
          term="Photosynthesis"
          partOfSpeech="noun"
          pronunciation="/ˌfoʊ.toʊˈsɪn.θə.sɪs/"
          meaning="The process plants use to turn sunlight, water and carbon dioxide into sugar and oxygen."
          keyPhrase="sugar and oxygen."
          example="A leaf in sunlight is a tiny solar-powered sugar factory."
          width={area.width}
          height={area.height}
          startFrame={8}
        />
      </div>
    </PreviewStage>
  );
};

const KeyPointsPreview: React.FC = () => {
  const left = theme.grid.area(1, 6, STAGE_TOP + 60, STAGE_HEIGHT - 60);
  const right = theme.grid.area(7, 6, STAGE_TOP + 60, STAGE_HEIGHT - 60);
  return (
    <PreviewStage manifest={keyPointsManifest} single>
      <div style={theme.grid.style(left)}>
        <KeyPoints
          title="Why Python?"
          variant="numbered"
          valign="top"
          items={[
            { text: 'Reads like plain English', detail: 'Less syntax to learn' },
            { text: 'Huge library ecosystem', detail: 'Data, web, AI and more' },
            { text: 'Runs everywhere', detail: 'Windows, macOS, Linux' },
          ]}
          width={left.width}
          height={left.height}
          startFrame={6}
        />
      </div>
      <div style={theme.grid.style(right)}>
        <KeyPoints
          title="Before you swim"
          variant="checklist"
          valign="top"
          items={['Warm up for 5 minutes', 'Check the water depth', 'Swim with a buddy', 'Stay hydrated']}
          width={right.width}
          height={right.height}
          startFrame={40}
        />
      </div>
    </PreviewStage>
  );
};

const QuotePreview: React.FC = () => {
  const area = theme.grid.area(2, 10, STAGE_TOP, STAGE_HEIGHT);
  return (
    <PreviewStage manifest={quoteManifest}>
      <div style={theme.grid.style(area)}>
        <Quote
          quote="Nothing in life is to be feared, it is only to be understood. Now is the time to understand more, so that we may fear less."
          highlight="only to be understood."
          source="Marie Curie"
          role="Physicist and chemist, two-time Nobel laureate"
          width={area.width}
          height={area.height}
          startFrame={8}
          exitFrame={140}
        />
      </div>
    </PreviewStage>
  );
};

const FormulaPreview: React.FC = () => {
  const top = theme.grid.area(1, 12, STAGE_TOP, STAGE_HEIGHT / 2);
  const bottom = theme.grid.area(1, 12, STAGE_TOP + STAGE_HEIGHT / 2, STAGE_HEIGHT / 2);
  return (
    <PreviewStage manifest={formulaManifest} single>
      <div style={theme.grid.style(top)}>
        <Formula
          title="Photosynthesis"
          terms={[
            { text: '6CO₂', label: 'carbon dioxide' },
            '+',
            { text: '6H₂O', label: 'water' },
            '→',
            { text: 'C₆H₁₂O₆', label: 'glucose', highlight: true },
            '+',
            { text: '6O₂', label: 'oxygen' },
          ]}
          width={top.width}
          height={top.height}
          startFrame={6}
        />
      </div>
      <div style={theme.grid.style(bottom)}>
        <Formula
          title="Newton's second law"
          font="mono"
          terms={[
            { text: 'F', label: 'force' },
            '=',
            { text: 'm', label: 'mass' },
            '×',
            { text: 'a', label: 'acceleration', highlight: true },
          ]}
          width={bottom.width}
          height={bottom.height}
          startFrame={50}
        />
      </div>
    </PreviewStage>
  );
};

const BodyPreview: React.FC = () => (
  <PreviewStage manifest={bodyManifest}>
    <div style={{ position: 'absolute', left: 96, top: 220, width: 1728, height: 640, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Body keyPhrase="train the immune system" text="Vaccines train the immune system. A harmless piece of the virus is shown to the body. Next time the real one arrives, the response is fast." width={1100} size="h3" startFrame={8} />
    </div>
  </PreviewStage>
);

const CalloutPreview: React.FC = () => (
  <PreviewStage manifest={calloutManifest}>
    <div style={{ position: 'absolute', left: 96, top: 220, width: 1728, height: 640, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Callout keyPhrase="only remember one password" label="Key takeaway" icon="lightbulb" text="A password manager means you only remember one password." width={1100} startFrame={8} />
    </div>
  </PreviewStage>
);

const titleItems = [
  { icon: 'sun', label: 'Light' },
  { icon: 'droplet', label: 'Water' },
  { icon: 'cloud', label: 'Clouds' },
];

const TitleSceneCenterPreview: React.FC = () => (
  <PreviewStage manifest={titleSceneManifest}>
    <div style={{ position: 'absolute', left: 96, top: 220, width: 1728, height: 640, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <TitleScene title="How the Water Cycle Works" subtitle="From sea to sky and back again" items={titleItems} width={1500} height={640} startFrame={6} />
    </div>
  </PreviewStage>
);

const TitleSceneLeftPreview: React.FC = () => (
  <PreviewStage manifest={titleSceneManifest}>
    <div style={{ position: 'absolute', left: 96, top: 220, width: 1728, height: 640, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <TitleScene layout="left" title="How the Water Cycle Works" subtitle="From sea to sky and back again" items={titleItems.slice(0, 2)} width={1500} height={640} startFrame={6} />
    </div>
  </PreviewStage>
);

const TitleSceneSplitPreview: React.FC = () => (
  <PreviewStage manifest={titleSceneManifest}>
    <div style={{ position: 'absolute', left: 96, top: 220, width: 1728, height: 640, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <TitleScene layout="split" title="How the Water Cycle Works" subtitle="From sea to sky and back again" items={titleItems.slice(0, 2)} width={1500} height={640} startFrame={6} />
    </div>
  </PreviewStage>
);

const sceneCode = `def greet(name):
    message = f"Hello, {name}!"
    print(message)

greet("Ada")`;

const CodeSceneNotesPreview: React.FC = () => (
  <PreviewStage manifest={codeSceneManifest}>
    <div style={{ ...theme.grid.style(theme.grid.area(1, 12, STAGE_TOP, STAGE_HEIGHT)), display: 'flex', alignItems: 'center' }}>
      <CodeScene
        title="greet.py"
        language="python"
        code={sceneCode}
        notes={['A function takes one input', 'An f-string builds the text', 'The call passes "Ada" in']}
        width={1728}
        height={420}
        startFrame={6}
      />
    </div>
  </PreviewStage>
);

const CodeSceneSplitPreview: React.FC = () => (
  <PreviewStage manifest={codeSceneManifest}>
    <div style={{ ...theme.grid.style(theme.grid.area(1, 12, STAGE_TOP, STAGE_HEIGHT)), display: 'flex', alignItems: 'center' }}>
      <CodeScene
        layout="split"
        title="greet.py"
        language="python"
        code={sceneCode}
        output={[
          { kind: 'command', text: 'python greet.py' },
          { kind: 'output', text: 'Hello, Ada!' },
        ]}
        width={1728}
        height={420}
        startFrame={6}
      />
    </div>
  </PreviewStage>
);

const CodeBlockPreview: React.FC = () => {
  const area = theme.grid.area(3, 8, STAGE_TOP, STAGE_HEIGHT);
  return (
    <PreviewStage manifest={codeBlockManifest}>
      <div style={{ ...theme.grid.style(area), display: 'flex', alignItems: 'center' }}>
        <CodeBlock
          title="fibonacci.py"
          language="python"
          code={`# Return the first n Fibonacci numbers
def fibonacci(n):
    a, b = 0, 1
    result = []
    for _ in range(n):
        result.append(a)
        a, b = b, a + b
    return result

print(fibonacci(10))`}
          highlightLines={[7]}
          charsPerFrame={2.4}
          width={area.width}
          startFrame={6}
        />
      </div>
    </PreviewStage>
  );
};

const ProsConsPreview: React.FC = () => {
  const area = theme.grid.area(2, 10, STAGE_TOP, STAGE_HEIGHT);
  return (
    <PreviewStage manifest={prosConsManifest}>
      <div style={theme.grid.style(area)}>
        <ProsCons
          title="Solar power at home"
          pros={['Free energy after install', 'Cuts household emissions', 'Low maintenance']}
          cons={['High upfront cost', 'Weaker on cloudy days', 'Needs roof space']}
          width={area.width}
          height={area.height}
          startFrame={6}
          exitFrame={135}
        />
      </div>
    </PreviewStage>
  );
};


// ─── kinetic-type ───────────────────────────────────────────────────────────

const KINETIC_SLOTS: { preset: KineticPreset; text: string; highlight?: string; swap?: { word: string; to: string } }[][] = [
  [
    { preset: 'pop-words', text: 'Your data travels 20,000 km', highlight: '20,000 km' },
    { preset: 'slide-stack', text: 'Faster. Cheaper. Everywhere.' },
  ],
  [
    { preset: 'scale-punch', text: 'Every. Single. Click.', highlight: 'Click.' },
    { preset: 'typewriter-bold', text: 'ping example.com' },
  ],
  [
    { preset: 'split-reveal', text: 'Nothing online is free', highlight: 'free' },
    { preset: 'wave', text: 'Packets everywhere' },
  ],
  [
    { preset: 'rotate-in', text: 'Meet the router', highlight: 'router' },
    { preset: 'highlight-swap', text: 'Bandwidth is cheap', swap: { word: 'cheap', to: 'precious' } },
  ],
];

const KineticTypePreview: React.FC = () => {
  const rowH = 400;
  const tops = [140, 140 + rowH + 20];
  return (
    <PreviewStage manifest={kineticTypeManifest}>
      {KINETIC_SLOTS.map((pair, s) =>
        pair.map((k, r) => {
          const start = s * 60 + 4 + r * 8;
          const area = theme.grid.area(1, 12, tops[r], rowH);
          return (
            <div key={`${s}-${r}`} style={theme.grid.style(area)}>
              <KineticType
                text={k.text}
                preset={k.preset}
                highlight={k.highlight}
                swap={k.swap ? { ...k.swap, at: start + 26 } : undefined}
                size="h1"
                width={area.width}
                height={area.height}
                startFrame={start}
                exitFrame={s === KINETIC_SLOTS.length - 1 ? undefined : start + 44}
              />
            </div>
          );
        }),
      )}
      <KineticLabels />
    </PreviewStage>
  );
};

/** Names the presets currently on screen (bottom-left). */
const KineticLabels: React.FC = () => {
  const frame = useCurrentFrame();
  const s = Math.min(KINETIC_SLOTS.length - 1, Math.floor(frame / 60));
  return (
    <div
      style={{
        position: 'absolute',
        left: theme.grid.marginX,
        bottom: theme.space(5),
        fontFamily: theme.fonts.mono,
        fontSize: theme.fontSizes.caption,
        color: theme.colors.textMuted,
      }}
    >
      top: <span style={{ color: theme.colors.primary }}>{KINETIC_SLOTS[s][0].preset}</span> · bottom:{' '}
      <span style={{ color: theme.colors.primary }}>{KINETIC_SLOTS[s][1].preset}</span>
    </div>
  );
};

// ─── source-tag ─────────────────────────────────────────────────────────────

const SourceTagPreview: React.FC = () => {
  const chart = theme.grid.area(1, 7, 230, 560);
  return (
    <PreviewStage manifest={sourceTagManifest}>
      <div
        style={{
          position: 'absolute',
          left: theme.grid.marginX,
          top: 150,
          color: theme.colors.text,
          fontFamily: theme.fonts.heading,
          fontSize: theme.fontSizes.h2,
          fontWeight: theme.fontWeights.bold,
        }}
      >
        People online worldwide (billions)
      </div>
      <div style={theme.grid.style(chart)}>
        <BarChart
          width={chart.width}
          height={chart.height}
          startFrame={6}
          data={[
            { label: '2005', value: 1.0 },
            { label: '2010', value: 2.0 },
            { label: '2015', value: 3.0 },
            { label: '2020', value: 4.6 },
            { label: '2024', value: 5.5, highlight: true },
          ]}
        />
      </div>
      <div style={{ position: 'absolute', left: theme.grid.marginX, top: chart.y + chart.height + theme.space(3) }}>
        <SourceTag variant="inline" source="ITU, 2024" detail="Facts and Figures" icon="book-open" startFrame={40} />
      </div>
      <div style={{ ...theme.grid.style(theme.grid.area(8, 5, 300, 420)), display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: theme.space(2) }}>
        <div style={{ color: theme.colors.primary, fontFamily: theme.fonts.heading, fontSize: theme.fontSizes.display, fontWeight: theme.fontWeights.bold, lineHeight: 1 }}>
          2.6B
        </div>
        <div style={{ color: theme.colors.textMuted, fontSize: theme.fontSizes.body }}>people are still offline</div>
      </div>
      <SourceTag variant="corner" corner="bottom-right" source="World Bank, 2024" icon="landmark" startFrame={70} />
      <SourceTag variant="footnote" label="Note" source="Internet user = used the internet in the last 3 months" icon="info" startFrame={95} />
    </PreviewStage>
  );
};

export const textPreviews: PreviewEntry[] = [
  { id: 'title-block', component: TitleBlockPreview, durationInFrames: 180 },
  { id: 'big-statement', component: BigStatementPreview, durationInFrames: 150 },
  { id: 'definition', component: DefinitionPreview, durationInFrames: 150 },
  { id: 'key-points', component: KeyPointsPreview, durationInFrames: 150 },
  { id: 'quote', component: QuotePreview, durationInFrames: 156 },
  { id: 'formula', component: FormulaPreview, durationInFrames: 150 },
  { id: 'code-block', component: CodeBlockPreview, durationInFrames: 180 },
  { id: 'body', component: BodyPreview, durationInFrames: 120 },
  { id: 'callout', component: CalloutPreview, durationInFrames: 100 },
  { id: 'title-scene', component: TitleSceneCenterPreview, durationInFrames: 120 },
  { id: 'title-scene-left', component: TitleSceneLeftPreview, durationInFrames: 120 },
  { id: 'title-scene-split', component: TitleSceneSplitPreview, durationInFrames: 120 },
  { id: 'code-scene-notes', component: CodeSceneNotesPreview, durationInFrames: 200 },
  { id: 'code-scene-split', component: CodeSceneSplitPreview, durationInFrames: 200 },
  { id: 'pros-cons', component: ProsConsPreview, durationInFrames: 150 },
  { id: 'kinetic-type', component: KineticTypePreview, durationInFrames: 240 },
  { id: 'source-tag', component: SourceTagPreview, durationInFrames: 150 },
];
