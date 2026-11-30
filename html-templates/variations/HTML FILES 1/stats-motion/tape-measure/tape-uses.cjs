// Tape Measure use cases: one variant (V.tape in ../stats-fx.js), fourteen explainer categories.
// The tape is read off a ruler; the distance it travels between two flags IS the change. Brief: TAPE-MEASURE-USE-CASES.md.
// Build pages + gallery: node make-tape-pages.cjs
const it = (label, value, o = {}) => Object.assign({ label, value, prefix: '', suffix: '', delta: '', deltaLabel: '', icon: 'star', highlight: false }, o);

module.exports = [
  { id: 'height', file: 'tm-01-building-height.html', cat: 'Construction', name: 'How tall it has grown',
    feel: 'Physical certainty. A ruler is the tool a site engineer actually uses, so the height reads as measured, not claimed.',
    expect: 'Metres on the ruler, the tape running further at every stage, and a flag left at each milestone.',
    grouping: 'in', pace: 'normal',
    data: { kicker: 'Tower B', heading: 'Height of the tower, stage by stage', yAxis: 'Height above ground, metres', xAxis: 'Stage', items: [
      it('Foundation done', '4', { suffix: ' m' }), it('Floor 7 slab', '24', { suffix: ' m' }), it('Floor 14 slab', '45', { suffix: ' m', highlight: true, delta: '88', deltaLabel: 'since floor 7' })] },
    guide: { use: 'Heights, lengths and depths on a building site or a product: the ruler is the literal instrument.', example: '4 m → 24 m → 45 m as the tower rises.', avoid: 'Counts of things (use the Odometer).', narration: 'Name the stage, then the height as the tape locks.' } },

  { id: 'inflation', file: 'tm-02-price-rise.html', cat: 'Finance · household', name: 'How far a price moved',
    feel: 'Felt loss. Watching the tape slide past rupee after rupee makes a price rise physical, as if the price moved away from you.',
    expect: 'The same item over the years, exact rupees, and the gap from the old price shown as a band.',
    grouping: 'in', pace: 'normal',
    data: { kicker: 'Kitchen costs', heading: 'A litre of milk', yAxis: 'Price per litre, ₹', xAxis: 'Year', items: [
      it('2019', '42', { prefix: '₹' }), it('2022', '49', { prefix: '₹', delta: '17', deltaLabel: 'vs 2019', goodWhen: 'down' }), it('2025', '58', { prefix: '₹', highlight: true, delta: '18', deltaLabel: 'vs 2022', goodWhen: 'down' })] },
    guide: { use: 'Prices over time (milk, fuel, rent, fees): the span chip names the rise, coloured as bad.', example: '₹42 → ₹49 → ₹58 a litre.', avoid: 'Many different items (one item per scene).', narration: 'Say the old price, then “by 2025…” as the tape slides; the chip says how much.' } },

  { id: 'salary', file: 'tm-03-salary-growth.html', cat: 'Careers', name: 'Climbing the salary scale',
    feel: 'Ambition. A pay scale is a ladder; each flag is a rung the viewer can picture reaching.',
    expect: 'Real salary bands per role, each jump visible as distance, ending at the role they aspire to.',
    grouping: 'in', pace: 'normal',
    data: { kicker: 'Data analyst career', heading: 'Typical salary by role', yAxis: 'Salary per year, ₹ lakh (LPA)', xAxis: 'Role', items: [
      it('Junior analyst', '6.5', { prefix: '₹', suffix: ' L' }), it('Analyst', '11', { prefix: '₹', suffix: ' L', delta: '69', deltaLabel: 'step up' }), it('Senior analyst', '18', { prefix: '₹', suffix: ' L', delta: '64', deltaLabel: 'step up' }), it('Analytics lead', '28', { prefix: '₹', suffix: ' L', highlight: true, delta: '56', deltaLabel: 'step up' })] },
    guide: { use: 'Career and pay progressions, levels or grades: each role is a flag, each raise the band between them.', example: '₹6.5 L → ₹11 L → ₹18 L → ₹28 L a year.', avoid: 'Comparing salaries in different cities (use a comparison variant).', narration: 'One role per sentence; the chip says the step up.' } },

  { id: 'weight', file: 'tm-04-weight-journey.html', cat: 'Health · fitness', name: 'A journey back down',
    feel: 'Progress you can see. The tape moving backwards is the win, and each flag is a month the viewer stuck with it.',
    expect: 'A decreasing reading, kg on the ruler, every month a little further left, and the drop coloured as good.',
    grouping: 'in', pace: 'normal',
    data: { kicker: 'Six months of walking', heading: 'Body weight, month by month', yAxis: 'Body weight, kg', xAxis: 'Month', items: [
      it('January', '92', { suffix: ' kg' }), it('March', '86', { suffix: ' kg', delta: '-6.5', deltaLabel: 'in 2 months', goodWhen: 'down' }), it('May', '80', { suffix: ' kg', delta: '-7', deltaLabel: 'in 2 months', goodWhen: 'down' }), it('July', '75', { suffix: ' kg', highlight: true, delta: '-18.5', deltaLabel: 'since January', goodWhen: 'down' })] },
    guide: { use: 'Any reading that should go down: weight, debt, waiting time, errors. The tape runs left and the chip is green.', example: '92 kg → 86 → 80 → 75 kg.', avoid: 'Medical diagnoses (use the calm threshold treatment).', narration: 'Encouraging, month by month; land on the total change.' } },

  { id: 'marks', file: 'tm-05-exam-scores.html', cat: 'Education', name: 'Marks, test by test',
    feel: 'Self-improvement. Students read the gap between flags as “how much I got better”, which they rarely see in a report card.',
    expect: 'Marks out of 100, three or four tests, the improvement shown as distance, and the final exam highlighted.',
    grouping: 'in', pace: 'normal',
    data: { kicker: 'Class 10 maths', heading: 'Marks in each test', yAxis: 'Marks out of 100', xAxis: 'Test', items: [
      it('Unit test 1', '58'), it('Mid-term', '71', { delta: '22', deltaLabel: 'vs unit test' }), it('Pre-board', '79'), it('Board exam', '92', { highlight: true, delta: '59', deltaLabel: 'since unit test 1' })] },
    guide: { use: 'Scores and grades improving across tests, terms or attempts.', example: '58 → 71 → 79 → 92 marks.', avoid: 'Ranking students against each other.', narration: 'Name the test, then the marks; the span chip carries the improvement.' } },

  { id: 'speed', file: 'tm-06-load-time.html', cat: 'Tech performance', name: 'Shaving seconds off',
    feel: 'Engineering precision. A fine ruler magnifies tenths of a second, so small technical wins look as big as they feel.',
    expect: 'Seconds with decimals, the tape running down, each optimisation as a flag, and a green chip.',
    grouping: 'us', pace: 'normal',
    data: { kicker: 'Checkout page', heading: 'Page load time after each fix', yAxis: 'Load time, seconds', xAxis: 'Fix', items: [
      it('Before', '4.2', { suffix: ' s' }), it('Images compressed', '2.9', { suffix: ' s', delta: '-31', deltaLabel: 'faster', goodWhen: 'down' }), it('Caching on', '1.6', { suffix: ' s', delta: '-45', deltaLabel: 'faster', goodWhen: 'down' }), it('Code split', '0.8', { suffix: ' s', highlight: true, delta: '-81', deltaLabel: 'since before', goodWhen: 'down' })] },
    guide: { use: 'Performance wins (load time, build time, latency, cost per request), one flag per fix.', example: '4.2 s → 2.9 → 1.6 → 0.8 s.', avoid: 'Values that differ by 1000× (the ruler zooms to the biggest step).', narration: 'Name the fix, then the new time as the tape locks.' } },

  { id: 'warming', file: 'tm-07-warming.html', cat: 'Climate', name: 'Small numbers, big meaning',
    feel: 'Magnified concern. Tenths of a degree look tiny as text; on a zoomed ruler the same gap becomes a long, uncomfortable slide.',
    expect: 'Decimals on a fine scale, the tape moving further each period, and the latest reading as a warning.',
    grouping: 'us', pace: 'relaxed',
    data: { kicker: 'Global temperature', heading: 'Warming above pre-industrial levels', yAxis: 'Warming, °C above the 1850–1900 average', xAxis: 'Decade', items: [
      it('1980s', '0.3', { suffix: ' °C' }), it('2000s', '0.6', { suffix: ' °C' }), it('2010s', '0.9', { suffix: ' °C' }), it('2024', '1.5', { suffix: ' °C', highlight: true, delta: '67', deltaLabel: 'vs 2010s', goodWhen: 'down' })] },
    guide: { use: 'Small decimal changes that matter (temperature, sea level, interest rate, blood test): the ruler zooms in so the change is felt.', example: '0.3 → 0.6 → 0.9 → 1.5 °C.', avoid: 'Rounding the decimals away.', narration: 'Slow; call out how small each number sounds, then let the tape show how far it moved.' } },

  { id: 'rates', file: 'tm-08-interest-rate.html', cat: 'Economy · banking', name: 'A rate that moves both ways',
    feel: 'Following the news. Viewers want to see the direction: up, a pause, then a cut, read like a needle on a gauge.',
    expect: 'Exact rates to two decimals, the tape going right then left, and the latest change named.',
    grouping: 'us', pace: 'normal',
    data: { kicker: 'Repo rate', heading: 'RBI repo rate', yAxis: 'Repo rate, % a year', xAxis: 'Decision', items: [
      it('May 2020', '4', { suffix: '%' }), it('Feb 2023', '6.5', { suffix: '%', delta: '2.5', deltaSuffix: ' pp', deltaLabel: 'raised', goodWhen: 'down' }), it('Jun 2025', '5.5', { suffix: '%', highlight: true, delta: '-1', deltaSuffix: ' pp', deltaLabel: 'cut since Feb 2023', goodWhen: 'down' })] },
    guide: { use: 'Rates and levels that rise and fall (interest, exchange rate, index): the tape changes direction with the data.', example: '4% → 6.5% → 5.5%.', avoid: 'Small moves next to big ones (flags crowd), long noisy series (use the line chart).', narration: 'Name the date and the decision (“raised”, “cut”) as the tape moves.' } },

  { id: 'history', file: 'tm-09-history-timeline.html', cat: 'History · civics', name: 'Distance in time',
    feel: 'Perspective. Years laid on a ruler make gaps between events physical: “44 years” becomes a long stretch of tape.',
    expect: 'Plain years with no commas, events as flags, and the gap between events as the span chip.',
    grouping: 'none', pace: 'relaxed',
    data: { kicker: 'India’s economy', heading: 'Three turning points', yAxis: 'Year', xAxis: 'Event', items: [
      it('Independence', '1947'), it('Liberalisation', '1991'), it('UPI launched', '2016', { highlight: true })] },
    guide: { use: 'Timelines where the gap between dates matters (history, a company’s story, a person’s life).', example: '1947 → 1991 → 2016.', avoid: 'Events only a few years apart next to events decades apart (their flags crowd).', narration: 'Name the event, then “… years later” as the band stretches.' } },

  { id: 'property', file: 'tm-10-price-per-sqft.html', cat: 'Real estate', name: 'Price per sq ft over the years',
    feel: 'Investment instinct. Buyers read the band as appreciation they missed or can still catch.',
    expect: 'Rupees per sq ft, a steady rise across years, and the latest price highlighted with the gain.',
    grouping: 'in', pace: 'normal',
    data: { kicker: 'Whitefield, Bengaluru', heading: 'Average flat price per sq ft', yAxis: 'Price, ₹ per sq ft', xAxis: 'Year', items: [
      it('2015', '4200', { prefix: '₹' }), it('2019', '5600', { prefix: '₹' }), it('2022', '6900', { prefix: '₹' }), it('2025', '8500', { prefix: '₹', highlight: true, delta: '102', deltaLabel: 'since 2015' })] },
    guide: { use: 'Rates per unit that appreciate (₹ per sq ft, per gram of gold, per kg of crop).', example: '₹4,200 → ₹5,600 → ₹6,900 → ₹8,500 per sq ft.', avoid: 'Total prices of different homes (not one scale).', narration: 'Year, then price; end on the gain since the first year.' } },

  { id: 'sprint', file: 'tm-11-personal-best.html', cat: 'Sport', name: 'Hundredths of a second',
    feel: 'Elite precision. Fans know records fall by hundredths; the ruler makes those hundredths look like real ground covered.',
    expect: 'Times with two decimals, a downward run, and the record time highlighted.',
    grouping: 'us', pace: 'snappy',
    data: { kicker: '100 metres', heading: 'Personal best, season by season', yAxis: 'Time, seconds', xAxis: 'Season', items: [
      it('2022 season', '10.42', { suffix: ' s' }), it('2023 season', '10.21', { suffix: ' s' }), it('2024 season', '10.11', { suffix: ' s' }), it('2025 record', '9.98', { suffix: ' s', highlight: true, delta: '-4.2', deltaLabel: 'since 2022', goodWhen: 'down' })] },
    guide: { use: 'Records and personal bests measured in fine units (seconds, cm, kg lifted).', example: '10.42 → 10.21 → 10.11 → 9.98 s.', avoid: 'Team scores and totals (use the Odometer).', narration: 'Quick and tense; slow down on the record.' } },

  { id: 'commute', file: 'tm-12-commute-time.html', cat: 'Cities · transport', name: 'Time given back',
    feel: 'Relief. Commuters feel each minute saved; the band between flags is time they get back every day.',
    expect: 'Minutes, a drop after each change (new road, metro), and the saving named in the chip.',
    grouping: 'in', pace: 'normal',
    data: { kicker: 'Office commute', heading: 'Morning commute to the city centre', yAxis: 'Door-to-door time, minutes', xAxis: 'Change', items: [
      it('By bus, 2019', '75', { suffix: ' min' }), it('Flyover opens', '58', { suffix: ' min' }), it('Metro line opens', '32', { suffix: ' min', highlight: true, delta: '-57', deltaLabel: 'vs 2019', goodWhen: 'down' })] },
    guide: { use: 'Time saved by a change (transport, a new process, a tool): each change is a flag, the band is minutes back.', example: '75 → 58 → 32 minutes.', avoid: 'Times in mixed units (hours and minutes).', narration: 'Name what changed, then the new time; end on minutes saved a day.' } },

  { id: 'sugar', file: 'tm-13-blood-sugar.html', cat: 'Medicine', name: 'Back toward normal',
    feel: 'Reassurance. Patients want to see the reading come down step by step, calmly, toward the normal mark.',
    expect: 'mg/dL on the ruler, a calm downward run, no celebration, and the latest reading near the normal range.',
    grouping: 'in', pace: 'relaxed',
    data: { kicker: 'Treatment check-ups', heading: 'Fasting blood sugar', yAxis: 'Fasting blood sugar, mg/dL (normal below 100)', xAxis: 'Check-up', items: [
      it('Diagnosis', '210', { suffix: ' mg/dL' }), it('After 3 months', '158', { suffix: ' mg/dL' }), it('After 6 months', '118', { suffix: ' mg/dL', delta: '-44', deltaLabel: 'since diagnosis', goodWhen: 'down' })] },
    guide: { use: 'A medical reading tracked through treatment, with the normal limit named in the axis title.', example: '210 → 158 → 118 mg/dL.', avoid: 'Highlight colour or celebration; keep the pace relaxed.', narration: 'Calm and factual; mention what normal is at the end.' } },

  { id: 'yield', file: 'tm-14-crop-yield.html', cat: 'Agriculture', name: 'More from the same land',
    feel: 'Practical proof. Farmers trust a measured gain on the same field more than a percentage claim.',
    expect: 'Tonnes per hectare with one decimal, a flag per practice change, and the gain since the start.',
    grouping: 'in', pace: 'normal',
    data: { kicker: 'Paddy, one village', heading: 'Yield per hectare', yAxis: 'Yield, tonnes per hectare', xAxis: 'Practice', items: [
      it('Traditional', '2.6', { suffix: ' t' }), it('Drip irrigation', '3.1', { suffix: ' t' }), it('Soil testing added', '3.8', { suffix: ' t', highlight: true, delta: '46', deltaLabel: 'more per hectare' })] },
    guide: { use: 'Yield, efficiency or output per unit (per hectare, per litre, per worker) after each change in practice.', example: '2.6 → 3.1 → 3.8 t per hectare.', avoid: 'Totals for different land sizes (not comparable).', narration: 'Name the practice, then the yield; end on the gain.' } },
];
