// Odometer use cases: one variant (V.odometer in stats-fx.js), fourteen explainer categories.
// Each use case is a preset: its own data, pace and guide text, written from what the viewer feels and expects.
// Brief: ODOMETER-USE-CASES.md.   Build pages + gallery: node make-odometer-pages.cjs
const it = (label, value, o = {}) => Object.assign({ label, value, prefix: '', suffix: '', delta: '', deltaLabel: '', icon: 'star', highlight: false }, o);

module.exports = [
  { id: 'milestone', file: 'od-01-milestone.html', cat: 'Startup · product', name: 'Milestone crossed',
    feel: 'Anticipation, then payoff. Viewers know a round number is coming and wait for the high digit to tick over.',
    expect: 'The reels to climb through the earlier marks and land exactly on the round milestone.',
    grouping: 'in', pace: 'normal',
    data: { kicker: 'Milestone', heading: 'Users on the app', metric: 'Registered users, all time', items: [
      it('users after the first year', '10000', { delta: '', deltaLabel: '' }),
      it('users after year two', '50000', { delta: '400', deltaLabel: 'in a year' }),
      it('users today: one lakh', '100000', { delta: '100', deltaLabel: 'vs last year', highlight: true })] },
    guide: { use: 'Crossing a round number (10k, 1 lakh, 1 million): the earlier marks fall into the rail, and the last reel lands on the milestone.', example: '10,000 → 50,000 → 1,00,000 users: the high digit finally flips.', avoid: 'Numbers that are not round or not a milestone (use a plain count).', narration: 'Say each mark as it lands; pause before the last one so the flip is the payoff.' } },

  { id: 'fundraise', file: 'od-02-every-rupee.html', cat: 'NGO · fundraising', name: 'Every rupee counted',
    feel: 'Trust. Exact, unrounded totals feel audited and honest. Watching each rupee add up says "your gift is in here".',
    expect: 'Precise figures down to the last digit, growing year on year, with the total in focus.',
    grouping: 'in', pace: 'relaxed',
    data: { kicker: 'Donations', heading: 'Raised for school libraries', metric: 'Donations received, in rupees', items: [
      it('raised in 2023', '412850', { prefix: '₹' }),
      it('raised in 2024', '736420', { prefix: '₹', delta: '78', deltaLabel: 'vs 2023' }),
      it('raised so far: thank you', '1248350', { prefix: '₹', highlight: true, delta: '70', deltaLabel: 'vs 2024' })] },
    guide: { use: 'Donation and crowdfunding totals where precision builds trust: keep every digit, never round.', example: '₹4,12,850 → ₹7,36,420 → ₹12,48,350 raised.', avoid: 'Rounded or estimated totals (the reels promise exactness).', narration: 'Thank the donors as the total lands; the rail keeps last years in view.' } },

  { id: 'compounding', file: 'od-03-compounding.html', cat: 'Personal finance', name: 'Compounding savings',
    feel: 'Delayed gratification made visible. The low digits whirl while the high digits barely move, until later years jump.',
    expect: 'Small early numbers, then a surprisingly large jump. The bigger the gap, the more convincing the lesson.',
    grouping: 'in', pace: 'relaxed',
    data: { kicker: 'SIP of ₹10,000 a month', heading: 'What 12% a year grows into', metric: 'Value of a ₹10,000 monthly SIP at 12% a year', items: [
      it('after 5 years', '824864', { prefix: '₹' }),
      it('after 10 years', '2323391', { prefix: '₹', delta: '182', deltaLabel: 'vs year 5' }),
      it('after 20 years', '9991479', { prefix: '₹', highlight: true, delta: '330', deltaLabel: 'vs year 10' })] },
    guide: { use: 'Savings, SIPs, interest, compounding: the same habit shown at later points, so the jump between them teaches the idea.', example: '₹8.2 L at year 5, ₹23 L at 10, ₹1 Cr at 20.', avoid: 'One-off amounts with no time axis.', narration: 'Keep the habit the same in every sentence (“the same ₹10,000”); let the last total land in silence.' } },

  { id: 'shock', file: 'od-04-shock-total.html', cat: 'News · social issue', name: 'The shock total',
    feel: 'Dread. The longer the reels keep spinning, the bigger the viewer realises the number is, before they can read it.',
    expect: 'One number, slow and heavy, no celebration, and a plain line saying what was lost.',
    grouping: 'in', pace: 'relaxed',
    data: { kicker: 'Cyber fraud', heading: 'Lost to online fraud in India', metric: 'Reported losses, one year', items: [
      it('lost to online fraud in one year', '125000', { prefix: '₹', suffix: ' Cr', delta: '40', deltaLabel: 'vs last year', goodWhen: 'down' })] },
    guide: { use: 'A hook number about harm or loss: one stat, relaxed pace, no highlight colour, change coloured as bad.', example: '₹1,25,000 crore lost to online fraud in a year.', avoid: 'Positive or celebratory totals in this treatment; more than one number.', narration: 'Start the sentence as the reels start; say the number only after it lands, then pause.' } },

  { id: 'distance', file: 'od-05-distance.html', cat: 'Logistics · travel', name: 'Distance on the clock',
    feel: 'Instant recognition. It is a real vehicle odometer, so viewers read it as kilometres without being told.',
    expect: 'A km unit, a vehicle-like count rising month by month, with the busiest month standing out.',
    grouping: 'in', pace: 'normal',
    data: { kicker: 'Delivery fleet', heading: 'Kilometres driven per month', metric: 'Fleet distance, kilometres', items: [
      it('km driven in January', '186420', { suffix: ' km' }),
      it('km driven in February', '204115', { suffix: ' km', delta: '9.5', deltaLabel: 'vs Jan' }),
      it('km in March: festival rush', '268930', { suffix: ' km', highlight: true, delta: '31.8', deltaLabel: 'vs Feb' })] },
    guide: { use: 'Distance and travel (km, miles, flights, deliveries): the odometer is the literal instrument, so no explanation is needed.', example: '1,86,420 km → 2,04,115 km → 2,68,930 km driven by the fleet.', avoid: 'Non-distance figures that would make the metaphor confusing.', narration: 'Name the period first, then the distance as it lands.' } },

  { id: 'steps', file: 'od-06-daily-steps.html', cat: 'Health · fitness', name: 'Daily tally to a goal',
    feel: 'Habit and streak. It looks like a step counter on the wrist; reaching the goal number feels like a small win.',
    expect: 'A quick, light count climbing through the day and landing on the goal, with no heavy drama.',
    grouping: 'us', pace: 'snappy',
    data: { kicker: 'One day of walking', heading: 'Steps through the day', metric: 'Steps counted by the watch', items: [
      it('steps by 10 am', '2350', { suffix: ' steps' }),
      it('steps by 2 pm', '6120', { suffix: ' steps' }),
      it('steps by 8 pm: goal reached', '10000', { suffix: ' steps', highlight: true, delta: '12', deltaLabel: 'vs daily average' })] },
    guide: { use: 'Personal trackers (steps, water, calories, study hours): the snappy pace feels like a device, and the last item is the goal.', example: '2,350 → 6,120 → 10,000 steps.', avoid: 'Medical risk numbers (keep those calm: use the shock or proof treatment).', narration: 'Short phrases (“by ten… by two… by eight, goal”), one per reel.' } },

  { id: 'career', file: 'od-07-career-total.html', cat: 'Sport', name: 'Career total, season by season',
    feel: 'Scoreboard energy. Fans expect the run total to tick like a stadium board and the record season to stand out.',
    expect: 'Fast reels, every season in the rail, and the record total in the accent.',
    grouping: 'us', pace: 'snappy',
    data: { kicker: 'Career runs', heading: 'Total runs, season by season', metric: 'Runs in all formats, cumulative', items: [
      it('runs by 2015', '6420'), it('runs by 2018', '11845', { delta: '84', deltaLabel: 'in 3 seasons' }), it('runs by 2021', '16720'), it('runs by 2025: a record', '22310', { highlight: true, delta: '33', deltaLabel: 'since 2021' })] },
    guide: { use: 'Sports totals (runs, goals, wins, medals) built over seasons; the rail reads like a career line.', example: '6,420 → 11,845 → 16,720 → 22,310 runs.', avoid: 'Single-match scores with no build-up (use a plain count).', narration: 'Energetic and quick; land hard on the record.' } },

  { id: 'lifetime', file: 'od-08-lifetime-hours.html', cat: 'Self-help · behaviour', name: 'Small habit, lifetime total',
    feel: 'Self-reflection. A harmless daily habit turns into a number the viewer did not expect about their own life.',
    expect: 'A small daily figure, then a bigger yearly one, then a lifetime total that makes them stop.',
    grouping: 'in', pace: 'relaxed',
    data: { kicker: '3 hours of phone a day', heading: 'How it adds up', metric: 'Hours, at 3 hours a day', items: [
      it('hours on the phone every week', '21', { suffix: ' hrs' }),
      it('hours every year', '1095', { suffix: ' hrs' }),
      it('hours in 20 years: 2.5 years awake', '21900', { suffix: ' hrs', highlight: true })] },
    guide: { use: 'Reframing a daily habit as an accumulated total (screen time, commute, spending, sugar).', example: '21 hrs a week → 1,095 a year → 21,900 hours in 20 years.', avoid: 'Shaming the viewer; keep the line factual.', narration: 'Ask “how much is that?” before the last reel; let it land without music.' } },

  { id: 'scale', file: 'od-09-national-scale.html', cat: 'Civic · population', name: 'National scale',
    feel: 'Awe at size. Many reels are themselves the message: the viewer counts the digit places before reading the value.',
    expect: 'A very long number in local grouping (lakh / crore), all digits shown, with the year-on-year rise.',
    grouping: 'in', pace: 'normal',
    data: { kicker: 'On the roads', heading: 'New vehicles registered in India', metric: 'Vehicle registrations per year', items: [
      it('vehicles registered in 2023', '23970000'), it('vehicles registered in 2024', '26100000', { highlight: true, delta: '8.9', deltaLabel: 'vs 2023' })] },
    guide: { use: 'Country-level counts (vehicles, voters, transactions, births): the number of reels shows the scale.', example: '2,39,70,000 → 2,61,00,000 vehicles registered.', avoid: 'Over 8 digits (switch to a Cr / B suffix).', narration: 'Give the viewer a beat to read the length of the number before saying it.' } },

  { id: 'learners', file: 'od-10-learners.html', cat: 'Education · edtech', name: 'Learners reached',
    feel: 'Social proof and belonging. “This many people learned here” lowers the doubt of a new learner.',
    expect: 'A friendly climb from a small start to a big community, with the latest year highlighted.',
    grouping: 'in', pace: 'normal',
    data: { kicker: 'Free coding course', heading: 'Learners who finished the course', metric: 'Course completions, all time', items: [
      it('learners in the first batch', '1200'), it('learners by 2023', '48000', { delta: '3900', deltaLabel: 'growth' }), it('learners by 2025', '320000', { highlight: true, delta: '567', deltaLabel: 'vs 2023' })] },
    guide: { use: 'Reach and adoption (students, members, readers) used as social proof at the start or end of a course or product video.', example: '1,200 → 48,000 → 3,20,000 learners.', avoid: 'Claims you cannot back up; social proof must be real.', narration: 'Tell the origin (“it started with 1,200”), then the community today.' } },

  { id: 'built', file: 'od-11-homes-built.html', cat: 'Construction · real estate', name: 'Built, phase by phase',
    feel: 'Tangible effort. Each reel turn reads as another unit finished on site, which proves delivery rather than promise.',
    expect: 'Concrete counts by phase (homes, floors, bricks), steady pace, the total in focus.',
    grouping: 'in', pace: 'normal',
    data: { kicker: 'Housing scheme', heading: 'Homes handed over', metric: 'Homes completed and handed over', items: [
      it('homes in phase 1', '18400', { suffix: ' homes' }), it('homes by phase 2', '61250', { suffix: ' homes' }), it('homes by phase 3', '125000', { suffix: ' homes', highlight: true, delta: '18', deltaLabel: 'ahead of plan' })] },
    guide: { use: 'Delivery and progress on site (homes, floors, bricks, km of road), counted by phase.', example: '18,400 → 61,250 → 1,25,000 homes handed over.', avoid: 'Percent progress (use a progress bar) or money (use the finance treatment).', narration: 'One phase per sentence; end on “and counting”.' } },

  { id: 'cleanup', file: 'od-12-collective-effort.html', cat: 'Environment', name: 'Collective effort',
    feel: 'Hope and participation. Many small contributions add up; the viewer wants to be the next digit.',
    expect: 'A calm, steady climb in a physical unit (kg, trees), with the latest total highlighted and a call to join.',
    grouping: 'in', pace: 'relaxed',
    data: { kicker: 'Beach clean-ups', heading: 'Plastic removed by volunteers', metric: 'Plastic collected, kilograms', items: [
      it('kg in the first season', '3480', { suffix: ' kg' }), it('kg by the second season', '11920', { suffix: ' kg' }), it('kg so far: join the next one', '27650', { suffix: ' kg', highlight: true, delta: '132', deltaLabel: 'this season' })] },
    guide: { use: 'Collective-action totals (trees planted, plastic removed, blood donated) that invite the viewer to add to them.', example: '3,480 → 11,920 → 27,650 kg of plastic.', avoid: 'Damage or loss figures (use the shock total).', narration: 'Warm tone; finish with the invitation as the last reel settles.' } },

  { id: 'momentum', file: 'od-13-orders-today.html', cat: 'E-commerce · business', name: 'Momentum through the day',
    feel: 'Momentum and a little fear of missing out. A number still climbing during the day says “people are buying right now”.',
    expect: 'Same-day checkpoints, quick reels, and the latest figure highlighted as if live.',
    grouping: 'in', pace: 'snappy',
    data: { kicker: 'Sale day', heading: 'Orders placed today', metric: 'Orders since midnight', items: [
      it('orders by 10 am', '8420'), it('orders by 2 pm', '27310'), it('orders by 6 pm', '46980'), it('orders by 10 pm: a new record', '71250', { highlight: true, delta: '64', deltaLabel: 'vs last sale' })] },
    guide: { use: 'Launch and sale-day momentum (orders, sign-ups, tickets) at checkpoints through the day.', example: '8,420 → 27,310 → 46,980 → 71,250 orders.', avoid: 'Long periods (months or years: use the milestone treatment).', narration: 'Clock-time first (“by two…”), quick and upbeat.' } },

  { id: 'throughput', file: 'od-14-requests-served.html', cat: 'Tech · engineering', name: 'Throughput at scale',
    feel: 'Technical credibility. Engineers trust exact counters, and an 8-digit reel feels like a real metrics board.',
    expect: 'Western grouping (millions), exact numbers, quarter by quarter, with the reliability gain as the chip.',
    grouping: 'us', pace: 'normal',
    data: { kicker: 'Platform', heading: 'API requests served per day', metric: 'Average requests per day', items: [
      it('requests a day in Q1', '12400000'), it('requests a day in Q2', '19850000', { delta: '60', deltaLabel: 'vs Q1' }), it('requests a day in Q4', '48200000', { highlight: true, delta: '143', deltaLabel: 'vs Q2' })] },
    guide: { use: 'Engineering scale (requests, events, rows, uploads) for technical audiences: exact, western grouping.', example: '12,400,000 → 19,850,000 → 48,200,000 requests a day.', avoid: 'Lay audiences who need a rounded “48 million”.', narration: 'Calm and precise; name the quarter, then the figure.' } },
];
