// Split Wipe use cases: one variant (V.split in split-fx.js, original look), twelve ways a viewer needs a comparison resolved.
// Row 1 = the two side names; rows 2–6 = one point each (left, right). Optional per row ("judge"): 6 / 9 · weight 3 · key · right B · best A.
// Scene option "ending": recap | best | score | verdict. Brief: SPLIT-WIPE-USE-CASES.md.   Build: node make-pages.cjs
const row = (title, detail, icon, judge = '') => ({ title, detail, icon, judge });

module.exports = [
  { id: 'all', featured: true, file: 'sw-00-all-in-one.html', cat: 'All in one', name: 'Every takeaway, step by step',
    feel: 'Wants the whole story in one scene, without being overloaded: what each side is good at, who wins each point, the overall score, and what to do.',
    expect: 'Each point with a coloured score and a ✓ or ✕, the key points and each side’s best point marked; then, one step at a time: ✓ on top, the weighted totals, and a verdict.',
    data: { kicker: 'City car', heading: 'Petrol car vs electric car', ending: 'all', verdict: 'Electric if you drive 40+ km a day; otherwise petrol', items: [
      row('Petrol car', 'Electric car', 'layers'),
      row('₹7 per km to run', '₹1.5 per km to run', 'chart', '3 / 9 · weight 3 · key · right B · best B'),
      row('5 minutes to refuel', '6 hours to charge', 'clock', '9 / 4 · weight 2 · right A · best A'),
      row('Pumps everywhere', 'Chargers still sparse', 'flag', '9 / 5 · weight 2 · right A'),
      row('Servicing every 10k km', 'Few moving parts', 'shield', '4 / 8 · weight 1 · right B'),
      row('₹9 L on-road price', '₹13 L on-road price', 'star', '8 / 5 · weight 2 · key · right A')] },
    guide: { use: 'One scene that shows every layer of the comparison: coloured scores, ✓ / ✕ per point, key points, the best point of each side, then ✓ on top, the weighted totals and a verdict, one step at a time.', example: 'Petrol vs electric: petrol wins 3 points and edges the weighted total 6.5 vs 6.3, so the verdict depends on how far you drive.', avoid: 'Using every layer when the story only needs one (pick a single-ending case instead).', narration: 'Narrate the rows as usual; then three short beats: “Here is where each one wins…”, “Weighted by what matters…”, “So: …”.' } },
  { id: 'neutral', file: 'sw-01-two-good-options.html', cat: 'Personal finance', name: 'Two good options, fairly',
    feel: 'Wants fairness. The viewer is undecided and distrusts a video that has already picked a side.',
    expect: 'Equal colours, one point at a time from each side, nothing marked better, and the whole picture again at the end.',
    data: { kicker: 'Housing', heading: 'Renting vs buying a home', ending: 'recap', items: [
      row('Renting', 'Buying', 'layers'), row('Easy to move cities', 'Builds long-term equity', 'flag'), row('No repair bills', 'Yours to renovate', 'shield'), row('Low upfront cost', 'Big down payment', 'chart'), row('Rent rises each year', 'EMI fixed for years', 'clock')] },
    guide: { use: 'An even-handed comparison where the viewer decides: no scores, no marks, a full recap at the end.', example: 'Renting vs buying: four points each, then the whole table back.', avoid: 'Videos that do have a recommendation (use the verdict or scorecard case).', narration: 'Neutral tone; “on one hand… on the other…”, then “here is the whole picture”.' } },

  { id: 'key', file: 'sw-02-what-matters-most.html', cat: 'Insurance', name: 'What matters most',
    feel: 'Overloaded. After five points the viewer cannot hold them all and wants to know which ones to remember.',
    expect: 'The important rows marked as they pass, and at the end only those rows stay bright while the rest step back.',
    data: { kicker: 'Life insurance', heading: 'Term plan vs endowment plan', ending: 'recap', items: [
      row('Term plan', 'Endowment plan', 'shield'), row('Cover of ₹1 Cr', 'Cover of ₹10 L', 'shield', 'key'), row('₹12k premium a year', '₹60k premium a year', 'chart', 'key'),
      row('No payout if you live', 'Payout at maturity', 'clock'), row('Simple to compare', 'Bonus rules are complex', 'layers'), row('Buy online in a day', 'Agent-led buying', 'user')] },
    guide: { use: 'Many points, but only one or two decide it: mark them “key”; they keep a star and stay lit at the end.', example: 'Term vs endowment: cover and premium are the key rows.', avoid: 'Marking every row key (then nothing stands out).', narration: 'Say “this is the one that matters” on key rows; end on “remember these two”.' } },

  { id: 'best', file: 'sw-03-best-of-each.html', cat: 'Education', name: 'The best of each side',
    feel: 'Looking for the trade-off. The viewer accepts both have strengths and wants each side’s single biggest one.',
    expect: 'At the end, one card on each side is crowned “Best of …”, and everything else steps back.',
    data: { kicker: 'For students', heading: 'Laptop vs tablet for college', ending: 'best', items: [
      row('Laptop', 'Tablet', 'layers'), row('Full keyboard for essays', 'Handwritten notes', 'star', 'best A best B'), row('Runs coding tools', 'Light to carry all day', 'chart'),
      row('6–8 hours battery', '10–12 hours battery', 'clock'), row('Costs ₹55k and up', 'Costs ₹30k and up', 'shield')] },
    guide: { use: 'Trade-offs where each side has one standout strength: tag “best A” and “best B” on those rows.', example: 'Laptop: a full keyboard. Tablet: handwritten notes.', avoid: 'Choosing an overall winner (use the scorecard or verdict).', narration: 'Walk the points, then “if you remember one thing about each…”.' } },

  { id: 'myth', file: 'sw-04-myth-vs-fact.html', cat: 'Health', name: 'Myth vs fact',
    feel: 'Wants certainty. The viewer has heard the myth and needs to know, without doubt, which statement is true.',
    expect: 'The myth first, the fact second, then a clear ✓ on the fact and ✕ on the myth for every row.',
    data: { kicker: 'Nutrition', heading: 'Common diet myths', ending: 'recap', items: [
      row('Myth', 'Fact', 'shield'), row('Eating fat makes you fat', 'Excess calories do', 'chart', 'right B'), row('Skipping meals helps', 'Often leads to overeating', 'clock', 'right B'),
      row('Brown sugar is healthy', 'Sugar is sugar', 'star', 'right B'), row('Carbs after 7 pm are bad', 'Total intake matters', 'clock', 'right B')] },
    guide: { use: 'Myth-busting and misconception videos: “right B” on every row, so the fact gets ✓ and the myth ✕.', example: '“Eating fat makes you fat” ✕ → “Excess calories do” ✓.', avoid: 'Genuine trade-offs (marks would oversimplify them).', narration: '“You may have heard… [myth]. In fact… [fact].” The marks land as you finish the row.' } },

  { id: 'pointwise', file: 'sw-05-point-by-point.html', cat: 'Automobiles', name: 'Who wins each point',
    feel: 'Keeping score. Viewers mentally tally who wins each round, like a match.',
    expect: 'A ✓ to the winner of every point (it can change sides), and at the end the tally of points won.',
    data: { kicker: 'City car', heading: 'Petrol car vs electric car', ending: 'score', items: [
      row('Petrol', 'Electric', 'layers'), row('₹7 per km to run', '₹1.5 per km to run', 'chart', 'right B'), row('5 minutes to refuel', '6 hours to charge', 'clock', 'right A'),
      row('Servicing every 10k km', 'Few moving parts', 'shield', 'right B'), row('Pumps everywhere', 'Chargers still sparse', 'flag', 'right A'), row('Engine noise in traffic', 'Silent in traffic', 'star', 'right B')] },
    guide: { use: 'Head-to-head rounds where each point has a winner: “right A” or “right B” per row; the scorecard counts points won.', example: 'Petrol vs EV: running cost, refuel time, servicing, availability, noise.', avoid: 'Points of very different importance (add weights or use the weighted scorecard).', narration: '“Round one… goes to electric.” End on the tally.' } },

  { id: 'weighted', file: 'sw-06-weighted-scorecard.html', cat: 'Business tools', name: 'Weighted scorecard',
    feel: 'Wants a fair, defensible decision. Viewers trust a result more when they can see how much each point counted.',
    expect: 'A score for each point, bigger weight on the points that matter, and a final weighted score that names who comes out ahead.',
    data: { kicker: 'Team reporting', heading: 'Manual reports vs automated', ending: 'score', items: [
      row('Manual', 'Automated', 'layers'), row('3 days to build', 'Ready in 5 minutes', 'clock', '3 / 9 · weight 3'), row('Copy-paste errors', 'Checked on every sync', 'shield', '4 / 9 · weight 3'),
      row('Stale by Monday', 'Live, every hour', 'chart', '3 / 8 · weight 2'), row('Free to start', 'Paid tool licence', 'star', '9 / 5 · weight 1')] },
    guide: { use: 'Decisions with criteria of different importance: “score A / score B · weight N” per row; the ending shows weighted scores out of 10 and who comes out ahead.', example: 'Speed and accuracy weigh 3, freshness 2, cost 1: automated 8.3 vs manual 4.', avoid: 'Scores you cannot justify; keep them honest and say where they come from.', narration: 'Give each score as the row lands; before the ending, say what you weighted most and why.' } },

  { id: 'verdict', file: 'sw-07-the-verdict.html', cat: 'Tax', name: 'The verdict',
    feel: 'Wants to be told what to do. After the comparison the viewer expects one clear recommendation they can act on.',
    expect: 'The points with scores, then a verdict card naming the side and a one-line reason or condition.',
    data: { kicker: 'Income tax 2025', heading: 'Old regime vs new regime', ending: 'verdict', verdict: 'Pick the new regime unless your deductions top ₹3.75 L', items: [
      row('Old regime', 'New regime', 'layers'), row('Higher slab rates', 'Lower slab rates', 'chart', '4 / 8 · weight 3'), row('80C, HRA deductions', 'Almost no deductions', 'shield', '8 / 3 · weight 2'),
      row('More paperwork', 'Simple to file', 'clock', '4 / 9 · weight 1'), row('Rewards heavy investors', 'Suits most salaried', 'user', '5 / 8 · weight 2')] },
    guide: { use: 'Explainers that end in a recommendation: write the verdict line, or leave it empty to have it worked out from the scores.', example: '“Pick the new regime unless your deductions top ₹3.75 L.”', avoid: 'A verdict that ignores the points just shown.', narration: 'End with the verdict as a single sentence; say the condition clearly.' } },

  { id: 'habit', file: 'sw-08-everyday-choice.html', cat: 'Health · lifestyle', name: 'An everyday choice',
    feel: 'Self-reflection. The viewer recognises their own habit on one side and wants a gentle nudge, not a lecture.',
    expect: 'Calm points, the key ones marked, and a soft verdict that sounds like advice.',
    data: { kicker: 'Weeknight dinners', heading: 'Cooking at home vs ordering in', ending: 'verdict', verdict: 'Cook on most weeknights; order in as a treat', items: [
      row('Cooking at home', 'Ordering in', 'star'), row('About ₹120 a plate', 'About ₹350 a plate', 'chart', 'key · right A'), row('You choose the oil, salt', 'Hidden oil and salt', 'shield', 'key · right A'),
      row('Takes 40 minutes', 'At the door in 30', 'clock', 'right B'), row('Leftovers for lunch', 'Packaging waste', 'layers', 'right A')] },
    guide: { use: 'Lifestyle and habit choices: key points plus right / wrong per point, closing with friendly advice.', example: 'Home cooking vs ordering in: cost and health are the key rows.', avoid: 'Judgemental wording on the side the viewer probably uses.', narration: 'Warm, second person (“you choose…”); the verdict as advice, not a rule.' } },

  { id: 'plans', file: 'sw-09-free-vs-pro.html', cat: 'Software · SaaS', name: 'Free vs paid plan',
    feel: 'Value-seeking. The viewer wants to know whether paying is worth it for them specifically.',
    expect: 'Feature-by-feature points, the deciding feature marked key, and a scorecard that shows the gap is worth the price.',
    data: { kicker: 'Video editor', heading: 'Free plan vs Pro plan', ending: 'score', items: [
      row('Free', 'Pro', 'layers'), row('720p exports', '4K exports', 'star', '4 / 10 · weight 2'), row('Watermark on videos', 'No watermark', 'shield', 'key · 2 / 10 · weight 3'),
      row('2 GB storage', '100 GB storage', 'chart', '3 / 9 · weight 1'), row('₹0 a month', '₹499 a month', 'clock', '10 / 4 · weight 2')] },
    guide: { use: 'Plan and tier comparisons: score the features, weight the deciding one, include price as its own row.', example: 'The watermark is the key row with the biggest weight.', avoid: 'Hiding the price row (viewers notice).', narration: 'Name the deciding feature; then “weighed against the price…” before the scorecard.' } },

  { id: 'course', file: 'sw-10-online-vs-classroom.html', cat: 'Careers', name: 'It depends on you',
    feel: 'Wants to see themselves in the answer. There is no universal winner, so the viewer needs “who is each side for”.',
    expect: 'Each side’s best point crowned, so the viewer can match the strength to their own situation.',
    data: { kicker: 'Learning to code', heading: 'Online course vs classroom', ending: 'best', items: [
      row('Online course', 'Classroom', 'layers'), row('Learn at your own pace', 'Fixed weekly schedule', 'clock', 'best A'), row('₹8k for the full track', '₹60k for the full track', 'chart'),
      row('Help by chat', 'Mentor in the room', 'user', 'best B'), row('Self-discipline needed', 'Batch keeps you going', 'star')] },
    guide: { use: '“Which is right for you” videos: crown one best point per side; no overall winner.', example: 'Online: your own pace. Classroom: a mentor in the room.', avoid: 'Forcing a verdict where the answer depends on the viewer.', narration: '“If you need flexibility… if you need accountability…” as each crown lands.' } },

  { id: 'material', file: 'sw-11-material-choice.html', cat: 'Construction', name: 'Specification decision',
    feel: 'Professional caution. Builders and owners want measurable criteria and a reasoned pick they can defend to others.',
    expect: 'Technical points with scores, weight on strength and cost, and a verdict that states where each one fits.',
    data: { kicker: 'Walls for a G+2 house', heading: 'Red brick vs AAC blocks', ending: 'verdict', verdict: 'AAC for upper floors; brick where loads are heavy', items: [
      row('Red brick', 'AAC block', 'layers'), row('Heavier on the frame', '3× lighter per m³', 'chart', '4 / 9 · weight 2'), row('Proven for load-bearing', 'Needs a framed structure', 'shield', '9 / 6 · weight 3'),
      row('Slower to lay', 'Faster, fewer joints', 'clock', '5 / 8 · weight 1'), row('Cheaper per unit', 'Cheaper per wall', 'star', '6 / 7 · weight 2')] },
    guide: { use: 'Technical specifications: scored criteria with weights, ending in a verdict that names the condition.', example: 'AAC for upper floors; brick where loads are heavy.', avoid: 'Single-number verdicts for safety-critical choices without the condition.', narration: 'Name the criterion and the reason for its weight; end on where each fits.' } },

  { id: 'invest', file: 'sw-12-safe-vs-growth.html', cat: 'Investing', name: 'Safety vs growth',
    feel: 'Risk-aware. The viewer fears losing money and wants the risk point impossible to miss before any recommendation.',
    expect: 'The risk row marked key, a ✓ to whichever side wins each point, and a verdict tied to time horizon.',
    data: { kicker: 'Saving for 5+ years', heading: 'Fixed deposit vs equity fund', ending: 'verdict', verdict: 'Under 3 years: FD. Over 5 years: an equity fund', items: [
      row('Fixed deposit', 'Equity mutual fund', 'layers'), row('Capital is safe', 'Value can fall 30%', 'shield', 'key · right A'), row('About 7% a year', 'About 12% long term', 'chart', 'key · right B'),
      row('Taxed every year', 'Taxed when you sell', 'clock', 'right B'), row('Locked for the term', 'Withdraw any day', 'star', 'right B')] },
    guide: { use: 'Risk-versus-return choices: mark the risk and return rows key, ✓ per point, and a verdict by horizon.', example: '“Under 3 years: FD. Over 5 years: an equity fund.”', avoid: 'Promising returns; always state the risk row.', narration: 'Slow down on the risk row; the verdict should include the condition (horizon).' } },
];
