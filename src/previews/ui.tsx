import React from 'react';
import { AbsoluteFill } from 'remotion';
import { theme } from '../theme/theme';
import { PreviewStage, type PreviewEntry } from './PreviewStage';
import { sceneMode } from './sceneMode';
import { ChatThread, manifest as chatThreadManifest } from '../components/ui/ChatThread';
import { SpeechBubble, manifest as speechBubbleManifest } from '../components/ui/SpeechBubble';
import { Notification, manifest as notificationManifest } from '../components/ui/Notification';
import { SearchBar, manifest as searchBarManifest } from '../components/ui/SearchBar';
import { Terminal, manifest as terminalManifest } from '../components/ui/Terminal';
import { ProgressBar, manifest as progressBarManifest } from '../components/ui/ProgressBar';
import { StateChip, manifest as stateChipManifest } from '../components/ui/StateChip';
import { Loading, manifest as loadingManifest } from '../components/ui/Loading';
import { Rating, manifest as ratingManifest } from '../components/ui/Rating';
import { Testimonial, manifest as testimonialManifest } from '../components/ui/Testimonial';
import { Badge, manifest as badgeManifest } from '../components/ui/Badge';
import { QuizCard, manifest as quizCardManifest } from '../components/ui/QuizCard';
import { Flashcard, manifest as flashcardManifest } from '../components/ui/Flashcard';
import { Countdown, manifest as countdownManifest } from '../components/ui/Countdown';
import { AvatarGroup, manifest as avatarGroupManifest } from '../components/ui/AvatarGroup';
import { KeyValueList, manifest as keyValueListManifest } from '../components/ui/KeyValueList';
import { Avatar } from '../components/ui/uiKit';

/** Top of the usable stage, below the metadata strip. */
const STAGE_TOP = 140;

/** Small mono tag naming a variant. */
const Tag: React.FC<{ children: React.ReactNode }> = ({ children }) => sceneMode.on ? null : (
  <div
    style={{
      alignSelf: 'flex-start',
      fontFamily: theme.fonts.mono,
      fontSize: theme.fontSizes.caption,
      color: theme.colors.textMuted,
      border: `${theme.strokeWidth / 2}px solid ${theme.colors.border}`,
      borderRadius: theme.radius / 2,
      padding: `${theme.space(0.5)}px ${theme.space(1.5)}px`,
      whiteSpace: 'nowrap',
    }}
  >
    {children}
  </div>
);

/** Lays variants out side by side in the area below the metadata strip. */
const Row: React.FC<{ children: React.ReactNode; gap?: number; align?: 'flex-start' | 'center' | 'stretch'; wrap?: boolean }> = ({
  children,
  gap = theme.space(6),
  align = 'flex-start',
  wrap = false,
}) => (
  <AbsoluteFill
    style={{
      top: STAGE_TOP,
      bottom: theme.grid.marginY / 2,
      left: theme.grid.marginX,
      right: theme.grid.marginX,
      width: 'auto',
      height: 'auto',
      flexDirection: 'row',
      flexWrap: wrap ? 'wrap' : 'nowrap',
      alignItems: align,
      alignContent: 'center',
      justifyContent: 'center',
      gap,
    }}
  >
    {sceneMode.on ? React.Children.toArray(children).slice(0, 1) : children}
  </AbsoluteFill>
);

/** One tagged variant column. */
const Variant: React.FC<{ tag: string; width?: number; height?: number; center?: boolean; children: React.ReactNode }> = ({
  tag,
  width,
  height,
  center = false,
  children,
}) => (
  <div style={{ width, height, display: 'flex', flexDirection: 'column', gap: theme.space(3), position: 'relative' }}>
    <Tag>{tag}</Tag>
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: center ? 'center' : 'stretch', justifyContent: center ? 'center' : 'flex-start' }}>
      {children}
    </div>
  </div>
);

// ─── 1. chat-thread ─────────────────────────────────────────────────────────

const ChatThreadPreview: React.FC = () => (
  <PreviewStage manifest={chatThreadManifest}>
    <Row gap={theme.space(8)}>
      <Variant tag="size: md · avatars: on" width={780}>
        <ChatThread
          width={780}
          startFrame={8}
          left={{ name: 'Helper Bot', icon: 'bot' }}
          right={{ name: 'Maya Rao' }}
          messages={[
            { side: 'right', text: 'Why is the sky blue?', typing: false },
            { side: 'left', text: 'Sunlight is a mix of every colour. Air scatters the blue part the most.' },
            { side: 'right', text: 'So why are sunsets red?' },
            { side: 'left', text: 'At sunset the light crosses more air. The blue is scattered away, so red is what reaches you.' },
          ]}
        />
      </Variant>
      <Variant tag="size: lg · avatars: off" width={780}>
        <ChatThread
          width={780}
          size="lg"
          showAvatars={false}
          startFrame={30}
          messages={[
            { side: 'left', text: 'Is your order number on the email?' },
            { side: 'right', text: 'Yes — #48213' },
            { side: 'left', text: 'Found it. Your parcel arrives on Friday.' },
          ]}
        />
      </Variant>
    </Row>
  </PreviewStage>
);

// ─── 2. speech-bubble ───────────────────────────────────────────────────────

const SpeechBubblePreview: React.FC = () => {
  const bubbles = [
    { variant: 'speech', tail: 'bottom-left', text: 'Plants make their own food from sunlight.', name: 'Ana Ortiz', at: 6 },
    { variant: 'thought', tail: 'bottom-right', text: 'Wait… so where does the sugar go?', name: 'Ben Lee', at: 30 },
    { variant: 'shout', tail: 'bottom-left', text: 'It stores it as starch!', name: 'Chloe Kim', at: 56 },
    { variant: 'whisper', tail: 'bottom-right', text: 'and it releases oxygen while doing it', name: 'Dev Shah', at: 82 },
  ] as const;
  const w = 380;
  return (
    <PreviewStage manifest={speechBubbleManifest}>
      <Row gap={theme.space(6)} align="center">
        {bubbles.map((b, i) => (
          <Variant key={b.variant} tag={`${b.variant} · tail: ${b.tail}`} width={w} height={480}>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
              <SpeechBubble text={b.text} variant={b.variant} tail={b.tail} width={w} startFrame={b.at} />
              <div style={{ alignSelf: b.tail === 'bottom-left' ? 'flex-start' : 'flex-end', margin: `${theme.space(1)}px ${theme.space(1)}px 0` }}>
                <Avatar name={b.name} size={theme.space(12)} index={i} />
              </div>
            </div>
          </Variant>
        ))}
      </Row>
    </PreviewStage>
  );
};

// ─── 3. notification ────────────────────────────────────────────────────────

const NotificationPreview: React.FC = () => (
  <PreviewStage manifest={notificationManifest}>
    <Row gap={theme.space(8)}>
      <Variant tag="from: top · info | success | warning | error" width={760}>
        <Notification
          width={760}
          startFrame={8}
          items={[
            { variant: 'info', title: 'Update available', body: 'Version 4.2 adds offline maps.', meta: 'now' },
            { variant: 'success', title: 'Payment received', body: '₹1,499 from Kiran Traders was added to your balance.', meta: '1m', at: 22 },
            { variant: 'warning', title: 'Storage almost full', body: 'Only 1.2 GB left on this device.', meta: '5m', at: 44 },
            { variant: 'error', title: 'Upload failed', body: 'Check your connection and try again.', meta: '8m', at: 66 },
          ]}
        />
      </Variant>
      <Variant tag="from: right · custom icons" width={620}>
        <Notification
          width={620}
          from="right"
          startFrame={30}
          items={[
            { title: 'New message', body: 'Priya: “Are we still on for 5?”', icon: 'message-circle', meta: 'now' },
            { variant: 'success', title: 'Goal reached', body: 'You walked 10,000 steps today.', icon: 'footprints', at: 30 },
            { variant: 'warning', title: 'Battery at 15%', icon: 'battery-low', at: 60 },
          ]}
        />
      </Variant>
    </Row>
  </PreviewStage>
);

// ─── 4. search-bar ──────────────────────────────────────────────────────────

const SearchBarPreview: React.FC = () => (
  <PreviewStage manifest={searchBarManifest}>
    <Row gap={theme.space(8)}>
      <Variant tag="highlight: one-result" width={860}>
        <SearchBar
          width={860}
          startFrame={8}
          query="how do vaccines work"
          highlightIndex={0}
          results={[
            { title: 'How vaccines train your immune system', subtitle: 'who.int · explainer · 4 min read', icon: 'shield-check' },
            { title: 'Vaccine — Encyclopedia entry', subtitle: 'encyclopedia.org · history, types, safety', icon: 'book-open' },
            { title: 'Video: Vaccines in 3 minutes', subtitle: 'learnhub.tv · 2.1M views', icon: 'circle-play' },
            { title: 'mRNA vs traditional vaccines', subtitle: 'sciencedaily.com · comparison', icon: 'flask-conical' },
          ]}
        />
      </Variant>
      <Variant tag="icon: map-pin · no highlight" width={720}>
        <SearchBar
          width={720}
          startFrame={40}
          icon="map-pin"
          placeholder="Where to?"
          query="coffee near me"
          results={[
            { title: 'Blue Tokai Roasters', subtitle: '350 m · open until 9 pm', icon: 'coffee' },
            { title: 'Third Wave Coffee', subtitle: '600 m · open until 11 pm', icon: 'coffee' },
            { title: 'Corner Café', subtitle: '1.1 km · closes soon', icon: 'coffee' },
          ]}
        />
      </Variant>
    </Row>
  </PreviewStage>
);

// ─── 5. terminal ────────────────────────────────────────────────────────────

const TerminalPreview: React.FC = () => (
  <PreviewStage manifest={terminalManifest}>
    <Row gap={theme.space(6)}>
      <Variant tag="command → output → success" width={880}>
        <Terminal
          width={880}
          title="~/projects/weather-app"
          startFrame={8}
          lines={[
            { kind: 'comment', text: '# install and start the app' },
            { kind: 'command', text: 'npm install' },
            { kind: 'output', text: 'added 214 packages in 6s' },
            { kind: 'command', text: 'npm run build' },
            { kind: 'output', text: 'compiling 38 modules…' },
            { kind: 'output', text: 'bundle size: 142 kB' },
            { kind: 'success', text: '✓ build finished in 2.4s' },
            { kind: 'command', text: 'npm start' },
            { kind: 'success', text: '✓ server ready on localhost:3000' },
          ]}
        />
      </Variant>
      <Variant tag="error line · rows: 5 (scrolls)" width={780}>
        <Terminal
          width={780}
          title="python"
          prompt=">"
          rows={5}
          startFrame={30}
          lines={[
            { kind: 'command', text: 'python train.py --epochs 3' },
            { kind: 'output', text: 'epoch 1/3   loss 0.82' },
            { kind: 'output', text: 'epoch 2/3   loss 0.47' },
            { kind: 'output', text: 'epoch 3/3   loss 0.31' },
            { kind: 'success', text: 'model saved to ./model.pt' },
            { kind: 'command', text: 'python predict.py cat.jpg' },
            { kind: 'error', text: 'FileNotFoundError: cat.jpg' },
          ]}
        />
      </Variant>
    </Row>
  </PreviewStage>
);

// ─── 6. progress-bar ────────────────────────────────────────────────────────

const ProgressBarPreview: React.FC = () => (
  <PreviewStage manifest={progressBarManifest}>
    <Row gap={theme.space(8)} wrap>
      <Variant tag="bar" width={760} height={330}>
        <ProgressBar
          width={760}
          startFrame={8}
          items={[
            { label: 'Reading', value: 86 },
            { label: 'Maths', value: 64, color: theme.colors.secondary },
            { label: 'Science', value: 72, color: theme.colors.positive },
          ]}
        />
      </Variant>
      <Variant tag="segmented · value-of-max" width={760} height={330}>
        <ProgressBar
          width={760}
          variant="segmented"
          valueFormat="value-of-max"
          startFrame={20}
          items={[
            { label: 'Lessons completed', value: 7, max: 10 },
            { label: 'Daily streak', value: 4, max: 10, color: theme.colors.secondary },
          ]}
        />
      </Variant>
      <Variant tag="circular" width={760} height={330}>
        <ProgressBar
          width={760}
          variant="circular"
          startFrame={32}
          items={[
            { label: 'Battery', value: 78, color: theme.colors.positive },
            { label: 'Storage used', value: 45 },
            { label: 'Download', value: 92, color: theme.colors.secondary },
          ]}
        />
      </Variant>
      <Variant tag="steps · current: 2" width={760} height={330}>
        <div style={{ paddingTop: theme.space(5) }}>
          <ProgressBar
            width={760}
            variant="steps"
            current={2}
            startFrame={44}
            items={[{ label: 'Order placed' }, { label: 'Packed' }, { label: 'Shipped' }, { label: 'Delivered' }]}
          />
        </div>
      </Variant>
    </Row>
  </PreviewStage>
);

// ─── 7. state-chip ──────────────────────────────────────────────────────────

const StateChipPreview: React.FC = () => (
  <PreviewStage manifest={stateChipManifest}>
    <Row gap={theme.space(10)} wrap align="center">
      <Variant tag="pill · idle → loading → success" width={560} height={300} center>
        <StateChip
          size="lg"
          startFrame={8}
          caption="A request that works"
          states={[
            { at: 0, state: 'idle', label: 'Ready' },
            { at: 40, state: 'loading', label: 'Sending…' },
            { at: 100, state: 'success', label: 'Delivered' },
          ]}
        />
      </Variant>
      <Variant tag="pill · idle → loading → error" width={560} height={300} center>
        <StateChip
          size="lg"
          startFrame={14}
          caption="A request that fails"
          states={[
            { at: 0, state: 'idle', label: 'Ready' },
            { at: 40, state: 'loading', label: 'Sending…' },
            { at: 100, state: 'error', label: 'Timed out' },
          ]}
        />
      </Variant>
      <Variant tag="toggle · off → on" width={560} height={300} center>
        <StateChip
          variant="toggle"
          size="lg"
          startFrame={20}
          states={[
            { at: 0, state: 'off', label: 'Dark mode off' },
            { at: 50, state: 'on', label: 'Dark mode on' },
          ]}
        />
      </Variant>
      <Variant tag="toggle · on → off · size: md" width={560} height={300} center>
        <StateChip
          variant="toggle"
          startFrame={26}
          states={[
            { at: 0, state: 'on', label: 'Notifications on' },
            { at: 80, state: 'off', label: 'Notifications off' },
          ]}
        />
      </Variant>
    </Row>
  </PreviewStage>
);

// ─── 8. loading ─────────────────────────────────────────────────────────────

const LoadingPreview: React.FC = () => (
  <PreviewStage manifest={loadingManifest}>
    <Row gap={theme.space(7)} align="center">
      <Variant tag="spinner" width={300} height={520} center>
        <Loading variant="spinner" label="Processing" startFrame={6} />
      </Variant>
      <Variant tag="dots" width={300} height={520} center>
        <Loading variant="dots" label="Thinking" startFrame={12} />
      </Variant>
      <Variant tag="skeleton · lines: 5" width={440} height={520} center>
        <Loading variant="skeleton" size={440} lines={5} label="Writing answer" startFrame={18} />
      </Variant>
      <Variant tag="shimmer" width={480} height={520} center>
        <Loading variant="shimmer" size={480} lines={2} startFrame={24} />
      </Variant>
    </Row>
  </PreviewStage>
);

// ─── 9. rating ──────────────────────────────────────────────────────────────

const RatingPreview: React.FC = () => (
  <PreviewStage manifest={ratingManifest}>
    <Row gap={theme.space(5)} align="center">
      <Variant tag="stars" width={380} height={460} center>
        <Rating value={4.5} label="App Store rating" count="12,480 reviews" startFrame={8} />
      </Variant>
      <Variant tag="hearts" width={380} height={460} center>
        <Rating variant="hearts" value={3.5} label="Lives left" count="halves supported" startFrame={18} />
      </Variant>
      <Variant tag="thumbs" width={420} height={460} center>
        <Rating variant="thumbs" value={87} label="Would recommend" count="2,104 votes" startFrame={28} />
      </Variant>
      <Variant tag="score-out-of-10" width={380} height={460} center>
        <Rating variant="score-out-of-10" value={8.4} label="Critic score" count="based on 62 reviews" startFrame={38} />
      </Variant>
    </Row>
  </PreviewStage>
);

// ─── 10. testimonial ────────────────────────────────────────────────────────

const TestimonialPreview: React.FC = () => (
  <PreviewStage manifest={testimonialManifest}>
    <Row gap={theme.space(6)} align="center">
      <Variant tag="card" width={540} height={600}>
        <Testimonial
          width={540}
          startFrame={8}
          quote="We cut our monthly reporting from two days to twenty minutes."
          name="Sara Menon"
          role="Finance lead, Northwind"
          rating={5}
        />
      </Variant>
      <Variant tag="bubble" width={540} height={600}>
        <Testimonial
          variant="bubble"
          width={540}
          startFrame={24}
          color={theme.colors.secondary}
          quote="My students finally ask questions instead of copying notes."
          name="Daniel Okafor"
          role="Physics teacher"
          rating={4.5}
        />
      </Variant>
      <Variant tag="spotlight" width={540} height={600}>
        <Testimonial
          variant="spotlight"
          width={540}
          startFrame={40}
          color={theme.colors.positive}
          quote="It paid for itself in the first week."
          name="Lin Wei"
          role="Founder, Kite Studio"
          rating={5}
        />
      </Variant>
    </Row>
  </PreviewStage>
);

// ─── 11. badge ──────────────────────────────────────────────────────────────

const BadgePreview: React.FC = () => (
  <PreviewStage manifest={badgeManifest}>
    <Row gap={theme.space(4)} align="center">
      <Variant tag="verified" width={280} height={480} center>
        <Badge variant="verified" label="Verified source" startFrame={6} />
      </Variant>
      <Variant tag="award" width={280} height={480} center>
        <Badge variant="award" label="Best in class" startFrame={16} />
      </Variant>
      <Variant tag="ribbon" width={420} height={480} center>
        <Badge variant="ribbon" label="Top rated" startFrame={26} />
      </Variant>
      <Variant tag="new" width={280} height={480} center>
        <Badge variant="new" startFrame={36} />
      </Variant>
      <Variant tag="number-rosette" width={280} height={480} center>
        <Badge variant="number-rosette" number={1} label="Most spoken language" startFrame={46} />
      </Variant>
    </Row>
  </PreviewStage>
);

// ─── 12. quiz-card ──────────────────────────────────────────────────────────

const QuizCardPreview: React.FC = () => (
  <PreviewStage manifest={quizCardManifest}>
    <Row gap={theme.space(6)}>
      <Variant tag="pick: wrong-then-correct" width={830}>
        <QuizCard
          width={830}
          startFrame={8}
          kicker="Question 1 of 5"
          question="Which planet has the most moons?"
          options={['Jupiter', 'Saturn', 'Uranus', 'Neptune']}
          selectedIndex={0}
          correctIndex={1}
          selectAt={60}
          revealAt={92}
          explanation="Saturn has 146 confirmed moons — Jupiter is second with 95."
        />
      </Variant>
      <Variant tag="pick: correct · columns: 2" width={830}>
        <QuizCard
          width={830}
          columns={2}
          startFrame={24}
          kicker="True or false"
          question="Lightning never strikes the same place twice."
          options={['True', 'False']}
          selectedIndex={1}
          correctIndex={1}
          selectAt={70}
          revealAt={100}
          explanation="False. The Empire State Building is hit about 20 times a year."
        />
      </Variant>
    </Row>
  </PreviewStage>
);

// ─── 13. flashcard ──────────────────────────────────────────────────────────

const FlashcardPreview: React.FC = () => (
  <PreviewStage manifest={flashcardManifest}>
    <Row gap={theme.space(5)} align="center">
      <Variant tag="axis: y" width={540}>
        <Flashcard
          width={540}
          height={400}
          startFrame={8}
          flipAt={50}
          front={{ label: 'Term', text: 'Photosynthesis', icon: 'leaf' }}
          back={{ label: 'Meaning', text: 'How plants turn light into food', detail: 'light + water + CO₂ → sugar + oxygen' }}
        />
      </Variant>
      <Variant tag="axis: x" width={540}>
        <Flashcard
          width={540}
          height={400}
          axis="x"
          startFrame={18}
          flipAt={74}
          front={{ label: 'Question', text: 'What is the capital of Australia?' }}
          back={{ label: 'Answer', text: 'Canberra', detail: 'not Sydney — a common mix-up', icon: 'map-pin' }}
        />
      </Variant>
      <Variant tag="flipBack: on" width={540}>
        <Flashcard
          width={540}
          height={400}
          startFrame={28}
          flipAt={40}
          flipBackAt={120}
          front={{ label: 'Myth', text: 'We only use 10% of our brain', icon: 'brain' }}
          back={{ label: 'Fact', text: 'We use virtually all of it', detail: 'just not every region at once' }}
        />
      </Variant>
    </Row>
  </PreviewStage>
);

// ─── 14. countdown ──────────────────────────────────────────────────────────

const CountdownPreview: React.FC = () => (
  <PreviewStage manifest={countdownManifest}>
    <Row gap={theme.space(7)} align="center">
      <Variant tag="ring · sweep: per-tick" width={380} height={560} center>
        <Countdown from={3} endLabel="Go!" label="Pause and guess" startFrame={8} />
      </Variant>
      <Variant tag="flip-digits · mm:ss" width={600} height={560} center>
        <Countdown variant="flip-digits" format="mm:ss" from={65} tickFrames={12} size={600} label="Time left in the exam" startFrame={8} />
      </Variant>
      <Variant tag="bar · seconds" width={540} height={560} center>
        <Countdown variant="bar" from={10} tickFrames={12} size={540} label="Time to answer" endLabel="Time's up" startFrame={8} />
      </Variant>
    </Row>
  </PreviewStage>
);

// ─── 15. avatar-group ───────────────────────────────────────────────────────

const PEOPLE = [
  'Asha Nair',
  'Ben Carter',
  'Chen Li',
  'Dana Novak',
  'Elif Kaya',
  'Farid Aziz',
  'Grace Obi',
  'Hiro Sato',
  'Ines Lopez',
  'Jonas Berg',
  'Kavya Iyer',
  'Liam Walsh',
].map((name) => ({ name }));

const AvatarGroupPreview: React.FC = () => (
  <PreviewStage manifest={avatarGroupManifest}>
    <Row gap={theme.space(8)} align="center" wrap>
      <Variant tag="row · names: on · highlight: [0, 2, 3]" width={760} height={340} center>
        <AvatarGroup people={PEOPLE.slice(0, 5)} highlight={[0, 2, 3]} showNames caption="3 out of 5 people prefer video" startFrame={8} />
      </Variant>
      <Variant tag="stack · max: 5 → +N" width={760} height={340} center>
        <AvatarGroup people={PEOPLE} layout="stack" max={5} highlight={1} highlightAt={60} caption="Ben and 11 others joined" startFrame={20} />
      </Variant>
      <Variant tag="grid · columns: 6" width={900} height={400} center>
        <AvatarGroup people={PEOPLE} layout="grid" columns={6} size={88} highlight={[4, 9]} highlightAt={70} caption="2 in 12 are left-handed" startFrame={32} />
      </Variant>
    </Row>
  </PreviewStage>
);

// ─── 16. key-value-list ─────────────────────────────────────────────────────

const KeyValueListPreview: React.FC = () => (
  <PreviewStage manifest={keyValueListManifest}>
    <Row gap={theme.space(8)}>
      <Variant tag="frame: card · leaders: dots · icons" width={840}>
        <KeyValueList
          width={840}
          title="Quick facts: Mars"
          icon="orbit"
          startFrame={8}
          rows={[
            { label: 'Distance from Sun', value: '228 million km', icon: 'sun' },
            { label: 'Length of day', value: '24 h 37 min', icon: 'clock' },
            { label: 'Length of year', value: '687 Earth days', icon: 'calendar' },
            { label: 'Moons', value: '2', icon: 'moon', highlight: true },
            { label: 'Average temperature', value: '−63 °C', icon: 'thermometer' },
            { label: 'Gravity', value: '38% of Earth', icon: 'arrow-down-to-line' },
          ]}
        />
      </Variant>
      <Variant tag="frame: bare · leaders: line" width={680}>
        <KeyValueList
          width={680}
          bare
          leaders="line"
          title="Blue whale"
          startFrame={30}
          rows={[
            { label: 'Length', value: 'up to 30 m' },
            { label: 'Weight', value: '150 tonnes', highlight: true },
            { label: 'Lifespan', value: '80–90 years' },
            { label: 'Diet', value: 'krill' },
            { label: 'Top speed', value: '50 km/h' },
          ]}
        />
      </Variant>
    </Row>
  </PreviewStage>
);

export const uiPreviews: PreviewEntry[] = [
  { id: chatThreadManifest.name, component: ChatThreadPreview, durationInFrames: 210 },
  { id: speechBubbleManifest.name, component: SpeechBubblePreview, durationInFrames: 150 },
  { id: notificationManifest.name, component: NotificationPreview, durationInFrames: 150 },
  { id: searchBarManifest.name, component: SearchBarPreview, durationInFrames: 180 },
  { id: terminalManifest.name, component: TerminalPreview, durationInFrames: 210 },
  { id: progressBarManifest.name, component: ProgressBarPreview, durationInFrames: 150 },
  { id: stateChipManifest.name, component: StateChipPreview, durationInFrames: 180 },
  { id: loadingManifest.name, component: LoadingPreview, durationInFrames: 150 },
  { id: ratingManifest.name, component: RatingPreview, durationInFrames: 150 },
  { id: testimonialManifest.name, component: TestimonialPreview, durationInFrames: 150 },
  { id: badgeManifest.name, component: BadgePreview, durationInFrames: 120 },
  { id: quizCardManifest.name, component: QuizCardPreview, durationInFrames: 210 },
  { id: flashcardManifest.name, component: FlashcardPreview, durationInFrames: 180 },
  { id: countdownManifest.name, component: CountdownPreview, durationInFrames: 150 },
  { id: avatarGroupManifest.name, component: AvatarGroupPreview, durationInFrames: 150 },
  { id: keyValueListManifest.name, component: KeyValueListPreview, durationInFrames: 180 },
];
