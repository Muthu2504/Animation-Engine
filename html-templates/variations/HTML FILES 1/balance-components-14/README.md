# Balance components (14): dev-team guide

These are the gallery templates that still use the old components but are already built in our library (`src/components/`).
Each one is rebuilt here as an HTML motion set in our modern look, on the same shell as the sets you already have
(`../process-steps-motion/` for themes, editor and player, plus `../27-11-2026/springs.js` for the Remotion springs).

| # | Gallery template | Our component | Folder | Status |
|---|---|---|---|---|
| 1 | cycle (ring, arc) | `diagrams/CycleDiagram` | `cycle-motion/` | ✅ 8 variants |
| 2 | flow (auto, down, across) | `diagrams/Flowchart` + `flowLayout.ts` | `flowchart-motion/` | ✅ 6 variants + 3 direction pages |
| 3–14 | hub, converge, diverge, process, architecture, structure, tree, states, gitgraph, anatomy, trace, code | see the cross-check table | — | next |

Open `index.html` in each folder to see every variant playing, in all 4 themes. Open a variant to edit its data, read its guide
(purpose, use when, example, avoid, limits, narration) and scrub frame by frame. Every page renders at 1920×1080, 30 fps.
Test data: add `?test=max`, `?test=min`, `?test=unbroken`, `?test=empty-optional`, `?test=narration` to any page (cycle also has `?test=loop-off` and `?test=max-ratchet`).
Embed and render: `?embed&paused&t=<seconds>`.

---

## 1. Cycle (`cycle-motion/`)

**Purpose.** A process that repeats: the last stage leads back to the first. The viewer should leave knowing the stages, their order, and that it loops.
**Use when** the stages return to the start (water cycle, feedback loop, sprint, habit loop, flywheel).
**Not for** steps that end (use Process Steps) or one centre with unordered parts (use Hub).

### Data
| Field | Meaning | Limit |
|---|---|---|
| `items[]` | one stage each, clockwise from the top, in narration order | count per variant (below) |
| `items[].title` | stage name | per variant (below) |
| `items[].detail` | one short line (optional) | per variant (below) |
| `items[].icon` | optional icon; empty = the stage number | — |
| `items[].secs` | optional: seconds this stage stays up, to match a voice-over line | 0–30 |
| `center` | label in the middle of the loop (optional, ring variants) | 24 |
| `loop` | **`on`** (default) or **`off`** | — |
| `kicker` / `heading` | scene heading | 24 / 48 |

### The loop switch (`loop`)
Every cycle variant has a **Loop** control in the editor (`data.loop`), so the same template works for loops and for one-way stage sets.

| Variant | `loop: on` | `loop: off` |
|---|---|---|
| Loop Runner | last link draws back to stage 1, stage 1 blooms, the comet keeps lapping, hub shows "Repeats" | no link back; the track stops at the last stage; no lap |
| Sun Arc | a moon runs back along the horizon and a "Back to stage 1" pill pops | ends when the last stage lights; no horizon return |
| Ratchet Wheel | a last click brings stage 1 back to the pointer, then one recap lap | wheel stops on the last stage; recap list still shows |
| Living Current | the stream closes and circulates round the whole ring | an open stream from stage 1 to the last stage only |
| Elastic Band | arrows start running round the band | the band stays; no running arrows |
| Chain Drive | the chain joins back to sprocket 1 | the chain stops at the last sprocket (open conveyor) |
| Orbit | stage 1 swings back to the front, then a slow drift | stops with the last stage at the front |
| Split Explain | closing arc draws; beam and explanation return to stage 1 | ends on the last stage's explanation |

### Timing
Each stage stays on screen long enough to read it (about 3.6 words a second at the Normal pace, minimum 1.5 s), or for its `secs`.
The closing move takes about 1 s and the final hold is at least 1.6 s, so the takeaway can be read. Pace (Relaxed / Normal / Snappy) scales the holds.

### Variants
| # | Variant | Signature motion (each one is its own idea) | Use when | Stages | Title | Line / detail |
|---|---|---|---|---|---|---|
| 1 | **Loop Runner** (default) | A comet with a soft tail runs the ring clockwise, drawing each link; the stage it lands on blooms (ripple ring) and turns solid with a glow; others step back | The general cycle, stage by stage | 3–6 | ≤ 20 | ≤ 56 |
| 2 | **Sun Arc** | Stages on a dome light in turn as an unseen light crosses it; each disc's shadow swings away from the light. No moving dot | Cycles that rise, peak and decline (product life cycle, a day) | 3–5 | ≤ 20 | ≤ 48 |
| 3 | **Ratchet Wheel** | A toothed wheel clicks round one stage at a time: the pawl rides each tooth and drops, the wheel overshoots and settles; the stage at the pointer opens in the right panel | Each stage has real detail (sprint ceremonies) | 3–8 | ≤ 32 | ≤ 140 |
| 4 | **Living Current** | A stream of particles flows round the ring; each particle takes the colour of the stage it last passed and flares as it goes through one | Something that circulates and changes (carbon, money, data) | 3–6 | ≤ 20 | ≤ 56 |
| 5 | **Elastic Band** | A small band in the middle is hooked by each stage and stretched out with a springy wobble until it is a full loop | Feedback / habit loops where each stage adds pull | 3–6 | ≤ 20 | ≤ 56 |
| 6 | **Chain Drive** | Stages are sprockets; a chain feeds round, wraps each one and sets it turning (spin-up with inertia) | Flywheels: each stage drives the next | 3–6 | ≤ 20 | ≤ 56 |
| 7 | **Orbit** | Stages ride a tilted orbit that turns **clockwise** (like every cycle here): each next stage comes in from the right to the front (large, sharp, lit), while the rest shrink, blur and fade behind | Equal stages, one at a time, centre stage | 3–8 | ≤ 24 | ≤ 90 |
| 8 | **Split Explain** | Cycle on the left with every stage named; a soft beam from the centre swings to the current stage; a dotted leader runs from that disc on clear ground only (out to a rail beyond all labels, or along a lane above / below the ring for left-hand stages) to the explanation on the right, which reveals line by line under an accent rule | Each stage needs a full explanation while the loop stays in view | 3–6 | ≤ 18 | ≤ 160 |

Shared look: round icon discs tinted by each stage's own colour (up to 8 colours from the theme), numbered pills, clockwise curved links with arrowheads,
focus = solid fill + glow ring, others step back behind a scrim (discs stay opaque so lines never show through), optional centre hub.

---

## 2. Flowchart (`flowchart-motion/`)

**Purpose.** Logic that branches: a decision decides what happens next, and the viewer follows the route that is taken.
**Use when** there are yes / no decisions, "what happens if…", a rule or an algorithm.
**Not for** straight sequences with no decision (use Process Steps) or a loop with no decisions (use Cycle).

### Data
| Field | Meaning | Limit |
|---|---|---|
| `items[]` | one node each; **item 1 is the start** | 3–10 (Decision Weigh 3–8) |
| `items[].title` | node text | ≤ 28 |
| `items[].detail` | **where it goes next**: `3` (one link) · `yes:3 no:5` (a decision: one word per branch, ≤ 10 chars each) · empty = an end. A link back to an earlier node makes a loop | ≤ 24 |
| `items[].kind` | node type (below); empty = automatic | — |
| `items[].place` | optional position: `step,lane`, e.g. `3,-1` = third step of the flow, one lane before the centre; `3` = third step, lane automatic | ≤ 8 |
| `items[].note` | optional explanation shown while the token is on this node | ≤ 90 |
| `items[].icon` | optional icon (each technical type has a default) | — |
| `items[].secs` | optional: seconds the token waits on this node | 0–30 |
| `path` | optional: node numbers the token walks, e.g. `1,2,3,7,1,2,3,4,5,6`; invalid or empty = automatic | ≤ 40 |
| `flow` | where the flow starts: `auto` (variant default), `ltr` left, `rtl` right, `ttb` top, `btt` bottom | — |

### Shapes (`kind`): the shape library
All node shapes live in **`flow-shapes.js`**: 23 basic flowchart symbols (ISO 5807 style: start / end, process, decision,
input / output, subprocess, document(s), manual input, manual step, preparation, delay, stored data, database, internal storage,
display, merge, extract, loop limit, card, connector, off-page, note) and 22 technical parts (user, web app, mobile app,
service / API, server, function, queue, event, cache, load balancer, container, external system, cloud, file storage, auth,
firewall, CDN, notification, scheduler, AI model, monitoring, code).

- **See them all:** `flowchart-motion/shapes.html` draws every shape with its `kind` key and when to use it, in all 4 themes.
- **Pick one:** the editor's *Node type* list, or `kind` in the data. Leave it empty for automatic (item 1 = start, 2+ links = decision, no links = end, else process).
- **Any shape can branch:** a node with 2+ links behaves as a decision whatever its shape (e.g. an `auth` shield with yes / no).
- **Add your own** without touching the engine (load your file after `flow-shapes.js`, before `flow-fx.js`):

```js
FlowShapes.add('kafka', {
  label: 'Event stream', group: 'tech', tone: 'var(--secondary)', icon: 'activity',
  use: 'An ordered stream of events many services read from',
  d: (w, h) => FlowShapes.path.rect(w, h, 12),   // outline inside the node box (0..w, 0..h)
  decor: (w, h) => `M ${w - 40} 14 V ${h - 14}`,  // optional inner lines
  text: { l: 0.06, r: 0.18 },                     // optional text insets
});
```
It then appears in the editor list, in `shapes.html` and in `FlowShapes.catalog()` automatically. Field reference: top of `flow-shapes.js`.

### LLM contract: how the model wires a flowchart from narration
1. Give the model the menu: `flowchart-shapes.json` (or `FlowShapes.catalog()` at runtime, which includes custom shapes): `[{ kind, label, group, use }]`.
2. The model writes one item per narrated step, in narration order, and wires them with `detail`:
```json
{ "kicker": "Architecture", "heading": "How an upload becomes a thumbnail", "flow": "ltr", "items": [
  { "title": "User picks a photo", "detail": "2", "kind": "mobile", "note": "The app sends the photo over HTTPS." },
  { "title": "API gateway",        "detail": "3", "kind": "api",    "note": "The gateway checks who is calling." },
  { "title": "Signed in?",         "detail": "yes:4 no:9", "kind": "auth", "note": "Only signed-in users can upload." },
  { "title": "Save original",      "detail": "5", "kind": "storage" },
  { "title": "Upload event",       "detail": "6", "kind": "event" },
  { "title": "Job queue",          "detail": "7", "kind": "queue" },
  { "title": "Resize function",    "detail": "8", "kind": "function" },
  { "title": "Thumbnail ready",    "detail": "",  "kind": "notify" },
  { "title": "Ask to sign in",     "detail": "1", "kind": "io" }
] }
```
3. Rules for the model: `title` ≤ 28 chars, `note` ≤ 90 (what the narrator says there), branch words ≤ 10 chars; 3–10 nodes; across ≤ 6 steps, vertical ≤ 5; a link to an earlier node is a loop; an unknown `kind` falls back to automatic, so a wrong guess never breaks the chart.
4. Optional: `flow` (ltr / rtl / ttb / btt), `place` per node (`step,lane`), `path` (route the token walks).
This exact chart is the `?test=tech-shapes` case on every flowchart page.

Branch words `yes / ok / pass / valid / approved / success` colour green; `no / fail / invalid / denied / rejected / error` red; anything else grey.
Layout is automatic (like `flowLayout.ts`): steps by longest path, loops routed round the outside, never through a node. `place` overrides any node.
**Direction:** every variant can start from any side (`flow`). Across flows (left / right) fit up to 6 steps; vertical flows (top / bottom) up to 5 steps.
Showcase pages: `v1-token-walk-from-top.html`, `-from-bottom.html`, `-from-right.html` (left is the default page).

### How the reader is guided (applies to every variant)
- The start is tagged and lights first; the chart builds in reading order (the flow direction), one step at a time.
- One thing moves at a time: the token, or the pen. The node in focus turns solid with a glow; the rest stay calm.
- Decisions show the question, then the answer: the chosen branch lights in its colour (green / red) and the other steps back.
- The explanation (`note`) appears in its own reserved space (a band under an across chart, a column beside a vertical one) as the token reaches the node, so it never covers the chart. It reveals line by line under a thin accent rule.
- The final state holds with the whole route lit, so the reader can retrace it.

### Variants
| # | Variant | Default direction | Signature motion | Use when |
|---|---|---|---|---|
| 1 | **Token Walk** (default) | across | Builds layer by layer, then a glowing token walks the route; nodes light on arrival, used links stay lit, skipped branches step back | Walking the route that actually happens |
| 2 | **Decision Weigh** | down | At each decision the diamond rocks toward one branch, then the other (both branches flicker), then tips to the answer; the other branch turns dashed | Rules and eligibility checks |
| 3 | **Blueprint Draft** | across | A drafting grid fades in; a pen traces each node outline in item order, the shape floods with colour, text wipes in, links ink; the grid lifts at the end | Designing logic from scratch |
| 4 | **All Outcomes** | across | One token splits at every decision so every route runs at once; each end is stamped (green / red) | Showing every possible result |
| 5 | **Switch Points** | across | Scenario A runs; a railway-points lever flips at the decision; A fades to a ghost and token B runs the other branch; both ends tagged A / B | What-if comparisons |
| 6 | **Loop & Retry** | across | The token takes the loop first, an "Attempt n" counter stamps each return and the loop link keeps a glowing trail, then it exits | Retries, validation, while-loops |

### Timing
Build: one layer every ~0.4 s. Walk: travel time from link length (0.5–1.1 s), then a read dwell per node (words ÷ 3.2 per second, 1–3.5 s) or its `secs`.
Decision Weigh adds 1.3 s at each decision. Final hold ≥ 1.6 s.

---

## 3. How to add these to the engine
- Each set exports `window.CycleFX` / `window.FlowFX` with `variants` (each `{ name, min, max, limits, duration(n, P, items, data), build(stage, data, o) → update(frame) }`) and `set` (purpose, limits, tests, defaults).
- `build` returns a pure `update(frame)` function: no timers, no randomness at render time (seeded), so any frame renders the same way. It can be hosted like the other sets in `MotionSets.tsx` (`build()` / `update(frame)`).
- Colours only come from theme variables, so all 4 themes work; nothing is read at module level.
