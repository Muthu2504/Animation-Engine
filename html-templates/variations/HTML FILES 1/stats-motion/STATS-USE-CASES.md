# Stats: use cases (for explainer videos narrated by an LLM)

This is the brief that comes before any build. It covers:

- what a stat does in a video
- which shape of number fits which variant
- how the same component serves every domain
- how a stat opens and closes on screen

Nothing here has been built yet. Section 6 describes the missing **Headline Stat** variant: a big number with a small line of text.

---

## 1. What a stat does in a narration (its role)

The LLM first decides the *job* of the number in the sentence, then picks the variant. The domain doesn't decide it.

| # | Role | What the viewer should feel | Example narration | Best variant |
|---|------|-----------------------------|-------------------|--------------|
| R1 | **Hook** | "Wait, really?" Stops the scroll in the first 3 s | "Indians lose **₹1.25 lakh crore** a year to online fraud." | Headline Stat, Odometer |
| R2 | **Proof** | Trust; backs a claim just made | "It works: **94%** of patients recovered in 6 weeks." | Headline Stat, Liquid Tubes |
| R3 | **Scale / size** | How big or small something really is | "The plot is **2,400 sq ft**, the size of 6 badminton courts." | Scale Zoom, Tape Measure |
| R4 | **Comparison** | A vs B, who wins and by how much | "Rent: **₹32k** in Bengaluru vs **₹18k** in Pune." | Liquid Tubes, Bento Split |
| R5 | **Change over time** | Growth or decline, momentum | "Revenue went from **₹4 Cr** in 2021 to **₹19 Cr** in 2024." | Comet Trail, Odometer (from → to) |
| R6 | **Part of a whole** | Share, split, composition | "**3 in 10** adults have high blood pressure." | Unit Swarm, Unit Split, Bubble Pack |
| R7 | **Ranking** | Order and who leads | "Top 5 expense categories this month." | Liquid Tubes (sorted), Bento Split |
| R8 | **Progress to a target** | How close we are | "We have raised **₹38 L** of the **₹50 L** goal." | Tape Measure, Marked Zones, *(Progress bar set)* |
| R9 | **Threshold / zone** | Safe, warning or danger | "A blood sugar of **180 mg/dL** is in the high zone." | Marked Zones |
| R10 | **Rate / frequency** | It keeps happening | "A new start-up is registered **every 8 minutes**." | Headline Stat (ticking), Odometer |
| R11 | **Range / estimate** | Uncertainty, a spread | "Construction costs **₹1,800–2,400** per sq ft." | Marked Zones, Tape Measure (band) |
| R12 | **Summary / recap** | Wrap-up of key numbers | "3 numbers to remember…" | Bento Split, Headline Stat (sequence) |

Rule: **one role per scene.** If a sentence has two roles, for example "grew 3× *and* now leads the market", it gets two beats.

---

## 2. Shape of the number → variant

| Data shape | Example | Variants that fit | Variants that don't |
|------------|---------|-------------------|---------------------|
| One number + label | 94% recovered | Headline Stat, Odometer, Liquid Tubes (one tube) | Comet Trail, Bento Split |
| One number + context number | 38 L of 50 L | Tape Measure, Marked Zones, Headline Stat (with sub line) | Unit Swarm |
| Ratio "X in Y" | 3 in 10 | Unit Swarm, Unit Split | Comet Trail |
| 2–5 categories | Expense split | Liquid Tubes, Bubble Pack, Bento Split | Odometer |
| Time series (3–8 points) | Quarterly revenue | Comet Trail | Unit Swarm, Bubble Pack |
| From → to | ₹4 Cr → ₹19 Cr | Odometer, Comet Trail (2 points), Headline Stat (delta) | Bubble Pack |
| Value + zones | BMI 27, overweight band | Marked Zones | Bubble Pack |
| Physical size | 2,400 sq ft, 42 m tall | Scale Zoom, Tape Measure | Unit Swarm (if > 100 units) |
| Very large magnitude | 1.4 billion people | Scale Zoom, Odometer, Headline Stat | Unit Swarm (needs a "1 dot = N" key) |

---

## 3. Domains: the same component, every use case

Each row is a real explainer situation with example values, the unit format and a suggested motion personality. The component stays the same; only the **data, units, colours of meaning and motion tone** change.

### 3.1 Money: finance, expenses, spending, budgets
| Use case | Example values | Format | Variant | Motion tone |
|----------|----------------|--------|---------|-------------|
| Monthly spending breakdown | Rent 32k, Food 12k, Travel 6k, EMI 18k | ₹ with k / L / Cr | Bubble Pack, Liquid Tubes | Calm, settled fill |
| Savings growth | ₹10k/month → ₹23.2 L in 10 yrs | ₹ + period | Comet Trail, Odometer | Steady climb, accelerates at the end (compounding) |
| Budget vs actual | Budget 50k, spent 61k (+22%) | ₹ + % delta | Marked Zones, Tape Measure | Overshoot past the line, red zone |
| Loan / EMI | ₹45,000 EMI, 18% of income | ₹ + % | Headline Stat + sub line | Firm, no bounce |
| Inflation / price rise | Milk ₹42 → ₹58 (+38%) | ₹ from → to | Odometer | Digits roll up |
| Company results | Revenue ₹19 Cr, profit 12% | ₹ Cr + % | Headline Stat, Bento Split | Confident, quick |
| Fundraising / goal | ₹38 L of ₹50 L | ₹ of ₹ | Tape Measure | Measure extends, stops short of the goal |

### 3.2 Time: years, quarters, months, durations
| Use case | Example values | Format | Variant | Motion tone |
|----------|----------------|--------|---------|-------------|
| Quarterly results | Q1 12, Q2 15, Q3 11, Q4 21 | Q1–Q4 + unit | Comet Trail, Liquid Tubes | Point by point, the camera follows |
| Year over year | 2020 → 2025 users | Years on the x axis | Comet Trail | Trail draws left to right |
| Time saved | 6 hrs → 40 min | h / min | Odometer (count down), Headline Stat | Fast drop |
| Age / history | "Built **1,200 years** ago" | years | Headline Stat, Scale Zoom | Slow, weighty |
| Deadline / duration | "**18 months** to complete" | months | Tape Measure (timeline), Marked Zones (phases) | Even, linear |
| Frequency | "Every **8 minutes**" | per unit time | Headline Stat (ticking pulse) | Rhythmic loop |

### 3.3 Area, size, square footage, distance
| Use case | Example values | Format | Variant | Motion tone |
|----------|----------------|--------|---------|-------------|
| Flat / plot size | 1,250 sq ft, 2BHK | sq ft / m² | Scale Zoom (compare with a known object), Tape Measure | Measured, precise |
| Land / city area | 603 km² | km² / acres / hectares | Scale Zoom | Pull back to reveal the size |
| Room comparison | Bedroom 140, Hall 220, Kitchen 90 sq ft | sq ft per room | Bubble Pack (area = size), Bento Split | Pieces settle into a floor plan |
| Distance | 42 km, 3.2 m | km / m / cm | Tape Measure | Tape unrolls |
| Price per area | ₹8,500 / sq ft | ₹ per unit | Headline Stat, Marked Zones (market range) | Clean |

### 3.4 Construction and real estate
| Use case | Example values | Format | Variant | Motion tone |
|----------|----------------|--------|---------|-------------|
| Cost breakdown | Material 55%, Labour 30%, Approvals 15% | % of total | Unit Split, Bubble Pack | Blocks stack up |
| Project progress | Foundation ✓, Structure 70%, Finishing 0% | % per phase | Marked Zones, *(Steps set)* | Builds bottom-up |
| Material quantity | 4,800 bricks, 320 bags of cement | count + unit | Unit Swarm (1 icon = 100), Odometer | Pieces pile in |
| Height / floors | 42 m, 14 floors | m / floors | Tape Measure (vertical), Scale Zoom | Rises upward |
| Cost range | ₹1,800–2,400 / sq ft | range | Marked Zones (band) | Band sweeps open |
| Timeline overrun | Planned 12 mo, actual 17 mo (+42%) | months + delta | Tape Measure (overshoot) | Passes the mark, warning colour |

### 3.5 Medicine and health (by category)
| Use case | Example values | Format | Variant | Motion tone |
|----------|----------------|--------|---------|-------------|
| Prevalence | 1 in 11 adults has diabetes | X in Y | Unit Swarm, Unit Split | Calm, respectful (no bounce) |
| Test result vs range | Sugar 180 mg/dL (normal < 140) | value + unit + zones | Marked Zones | Needle settles into its zone |
| Dosage | 500 mg, twice a day | mg + frequency | Headline Stat | Clear, static hold |
| Recovery / efficacy | 94% recovered, placebo 61% | % vs % | Liquid Tubes | Fill, no celebration |
| Drug categories | Antibiotics 34%, Painkillers 22%… | % by category | Bubble Pack, Liquid Tubes (sorted) | Settle |
| Vital trend | BP over 6 months | time series | Comet Trail | Smooth, slow |
| Risk increase | Smoking: lung cancer risk **15–30×** | multiplier | Scale Zoom, Headline Stat | Weighty, grows |

Tone rule for health: never use playful bounce, confetti or celebratory overshoot on illness, death or risk numbers.

### 3.6 Other domains the LLM will meet
| Domain | Typical stat | Variant |
|--------|--------------|---------|
| Education | Pass rate 87%, 1 teacher per 40 students | Liquid Tubes, Unit Swarm |
| Marketing / SaaS | Conversion 3.2%, churn 5%, MRR ₹12 L | Headline Stat, Comet Trail, Marked Zones |
| Environment | CO₂ 421 ppm, 1.2 °C warmer | Marked Zones, Comet Trail |
| Population / society | 1.43 billion, 65% under 35 | Scale Zoom, Unit Split |
| Sports | 183 runs off 120 balls, 52% win rate | Odometer, Liquid Tubes |
| Tech performance | Load time 4.2 s → 0.8 s, 99.9% uptime | Odometer (down), Marked Zones |
| Food / nutrition | 250 kcal, 12 g protein | Bento Split, Liquid Tubes |
| Travel / logistics | 1,400 km, 2-day delivery | Tape Measure, Headline Stat |
| Agriculture | Yield 3.8 t/hectare, +18% | Headline Stat, Comet Trail |

---

## 4. Stats as the hook (first 3–5 seconds)

A hook stat is **one big number and one short line**. The number is the headline; the line tells you what it is.

### Hook patterns the LLM can use
| Pattern | Big number | Small line |
|---------|------------|------------|
| Shock size | ₹1.25 lakh crore | lost to online fraud every year |
| 1 in X | 1 in 4 | Indians will face a mental-health issue |
| Frequency | Every 8 min | a new start-up is registered |
| Counter-intuitive | 0% | of your EMI goes to principal in month 1* |
| Time | 11 hours | the average Indian spends on screens daily |
| Multiplier | 3× | longer stay for teams who invite a teammate |
| Before → after | 6 hrs → 40 min | to file your taxes with this method |

### Hook rules
- **Readable in ≤ 2 s:**
  - number ≤ 8 characters, units included (`₹1.25L Cr`, `1 in 4`, `94%`)
  - line ≤ 60 characters, one clause
- **The number lands on the narrator's stressed word.** The count-up or roll finishes on the word, not before it.
- **Hold ≥ 1.5 s after landing.** The viewer needs time to register it.
- **One accent only:** the number takes the accent colour and the line stays neutral.
- **Source line (optional):** for a factual claim, a tiny source line, for example "Source: RBI 2025", ≤ 40 characters.

---

## 5. How a stat starts and ends (the whole life on screen)

Every stat scene has 4 phases. Each variant must define all four, so the visual never "just appears" or "just cuts".

| Phase | Purpose | Typical length | Motion options (by tone) |
|-------|---------|----------------|--------------------------|
| **1. Enter** | Bring the frame in before the number | 0.3–0.6 s | Calm: fade + rise 24 px · Confident: scale 0.92 → 1 spring · Dramatic: from black, light sweep · Technical: grid or axis draws first |
| **2. Build** | The value forms in sync with the narration | 0.8–2.5 s | Count-up (ease-out, decelerates into the value) · digit roll (Odometer) · fill / grow (Tubes, Tape) · units pile in (Swarm) · trail draws (Comet) · pull-back reveal (Scale Zoom) |
| **3. Land + hold** | The value is final; meaning is added | 1.5–4 s (up to 15 s when explained) | Small settle (no wobble for serious tones) · label / unit / delta chip appears · explain-layer focus, note, arrow · optional threshold flash for zones |
| **4. Exit** | Hand over to the next scene cleanly | 0.3–0.5 s | Fade + drift up 16 px · number shrinks into a corner chip (to carry into the next scene) · camera push-through into the next item · match cut: the number becomes the next scene's first value |

### Motion tone presets (pick one per video, not per scene)
| Tone | Used for | Easing | Overshoot |
|------|----------|--------|-----------|
| Calm | Health, finance advice, education | Ease-out, critically damped | None |
| Confident | Business results, product, SaaS | Spring, light | ≤ 3% |
| Dramatic | Hooks, shock stats, news | Slow build, hard land | None; weight comes from timing |
| Technical | Engineering, construction, data | Linear or stepped, grids | None |
| Energetic | Sports, social media, youth topics | Snappy spring | ≤ 6% |

---

## 6. Missing variant: **Headline Stat** (big number + small text)

There is no variant yet that just says *one number and what it means*. It is the most common stat in explainers and the default hook.

**Slots**
- `value`: the big number, ≤ 8 characters (`94%`, `₹1.25L`, `1 in 4`, `3×`, `11 hrs`)
- `prefix` / `suffix`: currency or unit, if it isn't in the value
- `label`: the small line, ≤ 60 characters
- `context` (optional): a sub line, delta or comparison, ≤ 40 characters (`▲ 22% vs last year`, `of ₹50 L goal`)
- `source` (optional): ≤ 40 characters
- `tone`: calm | confident | dramatic | technical | energetic

**Motion variations to build (one personality each, same component)**
1. **Count Land:** the number counts up and decelerates onto the stressed word; the label slides in under it.
2. **Digit Roll:** odometer-style digits roll in, stagger from right to left, and lock one by one.
3. **Type Reveal:** the label types first, then the number punches in (good for "1 in X" and questions).
4. **Mask Wipe:** the number is revealed by a clean horizontal mask; the context chip follows.
5. **Scale Settle:** the number starts large and soft and settles to size with depth; a dramatic hook.
6. **Ticker Pulse:** for frequency stats, the number holds and a small pulse ring repeats on the unit ("every 8 min").
7. **From → To:** the old value is struck through, the new value counts in and a delta chip pops.
8. **Sequence (recap):** 2–4 headline stats in turn, one in focus at a time, the others dimmed. Show all, teach one by one.

**Exit options:** fade up, shrink to a corner chip (carry-over), or match-cut into the next stat.

---

## 7. Number formatting rules (all variants)

- **Currency:** ₹ with Indian grouping (`1,25,000`), short forms `k`, `L`, `Cr`. Also `$`, `€` and `£` with western grouping. Never mix both systems in one scene.
- **Big numbers:** shorten above 6 digits (`1.43B`, `₹19 Cr`). The count-up runs on the full value and displays the short form.
- **Decimals:** at most 1 place for %, at most 2 for money. Keep the trailing `.0` off.
- **Percent change:** always signed with an arrow (`▲ 22%`, `▼ 8%`). Colour by *meaning*, not by sign: a drop in cost is good.
- **Ranges:** `1,800–2,400` with an en dash; the build animates the band, not two separate numbers.
- **Approximate:** `~` or "about" in the label; never fake precision (`≈ 2.3 M`, not `2,317,442`) unless it is a hook.
- **Units:** always show the unit, in the suffix, the label or the axis title. A bare number is never allowed.
- **Negative / zero:** must render (`−₹4,000`, `0%`); zero has no count-up, it just lands.

---

## 8. Test cases every stats variant must pass

| # | Case | Expectation |
|---|------|-------------|
| T1 | Max-length value + label | No overlap, no wrapping of the number, the label wraps to ≤ 2 lines |
| T2 | Tiny value (0, 0.5%) | Still visible; bars or units show a minimum mark |
| T3 | Huge value (₹1,25,00,00,00,000) | Shortened to `₹1.25L Cr`; the count-up stays smooth |
| T4 | Negative or decline | Correct sign, meaning colour, downward motion |
| T5 | Max items (5 categories / 8 points) | Labels and legend fit; no collisions |
| T6 | Min items (1) | The layout centres; no empty axes |
| T7 | Equal values | Ties are shown equal; no false ranking |
| T8 | One outlier (100 vs 3) | The small item still reads (minimum size + label outside) |
| T9 | Range / estimate | The band renders; no single fake value |
| T10 | Hook timing | The value lands by 2 s; hold ≥ 1.5 s |
| T11 | Explain layer | Focus / note / arrow on any item, as per the explain-layer rules |
| T12 | Each tone preset | Health = no bounce; energetic overshoot ≤ 6% |

---

## 9. Decision guide for the LLM (narration → visual)

1. **What is the number's role?** (Section 1.) This picks the variant family.
2. **What shape is the data?** (Section 2.) This confirms or switches the variant.
3. **Which domain?** (Section 3.) This sets units, format and colour meaning.
4. **Which tone?** (Section 5.) This sets the easing and overshoot for the whole video.
5. **Is it the hook?** If so, use Headline Stat, value ≤ 8 characters and label ≤ 60, landing on the stressed word.
6. **Does the narrator dwell on it?** If so, add explain-layer focus, note and hold, up to 15 s.
7. **What comes next?** Pick the exit: fade, corner chip or match cut.
