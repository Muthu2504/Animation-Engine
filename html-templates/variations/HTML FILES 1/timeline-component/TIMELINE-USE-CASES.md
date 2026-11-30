# Timeline: use cases (for explainer videos narrated by an LLM)

This is the brief that comes before any build. It covers:

- what a timeline does in a video, seen from the viewer's side
- which shape of time fits which variant
- how the same component serves every domain
- how a timeline is narrated, and how it opens and closes on screen
- the test cases every variant must pass

Nothing new has been built from this yet. Current variants: **Ribbon**, **Camera Track** and **Filmstrip Focus** (up to 8 events). Section 8 lists the **missing variants**. The most important one is **Then → Now**: two dates and one big change, used as the hook.

---

## 0. How the viewer actually experiences a timeline (the UX ground rules)

The viewer is **listening first and watching second**. They can't pause, scroll back or read at their own speed. Everything below follows from that.

| What the viewer does | What it means for the design |
|----------------------|------------------------------|
| Hears a date ("In 2019…") and looks for it | The **date is the anchor**. It must appear on the exact word, larger than any other text in the event, and at a place their eye can predict. |
| Reads time **left → right** (or top → bottom) | Past is always on the left (or at the top) and the future is on the right (or the bottom). This never flips, not even for the "Last → first" order. In that case the reveal order changes, but positions stay the same. |
| Can follow **one moving thing** at a time | Only one event is "speaking" at a time. A single marker (the playhead, a dot or a camera move) shows where we are. Everything else waits or steps back. |
| Remembers **3–5 moments**, not 12 | Use 3–6 events by default. 7–8 is the hard limit; split anything longer into eras (section 8, Eras) or two scenes. |
| Judges **distance as time** | If the line spacing is even, the viewer reads equal gaps as equal time. When the real gaps differ (2019, 2020, 2026), either space them by real time or show a visible gap mark ("⋯ 4 years"). Never let even spacing lie. |
| Needs to know **"where are we now?"** | For anything that reaches the present or the future, show a **Today** marker. Past events are solid; future events are outlined or dashed. |
| Gets the **whole story** at the end | The last 1.5–3 s shows every event at once: the journey in one glance. That frame is also the thumbnail. |
| Gets lost if the screen and voice disagree | A visual event lands on the narrator's date word, never before it (it would spoil the line) and never more than ~0.3 s after it (it would feel late). This is Mayer's temporal-contiguity principle. |
| Is overloaded by text that repeats the voice | On screen: date + a short title (≤ 28 characters). The detail sentence is optional and short; the narration carries the rest. |

**Timeline vs process steps:** a timeline is anchored to **real time** (dates, years, ages, hours, durations). If the content is only an order with no time ("first, then, finally"), use Process Steps, not a timeline.

---

## 1. What a timeline does in a narration (its role)

The LLM first decides the **job** of the timeline in the script, then picks the variant.

| # | Role | What the viewer should feel | Example narration | Best variant |
|---|------|-----------------------------|-------------------|--------------|
| T-R1 | **Hook: the big change over time** | "Wow, that changed fast." | "In 2015 this cost ₹4 lakh. Today it's ₹40,000." | Then → Now* |
| T-R2 | **Origin / journey story** | Connection; a sense of growth | "Two founders in 2019. Ten thousand teams by 2022." | Ribbon, Filmstrip Focus |
| T-R3 | **History explained in order** | "Now I get how we got here." | "The GST story: proposed 2006, passed 2016, launched 2017." | Ribbon, Camera Track |
| T-R4 | **Milestones toward a goal** | Progress, momentum | "Q1 we built it, Q2 we tested, Q3 we shipped." | Ribbon, Roadmap* |
| T-R5 | **Plan / roadmap (future)** | Clarity about what's coming | "Foundation in March, slab by June, handover in December." | Roadmap* |
| T-R6 | **Phases / eras with lengths** | "This part takes the longest." | "Pregnancy: first trimester, second, third." | Eras* |
| T-R7 | **Deadline / countdown** | Urgency, without panic | "ITR due 31 July. After that, a late fee." | Countdown* |
| T-R8 | **Cycle that repeats** | "Ah, it comes back round." | "The menstrual cycle", "the monthly billing cycle", "crop seasons" | Cycle* |
| T-R9 | **A day / a schedule** | "That's my day." | "Dose at 8 am, 2 pm and 8 pm." | Day Clock* |
| T-R10 | **Two things over the same period** | Cause and effect, or contrast | "Rates went up in 2022, home sales fell in 2023." | Parallel Tracks* |
| T-R11 | **Deep time / huge range** | Scale and wonder | "Earth 4.5 billion years; humans the last 300,000." | Zoom Timeline* |
| T-R12 | **Recap at the end of a video** | "I remember all of it." | "So: start in your 20s, review at 40, retire at 60." | Ribbon (all together), Camera Track pull-back |

\* = missing variant, see section 8.

Rules:
- **One role per scene.** A journey (T-R2) and a roadmap (T-R5) can live on one line, but the Today marker must separate them.
- **No "winner" event.** Every event gets the same weight. Only the event currently being spoken is highlighted. A final **Key moment** end-beat may mark one event, but only after the narration names it.

---

## 2. Shape of the time → variant

| Time shape | Example | Fits | Doesn't fit |
|------------|---------|------|-------------|
| 3–8 dated points, past only | Company history | Ribbon, Camera Track, Filmstrip Focus | Cycle |
| Points with pictures that carry the story | Renovation, product versions, a person's life | Filmstrip Focus, Ribbon (picture media) | Day Clock |
| Points with one number each | Users 1k → 10k → 1 L | Ribbon (stat media) | Filmstrip Focus (no stat slot) |
| Past + future, with "today" | Project halfway done | Roadmap* | Filmstrip Focus |
| Periods with lengths (start–end) | Trimesters, school years, loan tenure | Eras* | Ribbon (points only) |
| A single deadline | Tax filing date | Countdown* | Ribbon |
| Repeats every day / month / year | Cycle, billing, seasons | Cycle*, Day Clock* | Ribbon (implies a start and end) |
| Two lanes in the same years | Price vs salary, policy vs result | Parallel Tracks* | Camera Track |
| Uneven gaps of 1 vs 100s of years | Evolution, history of money | Zoom Timeline* | Ribbon with even spacing |
| Just two moments | 2015 vs today | Then → Now* | Ribbon (too empty) |

**Current limits:** 1–8 events · date ≤ 12 characters ("Q3 2024", "Mar 2025", "Week 12", "Age 35") · title ≤ 28 characters · detail ≤ 90 characters · stat value ≤ 7 digits with prefix/suffix.

**Spacing rule (scale):**
- **Even spacing** is allowed only when the gaps are roughly equal, or when the event order matters and the time gaps don't (state it with "sequence" scale).
- If one gap is ≥ 2× another, use **real spacing** or show a **gap mark** ("⋯ 4 years ⋯") on the line.
- Never mix units on one line (months and years) without a gap mark.

---

## 3. Domains: the same component, every use case

The component stays the same. Only the **date unit, labels, media, tense (past / future) and motion tone** change.

### 3.1 Money: finance, expenses, spending, investing
| Use case | Example events | Role | Variant | Tone |
|----------|----------------|------|---------|------|
| Power of starting early | Age 25 start SIP → 35 ₹12 L → 45 ₹48 L → 60 ₹2.6 Cr | Milestones | Ribbon (stat media) | Confident |
| Home loan life | Year 0 loan ₹50 L → Y5 → Y10 half interest paid → Y20 closed | Eras / milestones | Eras*, Ribbon | Calm |
| Tax year calendar | 1 Apr FY starts → 15 Jun advance tax → 31 Jul ITR → 31 Mar FY ends | Schedule / deadline | Roadmap*, Countdown* | Technical |
| Price of an item over years | Petrol ₹48 (2010) → ₹72 (2015) → ₹105 (2024) | Hook / change | Then → Now*, Ribbon (stat) | Calm |
| History of a crash or rally | 2008 crash → 2009 low → 2014 rally → 2020 dip | History | Camera Track | Calm |
| Monthly spending cycle | Salary on the 1st → bills → mid-month → broke on the 25th | Cycle | Cycle* | Energetic |
| Emergency fund build | Month 1 ₹10k → M6 ₹60k → M12 3 months' cover | Milestones | Ribbon | Confident |

### 3.2 Time units: years, quarters, months, weeks, hours
| Use case | Example | Role | Variant | Tone |
|----------|---------|------|---------|------|
| Quarterly results | Q1 ₹2 Cr → Q2 ₹2.6 Cr → Q3 ₹3.1 Cr → Q4 ₹4 Cr | Milestones | Ribbon (stat) | Confident |
| Year in review | Jan launch → Apr funding → Aug 100k users → Dec team 50 | Recap | Ribbon, Filmstrip Focus | Energetic |
| 90-day plan | Week 1–4 learn → 5–8 build → 9–12 ship | Eras | Eras* | Confident |
| A day in the life | 6 am → 9 am → 1 pm → 7 pm | Schedule | Day Clock*, Camera Track | Calm |
| Decade comparison | 2000s → 2010s → 2020s | History | Ribbon, Filmstrip Focus | Calm |

### 3.3 Area, land, square footage, city growth
| Use case | Example | Role | Variant | Tone |
|----------|---------|------|---------|------|
| City expansion | 1990 core 200 km² → 2010 600 km² → 2025 1,200 km² | Change | Filmstrip Focus (maps), Ribbon (stat) | Calm |
| Price per sq ft over time | ₹3,200 (2012) → ₹5,400 (2018) → ₹9,100 (2025) | Change / hook | Then → Now*, Ribbon (stat) | Technical |
| Home size trend | Avg flat 1,200 → 1,050 → 900 sq ft | Insight | Ribbon (stat) | Calm |
| Plot to house | Buy plot → approval → build → move in | Roadmap | Roadmap* | Confident |

### 3.4 Construction and real estate
| Use case | Example | Role | Variant | Tone |
|----------|---------|------|---------|------|
| Build stages of a house | Excavation → foundation → plinth → slab → finishing → handover | Roadmap / phases | Eras* (durations), Camera Track | Technical |
| Project status update | Done: foundation, slab · Today · Next: plaster, paint | Roadmap | Roadmap* | Technical |
| Concrete curing timeline | Day 0 pour → Day 7 ~65% strength → Day 28 full strength | Milestones | Ribbon (stat) | Technical |
| Approval process | Apply → site inspection → plan sanction → occupancy cert | History / plan | Camera Track | Calm |
| Before / during / after | Old site → work in progress → finished | Story | Filmstrip Focus (pictures) | Confident |
| Possession delay | Promised Dec 2023 → actual Jun 2025 | Hook / gap | Then → Now* | Calm, factual |

### 3.5 Medicine and health (by category)
| Use case | Example | Role | Variant | Tone |
|----------|---------|------|---------|------|
| Pregnancy | Trimester 1 → 2 → 3, with key weeks | Eras | Eras* | Calm, warm |
| Child vaccination schedule | Birth → 6 wks → 10 wks → 14 wks → 9 months | Roadmap | Roadmap*, Ribbon | Calm |
| Medicine dose schedule | 8 am → 2 pm → 8 pm, with food | Schedule | Day Clock* | Calm |
| Recovery after surgery | Day 1 rest → Week 2 walk → Week 6 normal → Month 3 sport | Milestones | Ribbon, Camera Track | Calm, hopeful |
| Antibiotic course | Day 1 → Day 3 you feel better → Day 5–7 finish the course | Milestones + key moment | Ribbon + Key moment end-beat | Calm |
| What happens when you quit smoking | 20 min → 12 hrs → 2 weeks → 1 year → 10 years | Milestones (uneven gaps) | Zoom Timeline*, Ribbon with gap marks | Calm, hopeful |
| Disease progression | Stage 1 → 2 → 3 | Eras | Eras* | Calm, no drama |
| History of a medicine | 1928 penicillin found → 1942 first patient → 1945 mass use | History | Camera Track | Calm |
| Menstrual cycle | Day 1–5 → 6–13 → 14 → 15–28 | Cycle | Cycle* | Calm |

**Tone rule for health:** no bounce, no slam, no celebration bursts. Stages of an illness never use alarming red; use the neutral line colour. Hopeful milestones may use the positive colour softly.

### 3.6 Other domains the LLM will meet
| Domain | Typical timeline | Variant |
|--------|------------------|---------|
| Tech / SaaS | Product versions, release roadmap, outage timeline (minute by minute) | Ribbon, Roadmap*, Camera Track |
| Education / careers | Class 10 → 12 → degree → first job; exam calendar | Roadmap*, Countdown* |
| History / civics | Freedom struggle, how a law was passed, elections | Camera Track, Ribbon |
| Science / nature | Evolution, the life of a star, seasons | Zoom Timeline*, Cycle* |
| Legal / admin | Passport process, court case stages, company registration | Roadmap*, Eras* |
| Agriculture | Sowing → growth → harvest, the kharif/rabi seasons | Cycle*, Eras* |
| Personal growth / habits | 30-day habit: Day 1 → 7 → 21 → 30 | Ribbon, Countdown* |
| Brand / company story | Founding → first customer → funding → today | Filmstrip Focus, Ribbon |
| Sports | A player's career, tournament stages | Filmstrip Focus, Ribbon |
| Incident / crime / news recap | 9:02 alert → 9:10 response → 9:45 resolved | Camera Track (minute scale) |

---

## 4. Timeline as the hook (first 3–5 seconds)

A timeline hook is **never the full line**: it's too slow and too much to read. It is **two moments and the change between them**, or **one date that matters now**.

| Pattern | On screen | Narration |
|---------|-----------|-----------|
| Then → now, price | **2010 ₹48** ⟶ **2024 ₹105** | "Petrol has more than doubled in 14 years." |
| Then → now, speed | **1999** 3 days ⟶ **Today** 3 seconds | "Sending money used to take three days." |
| Promise vs reality | **Promised Dec 2023** ⟶ **Got Jun 2025** | "Your flat was due in 2023. It's still not here." |
| The surprising gap | **20 min** after your last cigarette… | "Twenty minutes after quitting, your body starts to heal." |
| The deadline | **31 July** · 12 days left | "You have twelve days to file, or pay a late fee." |
| Deep time | **4.5 billion years** → humans: the last 0.007% | "If Earth's history were one day, we arrived at 11:59:56 pm." |

Hook rules:
- **Readable in ≤ 2 s:** each date ≤ 10 characters, each value ≤ 8 characters, the line ≤ 60 characters.
- **Then lands first, then the line draws to Now** on the stressed word. The draw itself *is* the passing of time; the viewer feels the gap in its length.
- **The change is the hero,** not the dates: an optional change chip ("+119%", "2.2× slower", "18 months late") grows at the end of the draw.
- **Hold ≥ 1.5 s** after the second moment lands, then either expand into the full timeline (the two moments become the first and last events: a match cut) or hand over to the next scene.
- **Source line** (optional) for facts, ≤ 40 characters.

---

## 5. Narration sync and the whole life on screen

### 5.1 The narration contract (every variant)
- **Say the frame first:** "Here's how it happened, from 2019 to today." The line (or spine or scrubber) draws during this sentence, with **both end dates visible**, so the viewer knows the span before any detail.
- **Per event, in this order:** the **date** lands on the date word → the **title** follows on the next phrase → the **detail or media** appears last, only if the narration talks about it.
- **One event speaks at a time.** It gets the focus (full colour, the dot fills, the camera centres or the card lifts). Past events step back to ~45% but stay readable; future events are only a faint tick on the line.
- **The progress marker moves with the voice.** The line fills up to the current event; it never runs ahead of the narration.
- **Pauses are allowed.** If the narration lingers on one event (up to ~8 s), the scene holds still. No looping motion, no drifting.
- **Event beat:** ≈ 1 sentence per event (2–4 s). Long gaps in time get a slightly longer line draw (≤ 0.8 s) so the viewer *feels* the distance.
- **At the end everything comes back** at full strength for the recap.

### 5.2 The four phases (each variant must define all four)
| Phase | Purpose | Length | Motion options |
|-------|---------|--------|----------------|
| **1. Enter** | Set the span: heading + the line with start/end dates | 0.8–1.6 s | Calm: the line draws left → right and the end ticks fade in · Confident: the line draws fast, end dates pop · Technical: ticks and scale labels draw in rhythm · Cinematic: the camera arrives on the first event (Camera Track) |
| **2. Build** | Events arrive in narration order | 1 event per narration beat | Dot fills and the card rises from the dot (Ribbon) · camera glides to the next event (Camera Track) · chapter opens from its tick on the scrubber (Filmstrip Focus) · bar grows for its duration (Eras*) |
| **3. Resolve + hold** | The whole journey at once | 1.5–4 s (up to 15 s when explained) | All events return to full · camera pulls back (Camera Track) · optional explain-layer focus on one event · optional **Key moment** end-beat |
| **4. Exit** | Hand over cleanly | 0.3–0.5 s | Fade + drift · the line keeps drawing off-screen into the next scene ("and the story continues") · zoom into the last event as the next scene's background |

**Key moment end-beat (optional):** after the narration says "and *this* is the turning point", one event gets a soft ring and a small label ("Turning point", "Deadline", "You are here"). Nothing else dims to grey.

### 5.3 Motion tone presets (pick one per video)
| Tone | Used for | Variants that suit | Overshoot |
|------|----------|--------------------|-----------|
| Calm | Health, history, finance advice | Ribbon, Camera Track, Eras* | None |
| Confident | Company story, roadmaps, progress | Ribbon, Roadmap*, Then → Now* | ≤ 3% |
| Technical | Construction, specs, process calendars | Ribbon (sequence ticks), Eras*, Roadmap* | None |
| Cinematic | Brand stories, biographies, pictures | Filmstrip Focus, Camera Track | None; weight from slow camera |
| Energetic | Year in review, youth topics, sports | Ribbon (pop/slam), Filmstrip Focus | ≤ 6% |

The ribbon's existing "Comes in" options map to these: **fade / from-left** = Calm, **pop** = Confident/Energetic, **slam** = Energetic only (never health).

### 5.4 Colour and look rules
- **One line colour** (the theme primary or a neutral line). Events don't each get a random colour; per-event accent colours (the daylight/aurora looks) are allowed only when they are evenly balanced.
- **State colours:** past = solid, current = full colour + ring, future = outline/dashed, Today marker = a thin vertical line with a label.
- **Meaning colours** (soft): positive for hopeful milestones, a warning colour only for real deadlines. Never red for illness stages.
- **Editable:** line colour and accent from theme tokens or a custom hex; text on fills flips dark or light automatically.

---

## 6. Wording rules for events (the LLM writes these)
- **Date format is one style per timeline:** all years ("2019"), all month-year ("Mar 2025"), all quarters ("Q3 2024") or all relative ("Day 7", "Week 12", "Age 35"). Never mix "2019" and "March" on one line.
- **Indian conventions:** FY written "FY 2025–26"; quarters follow the Indian FY (Q1 = Apr–Jun) when the topic is finance or tax, and this is stated once.
- **Title ≤ 28 characters,** a noun phrase or short verb phrase: "First prototype", "Slab cast", "Finish the course". No full sentences.
- **Detail ≤ 90 characters,** optional. It adds a fact; it never repeats the title.
- **Numbers** follow the stats rules: Indian grouping, `k / L / Cr`, the same unit on every event of a stat timeline.
- **Tense matches the Today marker:** past events in past form ("Launched"), future ones as plans ("Launch").
- **Approximate dates** are marked ("c. 1500", "~2030"), never presented as exact.
- **Uneven gaps** are named in the narration or with a gap mark ("⋯ 4 years later").

---

## 7. What each current variant is for

| Variant | Best for | Avoid when | Narration feel |
|---------|----------|------------|----------------|
| **Ribbon** | 3–8 dated events with a picture, sentence or stat; the default history/milestone line | Events need long text; more than 8 events; pure cycles | "Then… then… then…", steady and clear |
| **Camera Track** | Stories where each event deserves its own moment, then the big picture at the end (pull-back) | A fast recap; numbers that need comparing side by side | Documentary: slow, one event fills the attention |
| **Filmstrip Focus** | Visual stories (pictures carry the meaning): renovation, product versions, a person's life | No pictures; stats; health stages (too cinematic) | Chapter by chapter, with an end card |

Known gaps in the current set (from the code notes): the ribbon always runs the automatic focus pass. **Narration-driven highlight** (`activeAt` per event) is not ported yet; that is the first thing the narration contract (5.1) needs. Camera and Filmstrip show only pictures (no stat or text media).

---

## 8. Missing variants (to build next, one motion personality each)

| # | Variant | What it shows | Slots | Motion idea |
|---|---------|---------------|-------|-------------|
| 1 | **Then → Now** | The hook: two moments and the change | `thenDate`, `thenValue`, `nowDate`, `nowValue`, `line` (≤ 60), optional `change` chip, `source` | "Then" lands; a single line draws across the screen (its length is the time gap); "Now" lands; the change chip grows on the stressed word |
| 2 | **Roadmap** | Past + Today + future | `items[]` with `status` (done / now / next), `today` label | The line fills solid up to Today, the Today marker drops in, and the future part draws dashed while the narration says "next" |
| 3 | **Eras** | Periods with real lengths (start–end) | `eras[{label, start, end, note}]` ≤ 6, `unit` | Bars grow left to right for their real duration on one axis; the speaking era lifts its label; the overlap between eras stays visible |
| 4 | **Countdown** | One deadline and the time left | `date`, `label`, `remaining` (e.g. "12 days"), optional milestones before it | A short line runs from Today to the deadline; the remaining count ticks down once to its value and stops (no endless ticking) |
| 5 | **Cycle** | Something that repeats | `phases[{label, share}]` ≤ 6, `period` ("28 days", "1 year") | A ring draws its segments in order; a marker travels round the ring with the narration; at the end it arrives back at the start to close the loop |
| 6 | **Day Clock** | A schedule inside one day | `slots[{time, label}]` ≤ 6 | A 24-hour arc or a horizontal day bar (6 am → 11 pm); a sun/time marker moves to each slot as it is spoken |
| 7 | **Parallel Tracks** | Two lanes over the same years | `trackA`, `trackB` (names), `events[{date, lane, title}]` | One shared date axis in the middle; lanes above and below; events land on their own lane, and a thin connector shows "same year" links |
| 8 | **Zoom Timeline** | Huge ranges with uneven gaps | `items[]` + a zoom range | The full range draws; the camera zooms into the tiny last part, which expands to show its events. The scale break is visible, never hidden |
| 9 | **Key moment** *(end-beat add-on)* | Mark one event after the narration names it | `pick` (index), `label` (≤ 18) | A soft ring settles on the event, the label chip appears, and nothing else dims |

---

## 9. Test cases every timeline variant must pass

| # | Case | Expectation |
|---|------|-------------|
| T1 | **Max text:** 12-char dates, 28-char titles, 90-char details | No overlap; titles never wrap past 2 lines; details clip with "…" inside their box; neighbour cards don't collide |
| T2 | **Min events (1–2)** | Still looks complete: centred, the line has both ends, no big empty half. 2 events should suggest Then → Now |
| T3 | **Max events (8)** | Everything fits inside the safe area; dates stay ≥ 28 px; alternating above/below on Ribbon keeps cards apart |
| T4 | **Narration order** | Date → title → detail for each event, one event at a time; the progress line never runs ahead of the speaking event |
| T5 | **Reverse / centre order** | The reveal order changes but positions don't: the earliest date stays on the left (or top) |
| T6 | **Uneven gaps** (2019, 2020, 2026) | Either real spacing or a visible gap mark; even spacing alone fails |
| T7 | **Mixed date styles** in data | Flagged in the editor or normalised; one style shown on screen |
| T8 | **Past + future** | A Today marker appears; past events are solid and future ones outline/dashed; the tense matches |
| T9 | **Media types** | Picture, text and stat each render; a missing picture uses the generated placeholder, never a broken image |
| T10 | **Numbers** | Stat media uses Indian grouping and `k / L / Cr`; counting stops exactly on the value; the same unit on every event |
| T11 | **Dark theme** | Line, dots, dashed futures and rings stay visible; no glow bleeding onto text |
| T12 | **Custom colour** | A light custom line colour (e.g. yellow) keeps dates and titles readable; theme tokens follow theme changes |
| T13 | **Static after landing** | Once an event has landed, nothing in it drifts, bobs or loops; only the speaking event and the camera move |
| T14 | **Long hold** | If the narration holds one event for 8 s, the scene stays still and calm (no restart, no loop) |
| T15 | **Health tone** | No bounce, slam or bursts; no red on illness stages |
| T16 | **Alignment** | The line and cards line up with the heading's left and right edges (x 96 → 1824) |
| T17 | **Explain layer** | A focus, note or arrow can target any single event (date, title or media) |
| T18 | **Pace** | Relaxed / Normal / Snappy only change gaps and holds; entrances keep their length; the total length matches the narration |
| T19 | **Scrub / render** | Any frame renders the same whether reached by playing or by jumping (a pure function of time) |
| T20 | **End state** | The final frame shows every event at full strength, with readable dates: a clean thumbnail and recap |

Suggested test links (to add, like the comparison set): `?test=max` (T1/T3), `?test=min` (T2), `?test=gaps` (T6), `?test=future` (T8), `?test=colors` (T12), plus `&theme=aurora-night` for T11.

---

## 10. Decision guide for the LLM (narration → visual)

1. **Is it really time?** If there are no dates, durations or ages, use Process Steps instead.
2. **What is the role?** (Section 1.) This picks the variant family.
3. **What shape is the time?** (Section 2.) Points, periods, past + future, a cycle, one day, two lanes or a huge range. This confirms or switches the variant.
4. **How many events?** Use 3–6. If there are more than 8, group them into eras or split into two scenes.
5. **Are the gaps even?** If not, use real spacing or gap marks.
6. **Does it reach today or the future?** If so, add the Today marker and use Roadmap rules.
7. **Is it the hook?** If so, use Then → Now: two moments, the line draw is the gap, and the change chip lands on the stressed word.
8. **Which domain?** (Section 3.) This sets the date format, units, media and tone (health = calm).
9. **Write the events** using section 6: one date style, titles ≤ 28 characters, details optional.
10. **Does the narration name a turning point?** If so, add the Key moment end-beat after the resolve. Never earlier.
11. **What comes next?** Pick the exit: fade, the line continuing into the next scene, or a zoom into the last event.
