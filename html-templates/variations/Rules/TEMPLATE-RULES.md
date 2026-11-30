# Template rules — the main rule engine

Every motion template (stats, process steps, charts, and every new set) must pass these rules before it is called done.
`ITEM-LIMITS.md`, `ASSET-SLOT-RULES.md` and `MOTION-LEDGER.md` hold the details. This file is the gate.

Checker: `HTML FILES/rule-check/rule-check.html`, explained in section 4.3.
Last full audit: 2026-11-27, covering 50 variations across stats, process steps and charts (results in section 7).

---

## 1. Purpose comes first

A template exists so a viewer **gets one idea fast while a narrator explains it**. Motion serves that idea and is never the goal.

Every variation must declare, in its metadata (`use`, `example`, `avoid`, `narration`; the editor shows these as a guide):

| Field | Question it answers | Example (Bar · Sort Race) |
|---|---|---|
| **Job** | Which of the five jobs does it do best? | Rank: shows who wins |
| **Use when** | What story or data fits it? | "Which region sold most?" |
| **Avoid when** | When does it mislead or fail? | Time series, where order matters |
| **Narration** | How does the voiceover line up with the beats? | One sentence per bar, then the ranking line on the sort |

The five jobs. Every variation does all five, in this order, and names which one is its strength:

1. **Hook:** something moves within the first 0.5 s, so the frame is never empty or still at the start.
2. **Build:** items arrive one at a time, in reading order, never all at once.
3. **Highlight:** the key item (biggest, newest, answer or target) is visibly different: colour, scale, glow or label.
4. **Focus:** while one item is explained, the others step back by dimming, blurring or shrinking.
5. **Pause / payoff:** the final state holds at least 1.5 s at normal pace so the takeaway can be read.

**Fail:** a variation whose motion hides the data, does not show the key item, or ends before the last item can be read.

### 1.1 Use-case endings: one variation, one ending

A narration often needs a different **ending** from the same visual. Examples: "one item at a time" versus "all parts together at the end" (finance, expenses), or "walk every point" versus "explain one point". Rules:

- Each variation states its ending in the guide (`narration`).
- If a real use case needs a different ending, **add a sibling variation** that reuses the same build, rather than a hidden toggle. The user picks it from the gallery by name. Example: **Unit Swarm** (counts, one stat at a time) and **Unit Split** (parts of a total, every colour lit together at the end).
- If the difference is only *which* item to explain, use data, not a new variation: tick **Highlight** and write a **note**, and the variation focuses that item and shows the note card.
- Stretches that need attention (missed targets, outages, a window to discuss) use **Marked Zones**: set a target line to mark misses automatically, or give points a note to mark them by hand.
- Parts of a whole always use distinct colours (up to 6) and show a colour key with each part's percent.

## 2. Elements a viewer needs to follow the explanation

These are required unless marked optional. "Missing" in section 7 refers to this list.

| Element | Why | Stats | Steps | Charts |
|---|---|---|---|---|
| Kicker + heading (the takeaway, not a topic) | Says what to look for | ✅ | ✅ | ✅ |
| Unit / metric line ("in thousands, USD") | Numbers without units are meaningless | ✅ `metric` | ✅ optional | ✅ `metric` field (added) |
| Axis titles (when there is an axis) | Reading the scale | ✅ x/y | n/a | ⚠️ use the unit line; per-axis titles still to add |
| Highlight of the key item | Where the eye lands | ✅ `highlight` | ✅ active step | ✅ largest value lit |
| Change / comparison chip (+24%, vs Q1) | The "so what" | ✅ delta, span chip (Tape) | n/a | ⚠️ focus zoom, brackets only |
| Explanation card for the point in focus (`note`) | Lets the narrator explain one point | ✅ Tubes, Comet, Bento | n/a | ⚠️ Area · Annotation Story only |
| Colour key (one colour per item) | "The blue dots are…" | ✅ Swarm, Bento, Tubes | ✅ per-step accent | ✅ legend / chips |
| Progress index ("Step 3 of 6", dots) | Where we are in a sequence | ⚠️ some | ⚠️ deck, dolly, rail | n/a |
| Legend (multi-series only) | Which colour is which | n/a | n/a | ✅ chips |
| Source / footnote line (optional) | Trust | ❌ | ❌ | ❌ |
| Guide in editor (purpose, use, narration, limits) | So users pick the right variation | ✅ | ✅ (added) | ✅ (added) |

## 3. Limits: count and characters, per variation

### 3.1 How limits are set

- **Max count:** the most items that fit at the largest allowed text without breaking a rule in section 4.
- **Max characters:** the longest text that passes the checker at **max count**. It is enforced with `maxlength` in the editor (`SET.limits`), never by shrinking the font.
- **Min characters:** a floor so large slots don't look empty.
  - Hero-text variations (one big title per card, rail or scene): min ≈ 40% of max.
  - Labels in charts: min 1.
  - The editor warns below the min but still allows it.
- **Values ("digits")** count digits only. `$`, `k`, `%` and the thousands commas are extra. Example: `$1,234k` counts as 4 digits.
- Heading: max 48 characters (2 lines) everywhere unless stated. Kicker: max 24.
- When content is over a limit, **split the scene or pick another variation**. Never silently cut text.

### 3.2 Limits table (measured with the checker at max count; ✅ = verified, ⚠️ = holds only after the fix in section 7)

**Stats.** Fields: label, value (digits), delta label.

| Variation | Count | Label min–max | Value digits max | Notes |
|---|---|---|---|---|
| Odometer | 1–6 | 4–36 | 8 | ✅ |
| Tape Measure | 1–6 | 4–20 | 7 | ✅ scale fits the biggest move; span chip names from → to and the change |
| Unit Split | 2–6 | 3–20 | 7 | ✅ parts of one total: colour per part, % of the total, every colour lit at the end |
| Unit Swarm | 1–6 | 4–24 | 7 | ✅ each stat has its own colour plus a colour key; percents that add up to ≤ 100 become shares |
| Liquid Tubes | 2–6 | 3–16 | 5 | ✅ value on a fixed shelf, sized to fit; the active tube lifts; note card on focus |
| Bento Split (was Bubble Pack) | 2–6 | 3–18 | 7 | ✅ tiles fill the board by share %; shares under 4% keep a 4% tile |
| Scale Zoom | 2–6 | 3–16 | 6 | ✅ camera frames the biggest square shown; crowded tags hide |
| Comet Trail | 2–8 | 2–10 | 6 | ✅ labels are still (no floating); highlight + note = focus card on that point |
| Marked Zones | 3–8 | 2–10 | 6 | ✅ missed / focus areas: target line marks misses, a note marks a point; max 3 areas, note ≤ 60 |
| Depth Flight | — | — | — | ❌ orphan page (not linked anywhere, mounts a missing variant): delete when the owner agrees |

**Process steps.** Fields: title, detail. Heading ≤ 48 for all.

| Variation | Count | Title min–max | Detail max | Notes |
|---|---|---|---|---|
| Morph Relay | 2–6 | 5–12 | 160 | ✅ title is one large line |
| Path Walker | 2–6 | 8–28 | 120 | ✅ (36 passes but wraps to 3 lines) |
| Card Deck | 2–6 | 6–28 | 110 | ✅ card reflowed: smaller numeral, title wraps, detail visible |
| Accordion Focus | 2–6 | 10–48 | 120 | ✅ |
| Number Rail | 2–6 | 10–40 | 160 | ✅ |
| Orbit | 3–6 | 6–32 | 120 | ✅ |
| Block Stack | 2–6 | 6–32 | 160 | ✅ (48 overruns the block) |
| Dolly Pan | 2–6 | 8–28 | 120 | ✅ ghost numeral marked `data-deco` |
| Domino Chain | 2–6 | 8–40 | 160 | ✅ |

**Charts.** Fields: label (title), value (detail). Multi-series item 1 = series names.

| Chart | Variations | Count | Label max | Value digits max | Series name max | Notes |
|---|---|---|---|---|---|---|
| Bar | Spring Rise, Scan Sweep, LED Segments, Glow Wipe | 2–8 | 14 | 10 | — | ✅ |

The caps in these tables are enforced: the editor's `maxlength` comes from each variation's `limits` (stats: `stats-fx.js`; steps: `META` in `steps-fx.js`; charts: `CHART` in `chart-kit.js`).
| Bar | Sort Race | 2–8 | 14 | 6 | — | ✅ 8+ digits overlap during the swap |
| Line | Rise from Flat, Constellation, Bars to Line | 3–8 | 20 | 10 | — | ✅ |
| Line | Focus Zoom | 3–8 | 20 | 4 | — | ✅ 6+ digits hit the "vs" chip |
| Donut | Focus Ring, Radial Ticks | 2–6 | 20 | 10 | — | ✅ |
| Donut | Activity Rings | 2–5 | 20 | 10 | — | ✅ heading ≤ 48 |
| Donut | Bar to Ring | 2–6 | 20 | 8 | — | ✅ 10 digits run off the right edge |
| Pie | Spring Slices, Elastic Shares | 2–7 | 20 | 10 | — | ✅ |
| Pie | Bubble Merge | 2–7 | 20 | 4 | — | ✅ 6+ digits overlap between bubbles |
| Pie | Hover Pop | 2–7 | 20 | 6 | — | ✅ |
| Gauge | all 4 | 1–2 | 24 | 8 | — | ✅ |
| Area | all 4 | 4–9 | 20 | 8 | 10 | ✅ legend moved to its own row under the heading |
| Stacked | all 4 | 3–7 | 20 | 8 | 10 | ✅ |
| Grouped | Emerge, Centre-out Wave, Lane Highlight | 3–7 | 20 | 8 | 10 | ✅ |
| Grouped | Difference Brackets | 3–7 | 20 | 6 | 10 | ✅ 8 digits overlap the bracket chip |

## 4. Test cases: how to write them and how to check them

### 4.1 Every set must ship these test cases (in `SET.tests`, opened with `?test=<name>`)

| Case | Data | Proves |
|---|---|---|
| `default` | The demo data: a real, meaningful example (not lorem ipsum) | The purpose reads at a glance |
| `min` | Min count, shortest text | Not empty or lopsided; hook still works |
| `max` | Max count, every field at its max characters | Nothing overlaps, clips or leaves the frame |
| `big-numbers` | Max count, values at the max digits, mixed sizes (1 : 1,000 ratio) | Numbers don't collapse the layout; smallest item still visible |
| `unbroken` | A 40-character URL or word with no spaces | Wraps inside its box |
| `empty-optional` | Optional fields blank (icon, delta, detail) | Layout closes the gap; no orphan separators |
| `narration` | A real script: one item per spoken sentence | Each item stays up long enough to read (≥ 2.5 words/s at normal pace) |

### 4.2 Use cases (write 2–3 per variation, in `use` / `example`)

The format is a one-line story, the data it needs, and the variation that suits it. Example: "Support ticket volume fell four quarters in a row → 4 values with deltas → Stats · Comet Trail." If a use case needs more items or longer text than section 3 allows, it belongs to another variation.

### 4.3 How to check

1. **Automatic:**
   1. Start a local server in `HTML FILES`: `python -m http.server 8765`.
   2. Open `http://127.0.0.1:8765/rule-check/rule-check.html`. To check one set, add `?only=charts/bar`.
   3. It loads every variation with stress data, seeks to 45%, 62% and 78% of the run, and reports:
      - **overlap:** two visible texts covering each other by more than 18%.
      - **cut by frame edge:** text partly outside 1920×1080.
      - **clipped:** text cut by its own box.
   4. It sweeps length and digits upward. The last step that passes is the max in section 3.
   5. It uses the server's own storage, so saved edits are not touched.
   6. Decorative text (ghost numerals, ruler ticks) must carry `data-deco` so the checker skips it.
   7. Known false alarms to confirm with a screenshot: words still rising through their reveal mask ("clipped"), very large numbers whose text box touches the line above ("overlap" with a counter or label), and digits on an odometer reel.
2. **Screenshot one case:** `rule-check.html?view=bubble-pack&axis=digits&step=4&at=0.7` shows that case full size at 70% of the run.
3. **Manual pass in all 4 themes**, three moments per variation:
   - **Hook (0–0.5 s):** something meaningful moves.
   - **Hold:** the key item is highlighted, everything is readable, and the elements in section 2 are present.
   - **Exit:** nothing pops or jumps.
4. **Pass** = zero automatic issues on every case in 4.1 **and** the manual pass. Record it in the table in section 3.

## 5. Layout rules that stop overlap

1. Text never sets its own size from a width measured at build time, because fonts may not be loaded yet. Keep natural text layout and animate a background, clip or transform instead.
2. Every text slot has a fixed box with `overflow-wrap: anywhere`. Values use tabular numerals.
3. Value text must fit its mark, or move outside it with a leader line. It must never spill over a neighbour.
4. Scale marks by the **largest value in the data**, never by a fixed maximum. The largest mark must stay inside the plot area.
5. Legends, chips and counters get their own reserved area, not a spot that the heading or the marks can grow into.
6. Camera moves (pan, zoom, orbit) may push text past the frame **while moving**. At the hold, everything that matters is inside a 60 px safe margin.

## 6. Checklist for a new set (Group A and later)

- [ ] Purpose, use, avoid and narration written for each variation (section 1).
- [ ] Narration elements present (section 2).
- [ ] `min` / `max` count and `SET.limits` character caps set per variation from checker results (section 3).
- [ ] `SET.tests` holds the 7 cases (section 4.1), and the page is added to `rule-check/pages.js`.
- [ ] Timing adapts to text length, with an optional per-item `secs` for a voiceover line (see the chat set).
- [ ] Rows added to `ITEM-LIMITS.md`, `ASSET-SLOT-RULES.md` and `MOTION-LEDGER.md`.

## 7. Audit, 2026-11-27: status

| # | Where | Issue | Status |
|---|---|---|---|
| 1 | All three sets | No character caps | ✅ Caps per variation, enforced in the editor (section 3) |
| 2 | Stats · Tape Measure | A move's start was off screen and short moves were tiny | ✅ Scale from the biggest move; from → to chip with the change |
| 3 | Stats · Unit Swarm | One colour for everything | ✅ Colour per stat, colour key, share mode for percents |
| 4 | Stats · Liquid Tubes | Big values spilled out of the top; weak focus | ✅ Fixed value shelf sized to fit; active tube lifts with a level mark; note card |
| 5 | Stats · Bubble Pack | Bubbles off screen, overlapping text | ✅ Replaced by Bento Split (rounded tiles sized by share %) |
| 6 | Stats · Scale Zoom | Squares overran the plot | ✅ Camera frames the biggest square shown; crowded tags hide |
| 7 | Stats · Comet Trail | Floating, glitchy labels; no way to explain one point | ✅ Labels pinned at arrival, no drift; highlight + note → focus card |
| 8 | Steps · Card Deck | Title clipped, detail hidden | ✅ Card reflowed |
| 9 | Charts · Area, Stacked, Grouped | Legend collided with the heading | ✅ Legend row under the heading; series names ≤ 10 |
| 10 | Charts, Steps | No unit line, no editor guide | ✅ Optional unit/source line; purpose, use, narration and limits in the guide |
| 11 | Stats · Depth Flight | Orphan, broken page | ⏳ Waiting for the owner's OK to delete |
| 12 | Charts | Per-axis titles; note card on more chart variants | ⏳ Next round |
| 13 | All | No `source` line | ✅ Use the unit/source line |
