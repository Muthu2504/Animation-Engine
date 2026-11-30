# Odometer: use cases across explainer videos

There is one variant, the Odometer (`../v1-odometer.html`), and 14 ways to use it. This brief explains:

- **why** the Odometer works on viewers: the psychology
- **what** viewers expect it to do in each kind of explainer
- **how** to set it up for each category

Every use case is a ready page: `od-01 … od-14`. The gallery is `odometer-uses.html`.

---

## 1. What the Odometer is (the motion never changes)

- **Reels:** every digit is a mechanical reel. The ones digit spins the most, as on a real counter, and blur follows each reel's speed.
- **Order:** items play one at a time. Each finished number drops into a **history rail** at the bottom, so earlier totals stay in view.
- **Around the number:**
  - a label that flips in
  - an optional **change chip**, coloured by meaning
  - an optional **highlight**, which puts the number in the accent colour
  - a soft halo and a slow push-in during the hold

## 2. The psychology: why viewers believe a reel

| Effect | What happens in the viewer's head | What it means for the edit |
|--------|-----------------------------------|----------------------------|
| **Accumulation** | A reel reads as "things being added", not a number being typed in. | Use it for totals that *built up*: users, money raised, km, homes, hours. |
| **Length before value** | The viewer sees *how many digits* before reading the value. The number of reels signals the scale. | Big numbers (lakhs, crores, millions) gain the most. Show every digit; don't shorten. |
| **Anticipation → payoff** | Watching the high digit about to tick over builds suspense, and the landing releases it. | Land milestones and round numbers on the last reel. Pause in the narration before the land. |
| **Mechanical honesty** | A counter feels measured, not estimated. Exact digits read as audited. | Use exact figures (₹12,48,350). Rounded numbers on reels feel fake. |
| **Familiar instrument** | Car odometers, step counters, scoreboards and petrol pumps are everyday counters. | When the topic *is* a counter (distance, steps, runs), no explanation is needed. |
| **Comparison by memory** | The rail keeps earlier totals, so the jump between them is felt, not calculated. | Show 2–4 checkpoints of the *same* metric over time. Don't mix metrics. |
| **Speed = mood** | Fast reels feel energetic (sport, sale day); slow reels feel heavy (loss, scale). | Pick the pace from the feeling, not the data. |

**What it isn't for:**

- comparing different things side by side
- shares and percentages of a whole
- decimals that need precision
- values with no build-up

## 3. Settings that change per use case

| Setting | Options | Rule |
|---------|---------|------|
| Number of items | 1 (a single hook) or 2–4 (checkpoints in time) | One metric. Each item is a later point of the same count. |
| Pace | Relaxed / Normal / Snappy | Relaxed for loss, compounding and reflection. Snappy for sport, trackers and sale day. |
| Grouping | `1,00,000` (Indian) / `100,000` (western) | Match the audience. Indian viewers read lakh and crore faster. |
| Highlight | On the last item | The payoff number takes the accent colour. Leave it off for bad-news hooks. |
| Change chip | +% with a label; good when Up or Down | Colour by meaning: a loss rising is red. |
| Prefix / suffix | ₹, km, kg, hrs, homes, steps, Cr | The unit is always visible. Use a suffix once the number would exceed 8 digits. |
| Label | ≤ 36 characters | Says what the number counts, plus the checkpoint ("by 2 pm", "after 10 years"). |

## 4. The 14 use cases

| # | Category | Use case | The viewer feels | The viewer expects | Setup |
|---|----------|----------|------------------|--------------------|-------|
| 01 | Startup · product | **Milestone crossed** | Anticipation, then payoff | The high digit to tick over onto the round number | 3 checkpoints, normal pace, last one highlighted |
| 02 | NGO · fundraising | **Every rupee counted** | Trust: exact means honest | Unrounded totals growing each year | Relaxed, ₹ with Indian grouping, exact digits |
| 03 | Personal finance | **Compounding savings** | Delayed gratification made visible | Small numbers early, a big jump later | The same habit at 5, 10 and 20 years; relaxed |
| 04 | News · social issue | **The shock total** | Dread as the reels keep spinning | One heavy number, no celebration | 1 item, relaxed, no highlight, rise shown as bad |
| 05 | Logistics · travel | **Distance on the clock** | Instant recognition: a real odometer | km rising month by month | The km suffix, busiest month highlighted |
| 06 | Health · fitness | **Daily tally to a goal** | A habit or streak, a small win | A quick, light count landing on the goal | Snappy, the last item is the goal |
| 07 | Sport | **Career total** | Scoreboard energy | Fast reels, the record season standing out | 4 seasons, snappy, the record highlighted |
| 08 | Self-help · behaviour | **Small habit, lifetime total** | Self-reflection: "that's my life" | Weekly, then yearly, then a lifetime total that stops them | Relaxed, hours, a factual label |
| 09 | Civic · population | **National scale** | Awe at the size | A long number in lakh/crore grouping | 2 years, all 8 digits shown |
| 10 | Education · edtech | **Learners reached** | Social proof, belonging | A climb from a small start to a big community | 3 checkpoints, the latest highlighted |
| 11 | Construction · real estate | **Built, phase by phase** | Proof of delivery, not promise | Concrete counts by phase | Homes / floors / bricks, normal pace |
| 12 | Environment | **Collective effort** | Hope, participation | A steady climb in kg or trees, plus a call to join | Relaxed, the last label invites |
| 13 | E-commerce · business | **Momentum through the day** | Momentum, a little fear of missing out | Same-day checkpoints, quick reels | 4 clock times, snappy, a record chip |
| 14 | Tech · engineering | **Throughput at scale** | Technical credibility | Exact 8-digit counters with western grouping | Quarters, normal pace, the gain as the chip |

## 5. Narration patterns (how the voice meets the reels)

| Use case | Pattern |
|----------|---------|
| Milestone | "After a year, ten thousand. A year later, fifty thousand. … And today, *one lakh*." Pause before the last reel. |
| Fundraising | Thank the donors as the total lands. The rail keeps earlier years for context. |
| Compounding | Repeat the same habit ("the same ₹10,000…"). Let the 20-year number land in silence. |
| Shock total | Start the sentence as the reels start, say the number only after it lands, then pause. |
| Distance / steps / runs | Name the checkpoint first ("by 2 pm…"), then the number on the landing. |
| Lifetime habit | Ask "how much is that?" just before the last reel. |
| Scale | Give a beat to see how long the number is before saying it. |
| Collective effort | Finish on the invitation as the last reel settles. |

## 6. Timing (30 fps; per item = gap + hold, set by Pace)

| Pace | Per item | 3-item scene |
|------|----------|--------------|
| Relaxed | ≈ 4.2 s | ≈ 14.5 s |
| Normal | ≈ 2.7 s | ≈ 10 s |
| Snappy | ≈ 1.8 s | ≈ 7.4 s |

**Within each item:**

- The reels spin for about 1.3–1.9 s; low digits run longest.
- The label flips in at 0.45 s.
- The chip pops at about 1.45 s.
- The halo glows as the number lands.

The item then drops into the rail as the next one starts.

## 7. Don'ts

- Don't mix metrics in one scene (users, then revenue). The rail would compare apples with oranges.
- Don't put more than 8 digits on reels. Switch to a `Cr` / `M` / `B` suffix.
- Don't use a celebratory highlight on loss, illness or risk numbers.
- Don't round when the point is trust (fundraising, audits). Don't fake precision when the point is an estimate.
- Don't use it for shares, percentages of a whole, or side-by-side comparison. Those belong to other variants.

## 8. Files

- `odometer-uses.cjs`: the 14 use cases (data, pace, grouping, guide text, feel / expect).
- `make-odometer-pages.cjs`: run `node make-odometer-pages.cjs` to rebuild `od-01 … od-14` and `odometer-uses.html`.
- **Saved data:** every page saves its own edits (key `stats-preset-odometer-<id>-v1`), separately from the main variant pages.
