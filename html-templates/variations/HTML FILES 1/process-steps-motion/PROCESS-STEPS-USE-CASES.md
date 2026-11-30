# Process Steps: use cases (for explainer videos narrated by an LLM)

This is the brief that comes before any build. It covers:

- what a process does in a video, seen from the viewer's side
- which shape of process fits which variant
- how the same component serves every domain
- how steps are narrated, and how they open and close on screen
- the test cases every variant must pass

Current variants (9, each 2–6 steps): **Morph Relay**, **Card Deck**, **Accordion Focus**, **Orbit** (3–6), **Block Stack**, **Domino Chain**, **Path Walker**, **Dolly Pan** and **Number Rail**. Every step already supports an explain layer: explanation text, a note with an arrow, a hold of 0–15 s, a cue time and an icon. Section 8 lists the **missing variants**. The most important one is **Branch**, for "if this, do that" decisions.

---

## 0. How the viewer actually experiences steps (the UX ground rules)

There are two kinds of viewer, and the scene must know which one it serves:

- **The doer** wants to *follow along* (apply for a loan, do CPR, set up an app). They need the number, the action and enough time to do it.
- **The learner** wants to *understand how something works* (how a vaccine protects you, how a UPI payment travels). They need the link between steps: why one leads to the next.

| What the viewer does | What it means for the design |
|----------------------|------------------------------|
| Wants to know **how long this will take** | Say and show the count first: "Five steps." A progress marker ("2 of 5", a rail or the tray) is always visible. |
| Can hold **one instruction** in mind at a time | Only one step speaks. Earlier steps step back (~45%) but stay readable, and later steps are hidden or very faint. Never reveal step 3 while step 2 is being explained. |
| Remembers **3–5 steps** | Use 3–5 by default. 6 is the hard limit (all current variants). For more, group them into stages (section 8, Sub-steps) or split the scene. |
| Listens for the **verb** | In how-to content the title starts with the action ("Open", "Upload", "Press"). The verb lands on the narrator's verb. |
| Needs to see **the link** between steps (learner) | A connector, a fall, a path or a morph shows *why* one step leads to the next. Steps that are independent must not look causal (no Domino Chain). |
| Gets lost if the screen and voice disagree | A step appears on the narrator's first word for it, never before. Its detail appears when the narration reaches the detail (Mayer's temporal contiguity). |
| Is overloaded by text that repeats the voice | On screen: a short title + an optional short detail. The narration carries the "why". |
| Wants the **result** | End by showing all the steps together and, ideally, the outcome ("You're protected", "Loan approved"). This is the recap frame and the thumbnail. |
| May pause or rewatch to follow along (doer) | Every step's final state is complete and readable on its own as a still frame. |

**Steps vs timeline vs comparison:**
- If the content has **real dates or durations**, use a Timeline.
- If it is **two sides**, use a Comparison.
- If it is **ordered actions or stages** without a calendar, use Process Steps.

---

## 1. What a process does in a narration (its role)

The LLM first decides the **job** of the steps in the script, then picks the variant.

| # | Role | What the viewer should feel | Example narration | Best variant |
|---|------|-----------------------------|-------------------|--------------|
| P1 | **Hook: the promise** | "Only 3 steps? I can do that." | "Three steps to a 750+ credit score." | Number Rail (count first), Morph Relay |
| P2 | **How-to (the doer follows)** | Confident: "I can do this now." | "Open the app, tap Pay, scan, enter your PIN." | Number Rail, Accordion Focus, Card Deck |
| P3 | **How it works (mechanism)** | "Oh, that's what happens inside." | "The vaccine enters, cells detect it, antibodies form…" | Path Walker, Morph Relay, Dolly Pan |
| P4 | **Checklist** | Ticked off, nothing missed | "Before you sign: check RERA, title deed, approvals." | Card Deck |
| P5 | **Cause → effect chain** | "So one thing triggers the next." | "Rates rise, EMIs rise, demand falls, prices cool." | Domino Chain |
| P6 | **Cycle / loop** | "It keeps coming back round." | "Plan, do, check, act, and again." | Orbit |
| P7 | **Building up (foundations)** | Growth; each step needs the one before | "Emergency fund, then insurance, then investing." | Block Stack |
| P8 | **Journey** | Movement from start to goal | "From first visit to loyal customer." | Path Walker, Dolly Pan |
| P9 | **Cinematic story in stages** | Each stage is its own moment | "How a brick is made: clay, mould, dry, fire." | Dolly Pan |
| P10 | **Read-and-explain list** | Clear, calm, each step explained | "How a refund works: request, review, approve, pay." | Accordion Focus |
| P11 | **Decision flow (if / else)** | "Which path is mine?" | "If you earn under ₹7 L, choose the new regime; otherwise…" | Branch* |
| P12 | **Drop-off at each step (numbers)** | "That's where people get lost." | "1,000 visit, 300 sign up, 40 pay." | Funnel* |
| P13 | **Who does what (roles)** | Clear handovers | "You apply, the bank verifies, the RBI clears." | Swimlanes* |
| P14 | **Timed steps (a recipe)** | "How long each part takes." | "Boil 10 min, rest 5, serve." | Timed Steps* |
| P15 | **Recap** | "I've got it all." | "So: check, compare, apply." | Number Rail (all together), Accordion (all open) |

\* = missing variant, see section 8.

Rules:
- **One role per scene.** A how-to (P2) and its "why it works" (P3) are two scenes, or the "why" goes into the explain layer.
- **All steps have equal weight.** No step looks like the "important one" unless the narration says so. Then use the **Key step** end-beat (section 5).
- **Orders:** "First → last" is the only order allowed for P2, P4, P5, P7, P8 and P11. "Centre out" or "All together" are only for recaps (P15) and overviews.

---

## 2. Shape of the process → variant

| Process shape | Example | Fits | Doesn't fit |
|---------------|---------|------|-------------|
| 3–6 short, punchy steps (1–2 words each) | Plan, Build, Ship | Morph Relay, Orbit | Accordion Focus (too much frame) |
| Numbered instructions to follow | App setup, ITR filing | Number Rail, Accordion Focus | Orbit, Domino Chain |
| Steps each needing a sentence | Refund process, claim process | Accordion Focus, Number Rail | Morph Relay (12-character titles) |
| A list to tick off | Pre-purchase checklist | Card Deck | Orbit |
| Each step causes the next | Rate hike chain, how a delay spreads | Domino Chain | Card Deck (implies independent items) |
| Steps that depend on the earlier ones | Financial foundations, a learning path | Block Stack | Orbit |
| A loop with no end | PDCA, the water cycle, a billing cycle | Orbit | Number Rail, Block Stack |
| Movement or travel through stages | Customer journey, food through the body | Path Walker, Dolly Pan | Accordion Focus |
| Big visual stages (pictures, icons) | How a brick is made | Dolly Pan, Morph Relay | Accordion Focus |
| A choice splits the path | Old vs new tax regime decision | Branch* | Any linear variant |
| A number at each step | Funnel, conversion | Funnel* | Orbit |
| Two or more actors | Loan approval: you / bank / bureau | Swimlanes* | Morph Relay |
| More than 6 steps | Full house construction | Sub-steps* (stages → steps), or two scenes | Any current variant alone |

**Current limits per variant (characters):**

| Variant | Steps | Title | Detail |
|---------|-------|-------|--------|
| Morph Relay | 2–6 | 12 | 160 |
| Card Deck | 2–6 | 28 | 110 |
| Accordion Focus | 2–6 | 48 | 120 |
| Orbit | 3–6 | 32 | 120 |
| Block Stack | 2–6 | 32 | 160 |
| Domino Chain | 2–6 | 40 | 160 |
| Path Walker | 2–6 | 28 | 120 |
| Dolly Pan | 2–6 | 28 | 120 |
| Number Rail | 2–6 | 40 | 160 |

Explain layer: explanation ≤ 140 characters, note ≤ 60, hold 0–15 s per step, cue time per step.

---

## 3. Domains: the same component, every use case

The component stays the same. Only the **step wording (action or stage), icons, detail, role and motion tone** change.

### 3.1 Money: finance, expenses, spending, investing
| Use case | Example steps | Role | Variant | Tone |
|----------|---------------|------|---------|------|
| File your ITR | Log in → Choose form → Fill income → Verify → Submit | How-to | Number Rail | Calm |
| How a UPI payment travels | You pay → Your bank → NPCI → Their bank → Received | Mechanism | Path Walker | Confident |
| Build your money foundation | Emergency fund → Insurance → Clear debt → Invest | Building up | Block Stack | Confident |
| How a rate hike spreads | RBI raises rate → EMIs rise → Spending falls → Prices cool | Cause → effect | Domino Chain | Calm |
| Monthly budget routine | Track → Review → Cut → Save | Cycle | Orbit | Calm |
| Apply for a personal loan | Check score → Compare → Apply → Verify → Disburse | How-to / journey | Number Rail, Path Walker | Calm |
| Before you invest checklist | Goal set? · Emergency fund? · Insured? · Risk known? | Checklist | Card Deck | Confident |
| How an SIP grows | Invest monthly → Units bought → Returns compound → Corpus | Mechanism | Morph Relay, Block Stack | Confident |
| Improve a credit score | Pay on time → Keep usage < 30% → Don't over-apply | Hook / how-to | Number Rail | Confident |
| Insurance claim | Inform insurer → Submit documents → Survey → Settlement | Read-and-explain | Accordion Focus | Calm |

### 3.2 Time: routines, quarters, cycles, workflows
| Use case | Example | Role | Variant | Tone |
|----------|---------|------|---------|------|
| Quarter-end close | Reconcile → Accrue → Review → Report | How-to | Number Rail, Card Deck | Technical |
| Weekly planning ritual | Review → Prioritise → Schedule → Reflect | Cycle | Orbit | Calm |
| Morning routine | Wake → Water → Move → Plan | Short steps | Morph Relay | Energetic |
| Sprint cycle | Plan → Build → Review → Retro | Cycle | Orbit | Confident |
| Pomodoro | Focus 25 → Break 5 → Repeat 4× → Long break | Timed steps | Timed Steps*, Orbit | Energetic |

### 3.3 Area, measuring, square footage
| Use case | Example | Role | Variant | Tone |
|----------|---------|------|---------|------|
| Measure carpet area | Measure each room → Multiply L × W → Add rooms → Exclude walls | How-to | Number Rail | Technical |
| Convert sq ft to sq m | Take sq ft → ÷ 10.764 → Round | Short how-to | Morph Relay, Number Rail | Technical |
| From built-up to carpet area | Super built-up → minus common area → built-up → minus walls → carpet | Mechanism (reduction) | Funnel*, Block Stack | Technical |
| Check a plot before buying | Title → Survey map → Encumbrance → Zoning → Boundary | Checklist | Card Deck | Calm |

### 3.4 Construction and real estate
| Use case | Example | Role | Variant | Tone |
|----------|---------|------|---------|------|
| Stages of building a house | Foundation → Plinth → Walls → Slab → Finishing | Building up | Block Stack | Technical |
| How concrete is placed | Mix → Pour → Compact → Level → Cure | How it works | Dolly Pan, Path Walker | Technical |
| How a brick is made | Clay → Mould → Dry → Fire | Cinematic stages | Dolly Pan, Morph Relay | Confident |
| Flat inspection before possession | Walls · Plumbing · Electrical · Doors · Paperwork | Checklist | Card Deck | Calm |
| RERA complaint | Collect proof → File online → Hearing → Order | Read-and-explain | Accordion Focus | Calm |
| How a site delay spreads | Late cement → Slab slips → Finishing slips → Handover late | Cause → effect | Domino Chain | Calm |
| Home-loan to keys journey | Book → Loan sanction → Disbursals → Registration → Keys | Journey | Path Walker | Confident |
| Who approves a building plan | You submit → Town planning checks → Fire NOC → Sanction | Who does what | Swimlanes*, Number Rail | Technical |

### 3.5 Medicine and health (by category)
| Use case | Example | Role | Variant | Tone |
|----------|---------|------|---------|------|
| How a vaccine protects you | Inject → Detect → Respond → Remember → Protect | Mechanism | Path Walker, Morph Relay | Calm |
| Hands-only CPR | Check response → Call 108 → Push hard & fast → Don't stop | How-to (urgent) | Number Rail | Calm, clear; no bounce |
| Handwashing | Wet → Soap → Scrub 20 s → Rinse → Dry | How-to / timed | Number Rail, Timed Steps* | Calm |
| How insulin works | Eat → Sugar rises → Insulin released → Cells absorb | Mechanism / chain | Path Walker, Domino Chain (gentle) | Calm |
| Digestion | Mouth → Stomach → Small intestine → Large intestine | Journey | Path Walker, Dolly Pan | Calm |
| Taking medicine safely | Read the label → Right dose → Right time → Finish the course | Checklist | Card Deck, Number Rail | Calm |
| Health insurance cashless claim | Show card → Pre-auth → Treatment → Hospital settles | Who does what | Swimlanes*, Accordion Focus | Calm |
| Should I see a doctor? | Fever > 3 days? Yes → see a doctor; No → rest + fluids | Decision | Branch* | Calm |
| Recovery routine | Rest → Hydrate → Gentle walk → Follow-up | Short steps | Morph Relay | Calm, hopeful |

**Tone rule for health:** no squash-and-dust impacts (Block Stack's dust puff off), no bouncing last tile (Domino), no celebratory bursts. Urgent steps (CPR, choking) are clear and steady, never dramatic. Use the explain layer's hold so the viewer can follow.

### 3.6 Other domains the LLM will meet
| Domain | Typical process | Variant |
|--------|-----------------|---------|
| Tech / SaaS | Onboarding, deployment pipeline, how a request reaches a server | Morph Relay, Path Walker, Number Rail |
| Education / careers | Learning path, applying to college, exam prep | Block Stack, Number Rail |
| Marketing / sales | Funnel, customer journey, content workflow | Funnel*, Path Walker, Orbit |
| Legal / admin | Passport, company registration, filing a complaint | Accordion Focus, Number Rail |
| Food / cooking | Recipe, fermentation | Timed Steps*, Dolly Pan |
| Science / nature | Water cycle, photosynthesis, the rock cycle | Orbit, Path Walker |
| Agriculture | Soil prep → Sow → Irrigate → Harvest | Dolly Pan, Orbit (seasonal) |
| Productivity / habits | Habit loop: cue → routine → reward | Orbit |
| Safety | Fire drill, earthquake: drop, cover, hold | Number Rail |
| Government schemes | How to apply for a scheme | Number Rail, Accordion Focus |

---

## 4. Steps as the hook (first 3–5 seconds)

A steps hook is **never the full process**. It is **the count plus the outcome**, or **the first step only**, which creates a promise the rest of the video keeps.

| Pattern | On screen | Narration |
|---------|-----------|-----------|
| The count promise | **3 steps** → 750+ score | "Three steps to a 750 credit score." |
| Outcome first | ₹0 → ₹1 Cr · **4 moves** | "Four moves take you from zero to a crore." |
| The surprising first step | **Step 1: Do nothing** | "The first step to saving money? Do nothing for 48 hours." |
| Fear removal | **5 min · 4 steps** | "Filing your ITR takes four steps and five minutes." |
| Mechanism tease | Inject → ? → Protected | "What happens between the injection and protection?" |
| Mistake in the chain | Step 3 ✕ | "Most people get step 3 wrong." |

Hook rules:
- **Readable in ≤ 2 s:** the count is the biggest text, the outcome ≤ 20 characters and the line ≤ 60 characters.
- **The count lands first**, then the outcome on the stressed word.
- **Don't reveal all the steps** in the hook; the open loop keeps them watching.
- **Hold ≥ 1.5 s**, then match-cut into step 1 of the full process (the count becomes the progress marker).

---

## 5. Narration sync and the whole life on screen

### 5.1 The narration contract (every variant)
- **Frame first:** say the subject and the count ("Here's how a UPI payment works, in five steps"). The progress marker shows "0 of 5" or the empty track.
- **Per step:** in how-to content, the **number** lands with "Step two" → the **title (verb)** lands with the action word → the **detail** lands when the narration explains it. In mechanism content, the title lands with the stage name and the **connector/link** animates on "which leads to" / "then".
- **One step speaks at a time.** Earlier steps step back (~45%) and are marked done (check, tray or solid path). Later steps stay hidden or faint.
- **Hold when explaining.** A step may hold for up to 15 s (explain layer) while the voice explains. The scene stays still: no loops, no drifting.
- **Explain layer:** a note with an arrow (a number, a word or an image) can point at the current step on its cue time.
- **End:** all steps return at full strength for the recap, plus the optional **Result** end-beat.
- **Step beat:** about 1 sentence (2–4 s) per step by default; Pace (Relaxed / Normal / Snappy) stretches the gaps and holds.

### 5.2 The four phases (each variant must define all four)
| Phase | Purpose | Length | Motion options |
|-------|---------|--------|----------------|
| **1. Enter** | Heading + the "track" (count, rail, deck, ring, road) before any step | 0.6–1.4 s | Rail draws and the count appears (Number Rail) · deck stacks in (Card Deck) · ring tilts in (Orbit) · road draws dashed (Path Walker) · the set slides into frame (Dolly Pan) |
| **2. Build** | Steps arrive in narration order | 1 step per narration beat (+ hold) | Shape morphs (Morph Relay) · card lands in tray (Card Deck) · row opens (Accordion) · ring turns (Orbit) · block drops (Block Stack) · tile falls (Domino) · traveller walks (Path Walker) · camera dollies (Dolly Pan) · numeral rolls (Number Rail) |
| **3. Resolve + hold** | All steps at once + the result | 1.5–4 s (up to 15 s when explained) | Everything returns at full · completed track · optional **Result** chip · optional **Key step** ring |
| **4. Exit** | Hand over cleanly | 0.3–0.5 s | Fade + drift · the last step's shape carries into the next scene · loop closes (Orbit) |

**Result end-beat (optional):** after the narration states the outcome ("…and you're protected"), a result chip appears at the end of the track. It uses a mild positive colour; no confetti.

**Key step end-beat (optional):** after the narration says "this is the step most people miss", one step gets a soft ring + a label ("Most missed"). The others stay visible.

### 5.3 Motion tone presets (pick one per video)
| Tone | Used for | Variants that suit | Overshoot |
|------|----------|--------------------|-----------|
| Calm | Health, finance advice, legal, education | Accordion Focus, Number Rail, Path Walker, Card Deck | None |
| Confident | Product, onboarding, money growth | Morph Relay, Block Stack, Card Deck, Path Walker | ≤ 3% |
| Technical | Construction, engineering, specs | Number Rail, Block Stack (no dust), Dolly Pan | None |
| Cinematic | Stories, making-of, nature | Dolly Pan, Path Walker | None; weight from camera |
| Energetic | Youth, habits, marketing | Morph Relay, Domino Chain, Orbit | ≤ 6% |

### 5.4 Colour and look rules
- **One accent for the progress** (done / current / upcoming): done = solid + check, current = full colour + ring, upcoming = faint outline.
- **Per-step colours** (Morph Relay) are fine when they rotate evenly. No single step "wins".
- **Warning steps** ("Don't stop compressions") may use a mild warning colour on the icon only, never the whole card.
- **Editable:** accent from theme tokens or a custom hex; text on fills flips dark or light automatically.

---

## 6. Wording rules for steps (the LLM writes these)
- **How-to = verb first:** "Upload your PAN", "Press hard", "Check the title". **Mechanism = stage noun:** "Detection", "Clearing", "Curing".
- **One action per step.** If a title needs "and", it is two steps.
- **Parallel grammar:** all verbs or all nouns in one process, never mixed.
- **Respect the variant's title limit** (section 2). Morph Relay needs 1–2 words.
- **Detail adds the how or why,** never repeats the title. Prefer ≤ 80 characters even where the limit allows more.
- **Numbers** follow the stats rules: Indian grouping, `k / L / Cr`, real units ("Scrub 20 s", "Cure 7 days", "108", not "call emergency").
- **3–5 steps by default;** merge tiny steps and split giant ones.
- **Warnings** go in a step's note/explain layer or a Key step end-beat, not as an extra step.
- **Cycles** end with a return phrase ("…and back to plan"); linear processes end with the outcome.

---

## 7. What each current variant is for

| Variant | Best for | Avoid when | Narration feel |
|---------|----------|------------|----------------|
| **Morph Relay** | 2–6 one-word steps; mechanisms with a transforming "thing" | Titles > 12 characters; formal instructions | Punchy: "Plan. Build. Ship." |
| **Card Deck** | Checklists, things to complete one by one | Simultaneous steps; causal chains | "Check… done. Next…" |
| **Accordion Focus** | Steps that each need a sentence; admin and legal processes | Very visual topics | Calm reading, one row at a time |
| **Orbit** | Cycles and loops (3–6) | Linear processes with an end | "…and the cycle starts again" |
| **Block Stack** | Foundations, things that depend on the step below | Independent steps; health (impacts) | "On top of that…" |
| **Domino Chain** | Cause → effect | Independent steps (it implies causation) | "Which leads to…" |
| **Path Walker** | Journeys and flows through a system | Steps with no sense of travel | "Next stop…" |
| **Dolly Pan** | Cinematic stages, one per screen | More than 6 steps; side-by-side comparing | Documentary, unhurried |
| **Number Rail** | Numbered instructions people follow | Unordered points | "Step two: …" |

---

## 8. Missing variants (to build next, one motion personality each)

| # | Variant | What it shows | Slots | Motion idea |
|---|---------|---------------|-------|-------------|
| 1 | **Branch** | A decision splits the path | `question` (≤ 40), `yes` steps, `no` steps (≤ 3 each), optional merge step | The path walks to a diamond; the question pops; the path forks; each branch draws only when the narration takes it ("If yes…", "If no…"), the other stays faint |
| 2 | **Funnel** | Steps with a number that shrinks | `steps[{title, value}]` ≤ 5, `unit` | Each band narrows to its real share as its value counts in; the drop-off % appears between bands on the stressed word |
| 3 | **Swimlanes** | Who does what, with handovers | `lanes[]` ≤ 3 (actors), `steps[{lane, title}]` ≤ 6 | One token travels across lanes; each handover is a short arc between lanes; the active lane's label lights up |
| 4 | **Timed Steps** | Steps with durations | `steps[{title, secs or label}]`, `total` | Each step is a segment on a bar sized by its duration; a timer fills the segment once; the total shows at the end |
| 5 | **Sub-steps** | 7–15 steps grouped into stages | `stages[{title, steps[]}]` ≤ 4 stages | Stage view first; the camera zooms into one stage, its steps run, then it zooms out and the stage is checked off |
| 6 | **Do / Don't step** | A step with its common mistake | `title`, `do`, `dont` | Hooks into Flip Cards logic: the mistake shows first, crossed softly, then the right action replaces it |
| 7 | **Result** *(end-beat add-on)* | The outcome after the last step | `result` (≤ 24), optional value | A result chip settles at the end of the track; the track's last connector draws into it |
| 8 | **Key step** *(end-beat add-on)* | Mark one step after the narration names it | `pick`, `label` (≤ 18) | A soft ring settles; a label chip appears; nothing else dims |

---

## 9. Test cases every process-steps variant must pass

| # | Case | Expectation |
|---|------|-------------|
| T1 | **Max text** at each variant's title/detail limit | No overlap, no clipped letters; titles wrap to ≤ 2 lines (Morph Relay: 1 line); details clip with "…" inside their box |
| T2 | **Min steps** (2; Orbit 3) | Still looks complete and centred, with no empty half or lonely ring |
| T3 | **Max steps** (6) | Fits the safe area; text stays ≥ 24 px; neighbours don't collide (Domino tiles, Orbit back items) |
| T4 | **Narration order** | One step at a time: number → title → detail; the next step never shows early; earlier steps are marked done |
| T5 | **Order options** | "Reverse" and "Centre out" are blocked or warned for how-to, chain and build-up processes; "All together" works for recaps |
| T6 | **No icon / no detail** | Number-only steps and title-only steps still look intentional (no empty icon disc, no gap) |
| T7 | **Long hold** (15 s on one step) | The scene stays still and calm; no looping motion; the next step waits |
| T8 | **Cue times** | A step with a cue time lands on that time; later steps shift after it, never overlap |
| T9 | **Explain layer** | The note/arrow can point at any step's title, icon or detail and stays within the frame |
| T10 | **Progress marker** | "n of N" (or rail/tray/path) always matches the speaking step |
| T11 | **Cycle closes** (Orbit) | Ends on a return to step 1 ("and again"); no hard stop |
| T12 | **Numbers in steps** | Indian grouping, units and phone numbers ("108") render exactly |
| T13 | **Dark theme** | Connectors, checks, faint upcoming steps and rings stay visible; no glow bleeding |
| T14 | **Custom colour** | A light accent (e.g. yellow) keeps text readable; theme tokens follow theme changes |
| T15 | **Health tone** | No dust/squash (Block Stack), no bouncing last tile (Domino), no bursts; urgent steps stay steady |
| T16 | **Static after landing** | Done steps don't drift, bob or pulse; only the current step and the travelling element move |
| T17 | **Alignment** | Content lines up with the heading's left and right edges (x 96 → 1824) |
| T18 | **Pace** | Relaxed / Normal / Snappy change gaps and holds only; the total length matches the narration |
| T19 | **Scrub / render** | Any frame renders the same by playing or jumping (a pure function of time) |
| T20 | **End state** | The final frame shows every step at full strength (+ result if set): a clean thumbnail and recap |

Suggested test links (to add, like the comparison set): `?test=max` (T1/T3), `?test=min` (T2), `?test=bare` (T6, no icons or details), `?test=hold` (T7), `?test=colors` (T14), plus `&theme=aurora-night` for T13.

---

## 10. Decision guide for the LLM (narration → visual)

1. **Is it really steps?** Dates go to a Timeline, two sides to a Comparison, and a single number to Stats.
2. **Is the viewer a doer or a learner?** A doer gets numbered instructions (Number Rail, Accordion Focus). A learner gets a mechanism with visible links (Path Walker, Morph Relay, Domino Chain).
3. **What is the role?** (Section 1.) This picks the variant family.
4. **What shape is the process?** (Section 2.) Short words, sentences, a checklist, a chain, a build-up, a loop, a journey, a branch, numbers or actors. This confirms or switches the variant.
5. **How many steps?** Use 3–5. For more than 6, use Sub-steps or two scenes.
6. **Is it the hook?** If so, show the count + outcome only, then match-cut into step 1.
7. **Which domain?** (Section 3.) This sets the wording, icons and tone (health = calm, no impacts).
8. **Write the steps** using section 6: verb-first or noun stages, one action each, parallel, within the variant's limit.
9. **Does a step need explaining?** Use the explain layer: hold, cue and note with an arrow.
10. **Does the narration state an outcome or a key step?** If so, add the Result or Key step end-beat after the resolve. Never earlier.
11. **What comes next?** Pick the exit: fade, carry the last shape forward, or close the loop.
