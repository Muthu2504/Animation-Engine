# Tape Measure: use cases across explainer videos

There is one variant, the Tape Measure (`../v1-tape-measure.html`), and 14 ways to use it. This brief explains:

- **why** the Tape Measure works on viewers: the psychology
- **what** viewers expect it to do in each kind of explainer
- **how** to set it up for each category

Every use case is a ready page: `tm-01 … tm-14`. The gallery is `tape-uses.html`.

---

## 1. What the Tape Measure is (the motion never changes)

- **The ruler:** a long tape slides under a fixed needle and slows down to lock on each value. Blur follows its speed.
- **Distance = change:** a tinted band spans from the previous flag to the needle. A chip under it says only the change and where it is measured from (`▶ +21 m since Floor 7 slab`).
- **Pulled out vs wound back (the mental model):** a real tape measure is pulled out of its case for a bigger reading and winds back in for a smaller one.
  - **The pulled-out tape:** when 0 is near the data, a blue line runs from the 0 hook to the needle. It grows as the tape is pulled out and shrinks as it winds back. The first move pulls the tape out from 0, so the first value is highlighted too (`0 m → Foundation done ▶ +4 m`).
  - **Forward (more):** an orange band over the length just added; the chip shows `▶ +13`.
  - **Backward (less):** a striped purple band over the length just wound back in. The needle turns purple and the chip shows `◀ −1.3 s`. A drop never looks like a gain.
  - **Direction vs meaning:** direction (orange ▶ / purple ◀) is separate from meaning (the green or red change chip). Weight going down is ◀ purple *and* a green chip.
- **Units:** every number shows its unit. A value with no unit of its own (marks, years) gets the unit line from the axis title above it ("MARKS OUT OF 100", "YEAR").
- **Flags:** every finished value leaves a small flag hanging *below* the tape with its value only ("24 m"), so the path stays visible. Older flags fade back, so the current move stands out.
- **One place for each piece of information:**
  - the **big title** says the current value and what it is ("45 m · Floor 14 slab")
  - the **flags** mark where each value sits on the tape
  - the **chip** says only what changed ("▶ +21 m since Floor 7 slab")

  Nothing is repeated.
- **Around the number:**
  - the big number above the ruler
  - the label, which wipes in
  - an optional change chip
  - the axis title under the ruler ("Height above ground, metres · one flag per stage")
- **Scale:** the ruler zooms to the biggest step between two values, so every move fits on screen.
  - For positive data near 0, the tape starts at its 0 hook. For data far from 0 (years), the tape shows just the window around the values and the first move is highlighted from where the tape started.
  - Whole numbers (years, marks) tick at round steps.

## 2. The psychology: why viewers believe a ruler

| Effect | What happens in the viewer's head | What it means for the edit |
|--------|-----------------------------------|----------------------------|
| **Measured, not claimed** | A ruler is a tool of proof. The value feels read off, not typed. | Use it where trust in the measurement matters: height, price, time, a test reading. |
| **Change you can see as distance** | The band between flags turns "+21 m" or "−26 min" into length, and length is judged instantly. | The point of the scene must be *how far it moved*, not the value alone. |
| **Pulled out vs wound back** | More tape out reads as more; tape winding back reads as less. Viewers feel the direction before reading the number. | Forward is orange ▶ and backward is purple striped ◀, so the two never look alike. Set good = Up or Down for the change chip's colour. |
| **Magnification** | The ruler zooms in, so tenths of a degree or hundredths of a second become long slides. | Small decimals that matter (climate, records, rates) gain the most. |
| **A path, not a point** | Flags left behind show the whole journey, so each step is credited. | Use 3–4 checkpoints of the *same* reading over time or stages. |
| **The needle as "now"** | The fixed needle is the present moment; the tape is time moving under it. | Name each checkpoint (stage, year, test, fix) in the label. |

**What it isn't for:**

- counts that piled up (the Odometer fits those better)
- different things compared side by side
- shares of a whole
- values thousands of times apart

## 3. Settings that change per use case

| Setting | Options | Rule |
|---------|---------|------|
| Number of flags | 2–4 checkpoints (up to 6) | One reading, one unit. Keep steps of similar size, because very small steps next to big ones crowd their flags. |
| Direction | Up, down, or both | Set good = Up or Down on the change chip to match the meaning. |
| Pace | Relaxed / Normal / Snappy | Relaxed for climate, history and medicine. Snappy for sport. |
| Grouping | `1,00,000` / `100,000` / plain | Plain for years (`1947`, not `1,947`). |
| Prefix / suffix | ₹, m, kg, s, min, %, °C, mg/dL, t | The ruler marks reuse the first item's unit. |
| Label | ≤ 20 characters | The checkpoint: "Floor 7 slab", "2022", "Caching on". |
| Axis title | Y-axis field | The unit and what it measures, plus any normal or limit ("normal below 100"). |
| Highlight | The last or key flag | Leave it off for medical readings. |

## 4. The 14 use cases

| # | Category | Use case | The viewer feels | The viewer expects | Setup |
|---|----------|----------|------------------|--------------------|-------|
| 01 | Construction | **How tall it has grown** | Physical certainty: it was measured | Metres on the ruler, a flag at each stage | 3 stages, m, normal pace |
| 02 | Finance · household | **How far a price moved** | Felt loss: the price slid away | The same item over the years in exact ₹ | 3 years, rise shown as bad |
| 03 | Careers | **Climbing the salary scale** | Ambition: rungs of a ladder | Salary bands per role, each jump as distance | 4 roles, ₹ L, "step up" chips |
| 04 | Health · fitness | **A journey back down** | Visible progress; backwards is the win | kg dropping month by month, green chips | 4 months, good = Down |
| 05 | Education | **Marks, test by test** | Self-improvement | Marks out of 100, the gain as distance | 4 tests, final highlighted |
| 06 | Tech performance | **Shaving seconds off** | Engineering precision | Seconds with decimals, one flag per fix | 4 fixes, good = Down |
| 07 | Climate | **Small numbers, big meaning** | Magnified concern | Tenths of a degree on a fine scale | 4 periods, relaxed, warning chip |
| 08 | Economy · banking | **A rate that moves both ways** | Following the news | The tape going right, then left; exact rates | 3 decisions, pp chips |
| 09 | History · civics | **Distance in time** | Perspective: gaps become long | Plain years, events as flags, the gap in years | 3 events, no grouping, relaxed |
| 10 | Real estate | **Price per sq ft over the years** | Investment instinct | ₹ per sq ft climbing, gain since the first year | 4 years, ₹ with Indian grouping |
| 11 | Sport | **Hundredths of a second** | Elite precision | Two-decimal times falling to the record | 4 seasons, snappy |
| 12 | Cities · transport | **Time given back** | Relief: minutes saved | Minutes dropping after each change | 3 changes, good = Down |
| 13 | Medicine | **Back toward normal** | Reassurance, calm | mg/dL coming down, normal named in the axis | 3 check-ups, relaxed, no highlight colour |
| 14 | Agriculture | **More from the same land** | Practical proof | t per hectare, a flag per practice change | 3 practices, gain chip |

## 5. Narration patterns (how the voice meets the tape)

| Use case | Pattern |
|----------|---------|
| Height, yield, marks | Name the checkpoint, then the value as the tape locks. The span chip carries the gain. |
| Price rise, salary | Old value first, then "by 2025…" while the tape slides. Say the difference last. |
| Weight, load time, commute | Name what changed (month, fix, new metro), then the new reading. End on the total saved. |
| Climate, rates | Point out how small the number sounds, then let the slide show how far it moved. |
| History | Name the event, then "… years later" as the band stretches. |
| Medicine | Calm and factual. Mention what normal is at the end. |

## 6. Timing (30 fps; per flag = gap + hold, set by Pace)

| Pace | Per flag | 3-flag scene | 4-flag scene |
|------|----------|--------------|--------------|
| Relaxed | ≈ 4.2 s | ≈ 15.5 s | ≈ 19.6 s |
| Normal | ≈ 2.7 s | ≈ 11 s | ≈ 13.8 s |
| Snappy | ≈ 1.8 s | ≈ 8.4 s | ≈ 10.2 s |

**First value (the pull from 0):** it gets 1 s more than the others. The ruler scale keeps the pull from 0 within about 1,400 px and limits it to about 650 px/s, so even a far first value (₹42, 58 marks, 210 mg/dL) slides in smoothly instead of racing. The tape starts from 0 only when the first value is within 5 of the biggest steps; further away (years, 92 kg), the tape opens near the first value. The tape rests on the `0 start` tag for about 0.35 s, then eases out to the first value over about 2.2 s, with no overshoot. It holds for about 1 s before the next move. The chip says the change from the start ("▶ +58 from 0"). If the first value sits right next to 0, the start tag steps aside when the first flag drops.

**Within each later flag:**

- The tape travels for about 1.5 s with a slight settle.
- The label wipes in at 0.3 s.
- The change chip arrives at about 1.3 s.
- The flag drops at about 1.35 s.

The band and span chip fade as the next move starts.

## 7. Don'ts

- Don't mix units or readings on one tape. The ruler marks use the first item's unit.
- Don't place steps of very different sizes next to each other (6.5% → 6.25% beside 4% → 6.5%). The small step's flags overlap.
- Don't put values thousands of times apart on one tape. The ruler zooms to the biggest step.
- Don't use comma grouping for years. Set grouping to plain.
- Don't use a highlight colour or celebration on medical readings.

## 8. Files

- `tape-uses.cjs`: the 14 use cases (data, pace, grouping, guide text, feel / expect).
- `make-tape-pages.cjs`: run `node make-tape-pages.cjs` to rebuild `tm-01 … tm-14` and `tape-uses.html`.
- **Saved data:** every page saves its own edits (key `stats-preset-tape-<id>-v1`), separately from the main variant pages.
