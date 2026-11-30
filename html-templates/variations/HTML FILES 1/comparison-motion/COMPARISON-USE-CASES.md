# Comparison: use cases (for explainer videos narrated by an LLM)

This is the brief that comes before any build. It covers:

- what a comparison does in a video
- which shape of comparison fits which variant
- how the same component serves every domain
- how a comparison is narrated, and how it opens and closes on screen

Nothing here has been built yet. Section 7 lists the **missing variants**. The most important one is **Number Duel**: two big numbers, each with a small line of text.

Current variants: **Split Wipe**, **Table Scan** (Columns in the classic look), **Balance**, **Flip Cards** and **Versus**.

---

## 1. What a comparison does in a narration (its role)

The LLM first decides the *job* of the comparison in the script, then picks the variant. The domain doesn't decide it.

| # | Role | What the viewer should feel | Example narration | Best variant |
|---|------|-----------------------------|-------------------|--------------|
| C1 | **Hook (contrast)** | "That gap is huge." Stops the scroll in the first 3 s | "Rent in Bengaluru: **₹32k**. In Pune: **₹18k**." | Number Duel*, Versus |
| C2 | **Choose between options** | Clarity: "now I can decide" | "Term vs endowment insurance: here's how they differ." | Split Wipe, Table Scan |
| C3 | **Old way → new way** | Relief; the new way is easier | "Manual reports take 3 days; automated ones take 5 minutes." | Split Wipe, Before → After* |
| C4 | **Mistake → fix** | "I do that. Here's how to stop." | "Don't email spreadsheets. Share one live dashboard instead." | Flip Cards |
| C5 | **Myth vs fact** | Corrected belief | "Myth: you need 8 glasses of water. Fact: it depends on food and climate." | Flip Cards (myth / fact labels) |
| C6 | **Trade-off (no winner)** | "Both have a cost" | "Renting is flexible; buying builds equity." | Balance, Split Wipe |
| C7 | **Pros and cons of ONE thing** | A fair, balanced view | "Electric cars: cheap to run, but slow to charge." | Pros / Cons* |
| C8 | **Spec / feature match-up** | Precise, factual | "Free plan vs Pro: storage, seats, support, exports." | Table Scan |
| C9 | **Head-to-head** | Energy, rivalry | "Mumbai vs Delhi: which city costs more to live in?" | Versus |
| C10 | **More than two options** | Overview, then a pick | "SIP, FD, gold and PPF across return, risk and lock-in." | Option Grid* |
| C11 | **Where each sits on a scale** | Relative position | "On risk, FD sits low, mutual funds in the middle, crypto at the top." | Spectrum* |
| C12 | **Verdict / recommendation** | A clear take-away | "So for a 5-year goal, the SIP wins." | Any variant + the Verdict end-beat (section 5) |

\* = a missing variant, see section 7.

Rules:
- **One role per scene.** If a script both compares AND recommends, the recommendation is a separate end-beat (C12), not a coloured winner from the start.
- **Neutral by default.** Only C3, C4 and C5 may give the two sides a meaning (old / new, wrong / right, myth / fact). Everything else uses two equal, mild colours. Neither side may look like "the answer" before the narration says so.

---

## 2. Shape of the comparison → variant

| Data shape | Example | Variants that fit | Variants that don't |
|------------|---------|-------------------|---------------------|
| 2 sides × 2–5 matching points (text) | Manual vs automated: 4 points | Split Wipe, Table Scan, Versus | Number Duel |
| 2 sides × 1 headline number each | ₹32k vs ₹18k | Number Duel*, Versus (tiles only) | Table Scan |
| 2 sides × several numbers | Plan A vs B: price, storage, seats | Table Scan (values in cells), Number Duel* (sequence) | Flip Cards |
| Wrong / right pairs (+ how to fix) | 4 mistakes and their fixes | Flip Cards | Balance |
| Weights (points that "count") | Rent vs buy factors | Balance | Spectrum |
| 1 subject, good + bad lists (unequal counts) | EV: 4 pros, 2 cons | Pros / Cons* | Split Wipe (expects pairs) |
| 3–4 options × 2–5 criteria | SIP / FD / gold / PPF | Option Grid* | Split Wipe, Balance |
| 2–5 items on one axis | Risk: FD → crypto | Spectrum* | Table Scan |
| One thing, two states (time) | Room before / after renovation | Before → After* | Balance |

Limits (the current set): side names ≤ 26 characters · points ≤ 26 characters · 2–5 rows · "How" ≤ 34 characters (Flip Cards).

---

## 3. Domains: the same component, every use case

The component stays the same. Only the **side names, point wording, units, meaning (neutral or old/new or wrong/right) and motion tone** change.

### 3.1 Money: finance, expenses, spending, investing
| Use case | Example sides and points | Role | Variant | Tone |
|----------|--------------------------|------|---------|------|
| Rent vs buy a home | Flexible to move ↔ Builds equity; No repair bills ↔ Yours to change | Trade-off | Balance | Calm |
| Term vs endowment insurance | Premium ₹12k ↔ ₹48k; Cover ₹1 Cr ↔ ₹10 L; Returns none ↔ 4–5% | Choose | Table Scan | Calm |
| SIP vs FD vs gold vs PPF | Return, risk, lock-in, tax | > 2 options | Option Grid* | Calm |
| Credit card vs debit card | Interest-free days ↔ No debt; Rewards ↔ No fees | Choose | Split Wipe | Calm |
| Old vs new tax regime | Deductions allowed ↔ Lower slab rates; Rate at ₹10 L: 20% ↔ 10% | Choose | Table Scan, Number Duel* | Technical |
| Cash vs UPI spending habits | Cash makes you feel the spend ↔ UPI makes it invisible | Insight | Split Wipe | Calm |
| Budget vs actual | Planned ₹50k ↔ Spent ₹61k | Hook / gap | Number Duel* | Dramatic |
| Common money mistakes | Minimum due only ✕ → Pay in full ✓ · How: Turn on auto-pay | Mistake → fix | Flip Cards | Confident |
| Myths about saving | "Need a big salary" → "Start with ₹500/month" | Myth vs fact | Flip Cards | Calm |

### 3.2 Time: years, quarters, then vs now
| Use case | Example | Role | Variant | Tone |
|----------|---------|------|---------|------|
| This year vs last year | Revenue ₹4 Cr ↔ ₹19 Cr; Team 12 ↔ 48 | Change | Number Duel* (sequence), Table Scan | Confident |
| Q1 vs Q4 | Churn 8% ↔ 3% | Change | Number Duel* | Confident |
| 1990 vs today | Phone call ₹16/min ↔ Free; Flight Delhi–Mumbai ₹2,500 ↔ ₹4,000 | Then vs now | Split Wipe, Before → After* | Calm |
| Time to do a task: old vs new | 6 hrs ↔ 40 min | Old → new | Number Duel*, Split Wipe | Confident |
| Weekday vs weekend routine | Up at 6 ↔ Up at 9 | Insight | Split Wipe | Energetic |

### 3.3 Area, size, square footage, space
| Use case | Example | Role | Variant | Tone |
|----------|---------|------|---------|------|
| 2BHK vs 3BHK | 1,050 ↔ 1,450 sq ft; ₹72 L ↔ ₹98 L; EMI ₹58k ↔ ₹79k | Choose | Table Scan | Technical |
| Carpet vs built-up vs super built-up area | What each includes | > 2 options | Option Grid* | Technical |
| Plot A vs plot B | Corner, east-facing ↔ Mid-row, cheaper | Trade-off | Balance | Calm |
| City vs suburb living | Commute 20 min ↔ 70 min; Rent ₹40k ↔ ₹22k | Trade-off | Balance, Split Wipe | Calm |
| Price per sq ft by locality | 4 areas on one axis | Position | Spectrum* | Technical |

### 3.4 Construction and real estate
| Use case | Example | Role | Variant | Tone |
|----------|---------|------|---------|------|
| RCC frame vs load-bearing walls | Taller buildings ↔ Cheaper for 1–2 floors | Choose | Split Wipe, Table Scan | Technical |
| Red brick vs AAC block | Weight, cost, insulation, build speed | Choose | Table Scan | Technical |
| Ready-to-move vs under-construction | Move in now ↔ 15–20% cheaper; No delay risk ↔ Builder risk | Trade-off | Balance | Calm |
| Common site mistakes | Curing 2 days ✕ → Cure 7+ days ✓ · How: Wet-cover twice a day | Mistake → fix | Flip Cards | Technical |
| Contractor quote A vs B | ₹1,850 ↔ ₹2,200 per sq ft; materials included ✓ ↔ ✓ | Choose | Table Scan, Number Duel* | Technical |
| Before / after renovation | Old kitchen → new kitchen | Old → new | Before → After* | Confident |

### 3.5 Medicine and health (by category)
| Use case | Example | Role | Variant | Tone |
|----------|---------|------|---------|------|
| Generic vs branded medicine | Same salt ↔ Same salt; ₹30 ↔ ₹180 a strip | Myth-busting / choose | Table Scan, Number Duel* | Calm |
| Type 1 vs type 2 diabetes | Cause, age of onset, treatment | Explain the difference | Split Wipe, Table Scan | Calm |
| Antibiotic vs antiviral | Kills bacteria ↔ Slows viruses; Not for colds ↔ For flu, herpes… | Explain | Split Wipe | Calm |
| Cold vs flu vs COVID symptoms | Fever, ache, smell loss… | > 2 options | Option Grid* | Calm |
| Medication myths | "Stop antibiotics when you feel better" → "Finish the course" · How: Set a dose reminder | Myth vs fact | Flip Cards | Calm |
| Treatment A vs B | Recovery 94% ↔ 61% | Proof | Number Duel* | Calm, no celebration |
| Healthy vs risky habit | Walk 30 min ↔ Sit 10 hrs | Insight | Split Wipe | Calm |

Tone rule for health: no bounce, no clash (avoid **Versus**), no "winner" glow on illness or risk. Mistake / myth colours stay mild.

### 3.6 Other domains the LLM will meet
| Domain | Typical comparison | Variant |
|--------|--------------------|---------|
| Tech / SaaS | Tool A vs tool B, monolith vs microservices, iOS vs Android | Table Scan, Versus, Split Wipe |
| Education / careers | Engineering vs commerce, online vs offline classes | Balance, Split Wipe |
| Marketing | Organic vs paid, reels vs posts | Split Wipe, Number Duel* |
| Food / nutrition | Brown vs white rice, ghee vs oil (per 100 g) | Table Scan |
| Travel | Train vs flight (time, cost, comfort) | Table Scan, Balance |
| Environment | EV vs petrol car (cost/km, CO₂) | Number Duel*, Table Scan |
| Sports | Player A vs player B stats | Versus, Table Scan |
| Legal / admin | Will vs nomination, LLP vs Pvt Ltd | Split Wipe, Table Scan |
| Productivity / habits | Busy vs productive | Split Wipe, Flip Cards |

---

## 4. Comparison as the hook (first 3–5 seconds)

A hook comparison is **two big values (or two words) and one short line**. The *gap* between them is the hook.

| Pattern | Left | Right | Small line |
|---------|------|-------|------------|
| Price gap | ₹32k | ₹18k | rent for the same 2BHK, Bengaluru vs Pune |
| Time gap | 6 hrs | 40 min | to file your taxes, old way vs this way |
| Same thing, different price | ₹180 | ₹30 | same medicine, branded vs generic |
| Then vs now | ₹16/min | ₹0 | a phone call in 1999 vs today |
| Expectation vs reality | 8 glasses | it depends | how much water you really need |
| Rival names | Mumbai | Delhi | which city really costs more? |

Hook rules:
- **Readable in ≤ 2 s:** each value ≤ 8 characters; the line ≤ 60 characters.
- **Left lands first, then right**, each on the narrator's stressed word. The gap is felt in the pause between them.
- **Both values have equal weight.** Same size, same colour strength. Don't pick a side in the hook.
- **Hold ≥ 1.5 s** after the right value lands, then hand over to the full comparison or the next scene.
- **Source line (optional)** for factual claims, ≤ 40 characters.

---

## 5. Narration sync and the whole life on screen

### 5.1 The narration contract (every variant)
- **Name both sides first**, e.g. "Manual versus automated."
- **Per row:** left point (it lights up), a short pause, then the right point answers.
- **Never show both points of a row at once** while the voice is explaining.
- **Earlier rows step back** (dimmed, still readable).
- **At the end, everything comes back** together so the viewer sees the whole comparison.
- **One beat per point.** A beat is about 0.72 × the pace beat; the "How" on Flip Cards is a third beat.
- **The spoken point** gets the only ring or highlight on screen.

### 5.2 The four phases (each variant must define all four)
| Phase | Purpose | Length | Motion options |
|-------|---------|--------|----------------|
| **1. Enter** | Set up the two sides before any point | 0.6–1.6 s | Calm: panels fade and rise · Confident: divider draws, side labels pop · Energetic: tiles charge in and collide (Versus) · Technical: table lines draw |
| **2. Build** | Points arrive in narration order | 1 beat per point | Wipe out of the divider (Split Wipe) · band scans to the row (Table Scan) · drops into a pan (Balance) · card flips (Flip Cards) · callout slides in (Versus) |
| **3. Resolve + hold** | The whole comparison at once | 1.5–4 s (up to 15 s when explained) | All rows return to full strength · optional explain-layer focus on one row · optional **Verdict end-beat** (below) |
| **4. Exit** | Hand over cleanly | 0.3–0.5 s | Fade + drift up · collapse to the chosen side's label (carries into the next scene) · match cut into the next comparison |

**Verdict end-beat (optional, role C12):** this is the only moment one side may be emphasised.
- It happens only after the narration states the verdict, e.g. "So for most people, automated wins".
- The chosen side gets a soft ring and a small "Best for …" chip.
- The other side stays visible and is not greyed out.

### 5.3 Motion tone presets (pick one per video)
| Tone | Used for | Variants that suit | Overshoot |
|------|----------|--------------------|-----------|
| Calm | Health, finance advice, education | Split Wipe, Table Scan, Balance, Flip Cards | None |
| Confident | Product, business, old → new | Split Wipe, Flip Cards, Number Duel* | ≤ 3% |
| Technical | Construction, specs, engineering | Table Scan, Option Grid*, Spectrum* | None |
| Energetic | Sports, rivalries, youth topics | Versus, Number Duel* | ≤ 6% |
| Dramatic | Hooks, big gaps | Number Duel*, Versus (tiles only) | None; weight comes from timing |

### 5.4 Colour rules
- **Two mild side colours** (soft tint, soft outline, small dots and marks), with all text in the normal text colour. No side is a solid "winner" block.
- **Meaning colours** (mild red / green) only for mistake → fix and myth → fact.
- **Editable:** theme tokens or a custom colour per side. Text on any filled colour flips dark or light automatically.

---

## 6. Wording rules for the points (the LLM writes these)
- **Parallel pairs:** the right point answers the left one on the same aspect, e.g. "3 days to build" ↔ "Ready in 5 minutes", not "3 days to build" ↔ "Cheaper".
- **≤ 26 characters per point**, with no full sentences. The narration carries the detail.
- **Same unit on both sides of a row** (₹/month vs ₹/month). Never compare ₹/month with ₹/year.
- **Numbers inside points** follow the stats formatting rules: Indian grouping, `k / L / Cr`, signed % with an arrow.
- **Unequal lists:** if there are no natural pairs (4 pros, 2 cons), don't force them. Use Pros / Cons*.
- **No loaded words** on neutral comparisons: "bad", "worse" and "old-fashioned" are for mistake → fix only.
- **"How" lines (Flip Cards):** start with a verb, ≤ 34 characters, e.g. "Turn on auto-pay".

---

## 7. Missing variants (to build next, one motion personality each)

| # | Variant | What it shows | Slots | Motion idea |
|---|---------|---------------|-------|-------------|
| 1 | **Number Duel** | Two big numbers, each with a small line. The comparison hook | `leftValue`, `leftLabel`, `rightValue`, `rightLabel`, `line` (≤ 60), optional `gap` chip ("5.3× faster", "−44%"), `source` | Left value counts and lands, then the right value counts and lands, then a gap chip grows between them on the stressed word |
| 2 | **Before → After** | One subject in two states (renovation, process, habit) | `subject`, `before` points, `after` points, optional image slots | One card; a sweep line crosses it and turns "before" into "after" in place, point by point |
| 3 | **Pros / Cons** | One subject, good and bad lists of different lengths | `subject`, `pros[]` (≤ 5), `cons[]` (≤ 5) | The subject sits in the centre; each point slides out to its side as it is spoken, and the lists don't need to pair |
| 4 | **Option Grid** | 3–4 options × 2–5 criteria | `options[]` (≤ 4), `criteria[]` (≤ 5), cell values | A column cursor moves criterion by criterion; each criterion's cells light up across all options together |
| 5 | **Spectrum** | 2–5 items placed on one axis | `axisLow`, `axisHigh`, `items[{label, position}]` | The axis draws, then each item drops onto its spot with a pin, and a bracket shows the range |
| 6 | **Verdict** *(end-beat add-on)* | The recommendation after any comparison | `pick` (A/B), `reason` (≤ 40) | A soft ring settles on the chosen side and a "Best for …" chip appears; nothing else dims |

---

## 8. Test cases every comparison variant must pass

| # | Case | Expectation |
|---|------|-------------|
| T1 | Max text: 26-character points, long side names | No overlap; ellipsis, not wrapping, inside fixed boxes; side names fit their labels |
| T2 | Min rows (2) | The layout centres vertically; no big empty panel |
| T3 | Max rows (5) | Fits above the bottom safe area; spacing stays even |
| T4 | Narration order | Left lights up before right in every row; never both at once |
| T5 | Neutrality | With default colours, neither side looks stronger (same weight, tint and size) |
| T6 | Custom colours | A light custom colour (e.g. yellow) keeps text readable; theme tokens follow theme changes |
| T7 | Dark theme | Tints, outlines and rings are still visible; no glow bleeding |
| T8 | Static layout | Nothing moves after it has landed (dividers, cards, columns) |
| T9 | Missing optional field | Flip Cards with no "How" still has a complete back face ("Instead of …") |
| T10 | Numbers in points | Indian grouping and units render; the same unit on both sides |
| T11 | Alignment | Content lines up with the heading (x 96 → 1824) |
| T12 | Explain layer | Focus / note / arrow can target any single point |
| T13 | Health tone | No bounce, no clash, no celebratory effects |
| T14 | End state | The final frame shows the whole comparison at full strength (a clean thumbnail) |

---

## 9. Decision guide for the LLM (narration → visual)

1. **What is the comparison's role?** (Section 1.) This picks the variant family.
2. **What shape is the content?** (Section 2.) Pairs, numbers, unequal lists, more than 2 options or an axis. This confirms or switches the variant.
3. **Does one side carry meaning** (old / new, wrong / right, myth / fact)? If so, use Flip Cards or Before → After with mild meaning colours. If not, use neutral colours.
4. **Which domain?** (Section 3.) This sets units, wording and tone (health = calm).
5. **Is it the hook?** If so, use Number Duel: two values ≤ 8 characters, landing left then right on the stressed words.
6. **Write the points** using the rules in section 6: parallel, ≤ 26 characters, same units.
7. **Does the narration conclude with a pick?** If so, add the Verdict end-beat after the resolve. Never earlier.
8. **What comes next?** Pick the exit: fade, collapse to a label, or match cut.
