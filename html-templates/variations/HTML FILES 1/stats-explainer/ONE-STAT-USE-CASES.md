# One Stat: one variation for every stat use case

**Page:** `v00-one-stat.html`. The gallery's "Try a use case" links run every case below.

**How it works:** One big number lands, and only the slots you fill appear. The narration decides what to fill; the template never changes. This guide is the full use-case brief for this one variation. The general brief is `../stats-motion/STATS-USE-CASES.md`.

---

## 1. The parts

| Slot | Where it is set | What appears | Leave empty and… |
|------|-----------------|--------------|------------------|
| **Value** (item 1) | Value field | The big number. Its *shape* picks the build (§2). | Required |
| **Label** (item 1) | Label field | One line under the number, ≤ 60 chars | No line |
| **Context chip** (item 1) | Context field | A DeltaBadge (`+22% vs last year`) coloured by meaning, or a plain pill | Worked out from goal / zones / change, else none |
| **Goal** | Slots → Goal | Progress bar to a goal marker; overshoot in the warning/success colour; chip `76% of goal` / `+22% over goal` | No bar |
| **Zones** | Slots → Zones | Scale with coloured zones and a needle; chip `Diabetes · 14 above 126`. `*` marks a good middle zone | No scale |
| **Familiar size** | Slots → Familiar size | `≈ 2.7 badminton courts` line | No line |
| **Trend** | Slots → Trend, labels, callout, axis names | LineGraph-style chart with values on the points, axis names, and an optional callout (`3, Monsoon dip`) | No chart |
| **More numbers** (items 2–6) | Add items; Style → "Numbers 2–6 show as" | A row of small numbers, points one per beat, parts of the total, compare bars, or a ranked list | Nothing |
| **Short name** | Slots → Short name | The big number's name in bars / ranking (`Bengaluru`) | The label is used |
| **Source** | Unit / source line | A tiny source line under everything | No line |
| **Kicker / heading** | Kicker, Heading | Small title above | None |
| **Explain** (any item) | Focus / note / explain | Focus, note and arrow, plus the editorial caption, after the build | Nothing |

There's one rule: **one role per scene**. Use at most one scale or chart (goal, zones, range or trend), plus the more-numbers.

## 2. The value's shape decides the build

| Write the value as | Build | Example |
|--------------------|-------|---------|
| A number with a unit | Counts up and lands on the stressed word | `₹21 Cr`, `94%`, `1,250 sq ft`, `−₹4,000`, `0` |
| `A → B` | The old value shows (`from ₹4 Cr`); the new one counts on from it; the old one is struck through on landing. The change chip is worked out when the units match | `₹4 Cr → ₹19 Cr`, `6 hrs → 40 min` |
| `A–B` (or `A to B`) | Both ends count in; a band opens from the middle on a measured scale | `₹1,800–2,400`, `6–8 weeks` |
| `X in Y` / `X out of Y` | People (dots above 20) fade in, then the share lights up one by one | `3 in 10`, `1 in 4` |
| `Every …` | A clock ring sweeps and pulses on every cycle | `Every 3 min` |
| Text | Lands as text | `Record` |

## 3. Narration role → what to fill

| Role | Narration | Fill | Preset |
|------|-----------|------|--------|
| Hook | "Adults spend **11 hours** a day on screens." | Value, label · tone Dramatic | `hook` |
| Proof | "**94%** of patients felt better." | Value, label, chip `+31% vs placebo`, source · tone Calm | `proof` |
| Size / scale | "The plot is **2,400 sq ft**, about 2.7 badminton courts." | Value, label, Familiar size | `size`, `area` |
| Change | "Revenue went from **₹4 Cr** to **₹19 Cr**." | Value `₹4 Cr → ₹19 Cr` | `change`, `timeSaved` |
| Over time | "Q4 revenue hit **₹21 Cr**, after a monsoon dip." | Value + Trend + callout | `trend`, `saas`, `climate` |
| Comparison | "Bengaluru rent is **₹32k**, Hyderabad 22k, Pune 18k." | Items 2–3, show as Compare bars, Short name | `compare` |
| Ranking | "**UPI** leads with 64%, then cards, cash…" | Items 2–6, show as Ranked list | `ranking` |
| Part of a whole | "**3 in 10** adults…" or "₹48 L: materials, labour…" | `3 in 10` value, or items as Parts | `oneInX`, `parts` |
| Progress to a goal | "**₹38 L** raised of ₹50 L." | Goal | `target`, `construction` |
| Over a limit | "**₹61k** spent against a ₹50k budget." | Goal · good = Down | `overBudget` |
| Threshold / zone | "Sugar **140 mg/dL**, in the diabetes range." | Zones · good = Down | `zone`, `bmi` |
| Frequency | "An order **every 3 minutes**." | Value `Every 3 min` | `frequency` |
| Range | "**₹1,800–2,400** per sq ft." | Value `A–B` | `range` |
| Support numbers | "₹2.4 Cr saved: 1,200 trucks, 14% shorter routes…" | Items 2–4, show as Row | `support`, `sport` |
| Supporting points | "94% felt better. 1,200 patients. 3× faster…" | Items 2–4, show as Points | `points` |
| Recap | "3 numbers to remember…" | Heading + items as Row | `recap` |

## 4. Domains (same variation, different data)

| Domain | Preset | What's used |
|--------|--------|-------------|
| Finance | `finance`, `overBudget`, `change` | ₹ with Indian grouping, `good = Down` for costs, source line |
| Quarters / years | `quarter`, `trend`, `saas` | Trend with Q1–Q4 or year labels and axis names |
| Area / size | `area`, `size`, `range` | sq ft, ≈ familiar size, ranges |
| Construction | `construction`, `parts`, `range` | Goal in floors, cost parts, range per sq ft |
| Medicine | `proof`, `zone`, `bmi`, `oneInX`, `points` | Calm tone (no bounce), zones, `X in Y` |
| SaaS / sport / climate | `saas`, `sport`, `climate` | Energetic / technical tones, trend, small numbers |

## 5. Timing (30 fps, seek-safe)

1. **Enter** (0.2 s): the frame comes in by tone.
2. **Build:** the number counts and lands at about 1.4–2.4 s, depending on tone. Goal bars, zone needles and range bands move *with* the count.
3. **Land and hold:** the label, chip and ≈ line arrive. The trend draws after landing (axes, then the line point by point, then the callout). After that come the more-numbers, forward only:
   - row: every 0.23 s
   - parts: every 0.3 s
   - bars and ranking: every 0.4 s, in list order
   - points: every 0.9 s, one per narration beat
4. **Explain:** if an item has a focus, note or explain, it plays after everything has built.
5. **Hold, then exit:** about 3 s on the finished frame, then the exit (fade, corner chip, or hold).

Scene length adapts to what's filled. A plain number lasts about 6.6 s; a trend plus five more numbers lasts longer.

## 6. Formatting and tone rules

- **Units:** always show a unit (in the value, the label or an axis name).
- **Grouping:** Indian grouping only when written (`1,25,000`).
- **Signs:** use a real minus (`−₹4,000`).
- **Chip colour:** by meaning (good = Up or Down), not by sign.
- **Calm tone:** for health and money advice; never bounces.
- **Energetic tone:** overshoot of 6% or less.
- **Hook:** value of 8 characters or less, label of 60 or less, and it lands on the stressed word.

## 7. Stress cases (presets)

| Preset | What it tests |
|--------|---------------|
| `max` | Longest heading, label, value and source |
| `zero` | Lands without counting |
| `negative` | Real minus, red meaning |
| `text` | A non-number value |
| `chipExit` | The number shrinks into a corner chip for the next scene |
