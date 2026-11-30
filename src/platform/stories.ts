import type { SceneContent } from './story';

export interface StoryDef {
  name: string;
  scenes: { id: string; text: string; content: SceneContent }[];
}

/**
 * Five ready-made stories. Each follows a small arc (hook, idea, how it works, proof, advice, close) and every scene carries its own
 * content, so the component shows what the narrator is saying. Change a scene's component and the same content is redrawn.
 */
export const STORIES: StoryDef[] = [
  {
    name: 'Why sleep is your superpower',
    scenes: [
      {
        id: 'title-block',
        text: 'Every night you switch off for about eight hours. It feels like nothing is happening. But this is when your body and brain do their most important work. So let us find out why sleep is your superpower.',
        content: { kicker: 'Health explained', headline: 'Why sleep is your superpower', subtitle: 'What happens while you are out cold, and why it matters' },
      },
      {
        id: 'big-statement',
        text: 'Think of your brain as a busy office. All day, memories pile up on the desk. At night, sleep is the cleaning crew: it sorts what matters, files it away, and clears out the rest.',
        content: { headline: 'Sleep is when your brain files the day away', highlight: 'files the day away' },
      },
      {
        id: 'cycle-diagram',
        text: 'A night is not one long block. It is a loop of about ninety minutes. First light sleep, then deep sleep where the body repairs itself, then dreaming sleep where the brain sorts memories, and a brief wake-up before it begins again.',
        content: {
          kicker: 'How it works',
          headline: 'One night is made of repeating cycles',
          center: '90-minute cycle',
          items: [
            { title: 'Light sleep', detail: 'Heart rate slows and the body relaxes', icon: 'moon' },
            { title: 'Deep sleep', detail: 'Muscles and immunity are repaired', icon: 'heart' },
            { title: 'Dream sleep', detail: 'The brain sorts memories', icon: 'brain' },
            { title: 'Brief waking', detail: 'A quiet moment before the next cycle', icon: 'sun' },
          ],
        },
      },
      {
        id: 'bar-chart',
        text: 'And you can see the difference. In tests like this, people who sleep seven or eight hours remember far more than people who cut it short. The numbers here are only illustrative, but the pattern is real: more sleep, better recall.',
        content: {
          kicker: 'What it changes',
          headline: 'Memory score by hours slept (illustrative)',
          items: [
            { title: '4 hours', value: 52 },
            { title: '5 hours', value: 61 },
            { title: '6 hours', value: 72 },
            { title: '7 hours', value: 88 },
            { title: '8 hours', value: 94 },
          ],
        },
      },
      {
        id: 'key-points',
        text: 'So how do you get better at it? Five small habits do most of the work. Keep a fixed bedtime. Dim the lights early. Put the phone away. Skip late coffee. And keep your room cool.',
        content: {
          kicker: 'What to do',
          headline: 'Five habits for better sleep',
          items: [
            { title: 'Keep a fixed bedtime', detail: 'The same time every night, even at weekends' },
            { title: 'Dim the lights early', detail: 'Bright light tells your brain it is still day' },
            { title: 'Put the phone away', detail: 'Screens keep your mind switched on' },
            { title: 'Skip late caffeine', detail: 'It stays in your body for hours' },
            { title: 'Keep the room cool', detail: 'Around 18 degrees suits most people' },
          ],
        },
      },
      {
        id: 'big-statement',
        text: 'Sleep is not time lost. It is the investment that makes every other hour better. So tonight, protect it like an important appointment.',
        content: { headline: 'Tonight, protect your sleep like an appointment', highlight: 'like an appointment' },
      },
    ],
  },
  {
    name: 'How a startup grows',
    scenes: [
      {
        id: 'title-block',
        text: 'Every company you know started the same way: with one idea, a tiny team and a lot of doubt. Here is how an idea grows into a business.',
        content: { kicker: 'Business', headline: 'From one idea to your first customers', subtitle: 'How small teams grow, step by step' },
      },
      {
        id: 'pros-cons',
        text: 'Starting small has a price, and a prize. You move fast, you hear directly from customers, and the vision is yours. But money is tight, nothing is certain, and the hours are long.',
        content: {
          headline: 'Starting small is a trade-off',
          pros: ['You move fast', 'You learn straight from customers', 'The vision is yours'],
          cons: ['Money is tight', 'Nothing is certain', 'The hours are long'],
        },
      },
      {
        id: 'process-steps',
        text: 'Teams that survive run one simple loop. Build a rough first version. Put it in front of real people. Learn what confuses or delights them. Fix one thing at a time. Then launch, and go round again.',
        content: {
          kicker: 'The loop',
          headline: 'Every startup runs the same loop',
          items: [
            { title: 'Build', detail: 'A rough first version', icon: 'hammer' },
            { title: 'Test', detail: 'Put it in front of real people', icon: 'users' },
            { title: 'Learn', detail: 'See what confuses or delights', icon: 'lightbulb' },
            { title: 'Fix', detail: 'Change one thing at a time', icon: 'wrench' },
            { title: 'Launch', detail: 'Share it, then repeat', icon: 'rocket' },
          ],
        },
      },
      {
        id: 'line-graph',
        text: 'Growth rarely arrives in a straight line. For months it looks painfully slow. Then the loop starts to compound, word spreads, and the curve bends upward all at once.',
        content: {
          kicker: 'What it looks like',
          headline: 'Weekly users, first year (illustrative)',
          items: [
            { title: 'Jan', value: 120 },
            { title: 'Mar', value: 310 },
            { title: 'May', value: 540 },
            { title: 'Jul', value: 980 },
            { title: 'Sep', value: 1900 },
            { title: 'Nov', value: 3300 },
          ],
        },
      },
      {
        id: 'funnel',
        text: 'But most people who visit will not stay. Of every ten thousand visitors, perhaps eighteen hundred sign up, six hundred use it, and one hundred and fifty pay. Each step is a place to improve.',
        content: {
          kicker: 'Where people drop off',
          headline: 'From visitor to paying customer',
          items: [
            { title: 'Visit the site', value: 10000 },
            { title: 'Sign up', value: 1800 },
            { title: 'Use it weekly', value: 600 },
            { title: 'Become a customer', value: 150 },
          ],
        },
      },
      {
        id: 'stat-counter',
        text: 'A year later, one hundred and fifty customers might not sound like much. But it is a team that knows who it serves and why. And that is the real foundation.',
        content: { stat: { value: 150, label: 'paying customers after the first year, and a team that knows why', delta: { value: 120, label: 'vs last quarter' } } },
      },
    ],
  },
  {
    name: 'The story of the internet',
    scenes: [
      {
        id: 'title-block',
        text: 'Today it is as normal as electricity. But the internet began as a handful of computers and a very simple question: could they talk to each other? This is how it grew up.',
        content: { kicker: 'Technology', headline: 'How the internet grew up', subtitle: 'From four computers to billions of people' },
      },
      {
        id: 'timeline',
        text: 'In 1969, four university computers sent the first message. In 1991, the first website went live. By 2004, people were sharing their lives on social networks. In 2007, the smartphone put it in every pocket. And now, anyone can talk to a computer in plain words.',
        content: {
          kicker: 'Timeline',
          headline: 'A short history',
          items: [
            { date: '1969', title: 'The first message', detail: 'Four university computers link up', icon: 'network' },
            { date: '1991', title: 'The first website', detail: 'The World Wide Web opens to the public', icon: 'globe' },
            { date: '2004', title: 'Social networks', detail: 'People start sharing their lives online', icon: 'users' },
            { date: '2007', title: 'The smartphone', detail: 'The internet moves into every pocket', icon: 'smartphone' },
            { date: '2022', title: 'AI assistants', detail: 'Anyone can talk to a computer in plain words', icon: 'sparkles' },
          ],
        },
      },
      {
        id: 'process-steps',
        text: 'Behind every click is a quick relay race. You type an address. A directory finds the right computer. Your request travels there. The server replies. And the page appears on your screen, all in a fraction of a second.',
        content: {
          kicker: 'Under the hood',
          headline: 'What happens when you open a web page',
          items: [
            { title: 'You type an address', detail: 'For example, a website name', icon: 'keyboard' },
            { title: 'A directory looks it up', detail: 'It finds the right computer', icon: 'search' },
            { title: 'Your request travels', detail: 'Across cables and networks', icon: 'send' },
            { title: 'The server replies', detail: 'It sends back the page', icon: 'server' },
            { title: 'The page appears', detail: 'Drawn on your screen', icon: 'monitor' },
          ],
        },
      },
      {
        id: 'stat-counter',
        text: 'And the result is staggering. About five and a half billion people now use the internet. That is roughly two out of every three humans on Earth.',
        content: { stat: { value: 5.5, suffix: 'B', label: 'people use the internet, two in every three humans', delta: { value: 4.2, label: 'vs 2023' } } },
      },
      {
        id: 'donut-ring',
        text: 'So where do we all go once we are online? Mostly to watch video, then to talk with friends, then to work and learn, with shopping and news making up the rest. These shares are illustrative.',
        content: {
          kicker: 'Where the time goes',
          headline: 'How people spend their time online (illustrative)',
          center: 'time online',
          items: [
            { title: 'Video', value: 40 },
            { title: 'Social', value: 25 },
            { title: 'Work and school', value: 20 },
            { title: 'Shopping', value: 10 },
            { title: 'News', value: 5 },
          ],
        },
      },
      {
        id: 'big-statement',
        text: 'Fifty years ago, nobody could have predicted any of this. The web is still young, and the best chapters may be the ones nobody has written yet.',
        content: { headline: 'The web is still young. The best chapters are ahead.', highlight: 'The best chapters are ahead.' },
      },
    ],
  },
  {
    name: 'Electric or petrol?',
    scenes: [
      {
        id: 'title-block',
        text: 'Choosing your next car feels like picking a side. Electric, petrol, or somewhere in between. Let us cut through the noise and make it simple.',
        content: { kicker: 'Decision guide', headline: 'Electric or petrol?', subtitle: 'How to choose your next car without the hype' },
      },
      {
        id: 'big-statement',
        text: 'Here is the honest answer. There is no best car for everyone. The right choice depends on how you drive, not on what is fashionable.',
        content: { headline: 'The right car depends on how you drive', highlight: 'how you drive' },
      },
      {
        id: 'comparison-table',
        text: 'Put them side by side. Electric cars have no tailpipe emissions and can charge at home, but they refuel slowest. Hybrids go the furthest and refuel in minutes. Petrol sits in between on range and costs the most to run.',
        content: {
          kicker: 'Side by side',
          headline: 'Three kinds of car, compared',
          table: {
            columns: ['Electric', 'Hybrid', 'Petrol'],
            highlight: 0,
            tag: 'Lowest running cost',
            rows: [
              { label: 'Zero tailpipe emissions', cells: [true, false, false] },
              { label: 'Range on a full tank or charge', cells: ['450 km', '900 km', '700 km'] },
              { label: 'Time to refuel', cells: ['30 min', '5 min', '5 min'] },
              { label: 'Cost per 100 km', cells: ['$4', '$7', '$11'] },
              { label: 'Charge at home', cells: [true, false, false] },
            ],
          },
        },
      },
      {
        id: 'bar-chart',
        text: 'The biggest gap is running cost. Driving a hundred kilometres can cost about four dollars in an electric car, seven in a hybrid, and eleven in a petrol car. Over years, that adds up. These figures are illustrative.',
        content: {
          kicker: 'The money',
          headline: 'Cost per 100 km (illustrative)',
          focus: 0,
          items: [
            { title: 'Electric', value: 4 },
            { title: 'Hybrid', value: 7 },
            { title: 'Petrol', value: 11 },
          ],
        },
      },
      {
        id: 'pros-cons',
        text: 'But cheaper to run is not the whole story. An electric car is quiet, smooth and cheap to fuel. It also costs more to buy, needs somewhere to charge, and long trips take planning.',
        content: {
          headline: 'The electric car, honestly',
          pros: ['Cheap to run', 'Quiet and smooth', 'No tailpipe emissions'],
          cons: ['Higher price today', 'Needs somewhere to charge', 'Long trips need planning'],
        },
      },
      {
        id: 'key-points',
        text: 'So ask yourself three questions. How far do you drive each day? Can you charge at home? And how often do you take long trips? Your answers will point to the right car.',
        content: {
          kicker: 'Your decision',
          headline: 'Ask yourself three things',
          items: [
            { title: 'How far do you drive each day?', detail: 'Short daily trips suit an electric car' },
            { title: 'Can you charge at home?', detail: 'A plug at home changes everything' },
            { title: 'How often do you take long trips?', detail: 'A hybrid is the safe middle' },
          ],
        },
      },
    ],
  },
  {
    name: 'The water cycle',
    scenes: [
      {
        id: 'title-block',
        text: 'The water in your glass is very, very old. It has fallen as rain, flowed down rivers, and drifted across the sky as clouds, many times over. This is the story of the water cycle.',
        content: { kicker: 'Science', headline: 'The water cycle', subtitle: 'How the same water travels around Earth, again and again' },
      },
      {
        id: 'donut-ring',
        text: 'First, where is all of it? Almost all of Earth\'s water, about ninety-seven percent, is salty and lives in the oceans. Around two percent is locked up as ice. And only about one percent is fresh water we can easily use.',
        content: {
          kicker: 'Where the water is',
          headline: 'Almost all of it is salty',
          center: 'Earth\'s water',
          items: [
            { title: 'Salt water', value: 97 },
            { title: 'Ice', value: 2 },
            { title: 'Fresh water', value: 1 },
          ],
        },
      },
      {
        id: 'cycle-diagram',
        text: 'And it never stops moving. The sun turns sea water into vapour. The vapour cools into clouds. The clouds drop rain or snow. And rivers carry the water back to the sea, ready to start again.',
        content: {
          kicker: 'How it moves',
          headline: 'Four steps, round and round',
          center: 'The water cycle',
          items: [
            { title: 'Evaporation', detail: 'The sun turns sea water into vapour', icon: 'sun' },
            { title: 'Condensation', detail: 'Vapour cools into cloud droplets', icon: 'cloud' },
            { title: 'Precipitation', detail: 'Droplets fall as rain or snow', icon: 'cloud-rain' },
            { title: 'Collection', detail: 'Rivers carry water back to the sea', icon: 'waves' },
          ],
        },
      },
      {
        id: 'definition',
        text: 'One of those steps has a name worth remembering. Precipitation. It simply means any water that falls from the clouds to the ground, whether that is rain, snow, sleet or hail.',
        content: {
          define: {
            term: 'Precipitation',
            partOfSpeech: 'noun',
            meaning: 'Water that falls from clouds to the ground as rain, snow, sleet or hail.',
            keyPhrase: 'rain, snow, sleet or hail.',
            example: 'A single storm cloud can drop millions of litres of rain.',
          },
        },
      },
      {
        id: 'stat-counter',
        text: 'And here is the amazing part. The water has been cycling like this for about four billion years. The same water, recycled again and again. Nothing new is ever added.',
        content: { stat: { value: 4, suffix: ' billion years', label: 'the water in your glass has been cycling, again and again' } },
      },
      {
        id: 'big-statement',
        text: 'So the next time you drink a glass of water, remember: every drop has already been a cloud, a river and a sea.',
        content: { headline: 'Every drop has already been a cloud, a river and a sea', highlight: 'a cloud, a river and a sea' },
      },
    ],
  },
];
