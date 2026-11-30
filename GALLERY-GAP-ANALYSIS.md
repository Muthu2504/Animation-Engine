# Gallery vs our components: what is missing

Source: the dev team's gallery at https://animation.tandemloop.tech/gallery (22 templates, 60 variants, 27 grid layouts, 32 grid elements, 9 compose patterns, 6 story-motion groups, 4 decor kits, 13 looks).
Compared with: our 116 Remotion components in `src/components/` (camera, data, diagrams, figures, focus, layout, relations, text, ui, visual), plus the HTML templates under `html-templates/variations/`.

**How this was done.** I read the gallery's text: names, "use when" rules, variants, fit ranges and element descriptions. I matched each entry against our component manifests (`oneLine`, `options`). I did not compare how the tiles look, and I did not press Play on any tile. Where I say "covered", I mean our component does the same job. I do not mean the two look alike. Verdicts marked **(check)** rest on a one-line manifest and should be confirmed by opening the component.

Legend: ✅ covered · 🟡 partly covered (what is missing is stated) · ❌ missing.

## Progress

**Where the new code lives:** `src/components/gallery-additions/` (see its README). Extensions to existing components stay in place and are listed there.

**Batch 1 done** (Remotion components, `tsc` and `theme:lint` pass, one still checked per item):
- `process-steps` gained `layout="grid"` (4–6 steps over two rows, bent arrow at the row break)
- `cycle-diagram` gained `layout="arc"`
- `timeline` gained `layout="vertical"` and `cardSide` (`alternate` / `above` / `below`) for a flat line
- `flowchart` gained `auto="across" | "down"`: nodes need no row/col (new `flowLayout.ts`)
- **New** `compare` (vs, side, stacked, diagonal). Correction to the table below: the existing `before-after` is a slider reveal, not the A-vs-B template, so compare was missing, not partly covered.
- **New** `code-scene` (notes beside, notes below, output beside)

**Batch 2 done** (same checks, one still each):
- **New** `body`, `callout`, `logo`, `card-grid` (auto, feature, strip), `title-scene` (center, left, split)
- `comparison-table` gained `keyRow`: after the row fills in it flips to white on black

**Batch 3 done:** new `flow-shape` covers converge (many to one), diverge (one to many) and transform (inputs to process to outputs). Layouts: `across`, `down`, `around`, `equation`. Which kind you get depends on whether you give it `inputs`, `outputs` or both.

**Batch 4, part 1 done:** new `sequence-diagram` (2–5 parties, solid and dashed reply messages, self-messages), `architecture-diagram` (zones as `tiers` or `layers`, links that bow round components in the way) and `state-machine` (`across` / `down`, initial dot, double-border final state, return transitions curve back).

**Batch 4, part 2 done:** new `data-structure` (array, linked-list, stack, queue with named pointers), `message-anatomy` (URL / token split into labelled parts, `bar` or `stacked`), `git-graph` (1–3 lanes, forks and merges) and `algorithm-trace` (stepped highlights, gliding pointers, note and variables panel). Batch 4 is complete.

**Polish pass (after review):** the gallery components were rebuilt in our modern look (icon discs, gradients, glow, focus walk, travelling dots, coloured pills): flow-shape, state-machine, data-structure, git-graph, algorithm-trace, compare, card-grid, sequence, architecture, message-anatomy, title-scene, callout, body, logo, code-scene. Previews raised to the same standard and the story-verb demos given real context. Not yet re-checked in the other three themes.

**Batch 5 done (story verbs):** new in `components/focus/`: `packet-send` (modes send / fail / wait / stream along a straight or bowed line, with a label pill), `visit-ring` (one ring glides between targets and pulses on each), `status-mark` (ok / fail tint with a tick or cross badge), `shake` (wrapper), `set-text` (value changes in place with a flash), `clone-merge` (copies fly out, or chips fly in and join), `carry` (the same tiles glide into the next layout) and `zoom-into` (zoom into one element, the next scene starts inside). Not built: drop / lift and swap (they need to act on the data-structure cells, so they come with a later pass), and a Story Studio hook for any of them.

Checked and corrected: `video` is a still only (stays 🟡). `layer-stack` is 3D slabs only, so a flat full-width **bands** option is still to do. `timeline` flat line is now covered by `cardSide`.

Not done in batch 1: the HTML templates for these (planned after you approve the stills), Story Studio wiring.

## House style for new components

After batch 3 the new pieces looked like the dev team's UI, not ours. They were restyled. Rules every new component follows from now on:
- **Reuse before you draw.** Frames are `Card` (variants `accent-top`, `accent-left`, `surface`, `elevated`, `ghost`); lists are `KeyPoints`; openings are `TitleBlock` and `IconBadge`; text reveals use `WordReveal` with `findPhrase` for the accent phrase (`textKit`).
- **Text:** word-by-word reveal, key phrase in the accent colour, `textWrap: balance / pretty`, sizes from the type scale (h3 for statements, body for support), `exitStyle` on exit.
- **Diagrams:** the bar is decision-tree / swimlane / roadmap, not just cards. Nodes come from `diagrams/nodeKit.tsx`: tinted by a category colour (`toneOf`), icon in the tone, `titleText` / `detailText`; the focused node turns solid primary with a glow ring and the rest dim; a focus walk runs by itself (`withWalk`) unless `active` / `activeAt` is given; labels on lines are coloured pills (`edgePill`); pointer and branch tags are solid pills; lines are grey and turn primary when focused. Mono only for literal code or strings.
- **Cards** hug their content like `pros-cons`; they are not stretched to the box.
- **Motion:** only the shared springs and durations in `motion.ts`; entrances fixed, only the hold stretches.

Restyled after review: `body`, `callout`, `compare`, `card-grid`, `title-scene`, `code-scene` and `flow-shape`. `logo` and the layout options added to existing components (grid, arc, vertical, auto) already follow the owner component's style.

---

## 1. Summary

| Group | Gallery items | ✅ | 🟡 | ❌ |
|---|---|---|---|---|
| Templates (diagram scenes) | 22 | 4 | 7 | 11 |
| Grid elements | 32 | 27 | 3 | 2 |
| Story motions | 18 rows (some hold two verbs) | 5 | 3 | 10 |
| Layout system | 4 rows (grid, 27 slot layouts, element slots, compose patterns) | 1 | 1 | 2 |
| Decor kits | 1 (4 kits) | 0 | 1 | 0 |

**Biggest gaps, in order of how much of the gallery they unlock:**
1. A **layout engine**: the 12-column grid with 27 slot layouts, and compose patterns. Today every one of our scenes is placed by hand.
2. **Technical-explainer diagrams**: sequence diagram, state machine, data structures, git graph, algorithm trace, architecture tiers, message anatomy. All of these are missing.
3. **Flow-shape diagrams**: converge (many to one), diverge (one to many), and process (inputs → machine → outputs).
4. **Story verbs**: a packet travelling along an arrow, visit and mark, push and pop, swap, clone and merge, carry between scenes, zoom into.
5. A few small things: Steps *grid* layout, Timeline *vertical* layout, a card collection, a body-paragraph element, a logo element.

---

## 2. Templates (22 diagram scenes)

| # | Gallery template (variants) | Our nearest | Verdict | What is missing |
|---|---|---|---|---|
| 1 | **title** (center, left, split) | `title-block`, `big-statement`, `hero-visual`, `icon-cluster` | 🟡 | We have the parts. We have no *intro scene* that puts a headline, a subtitle and 0–3 labelled icons in three arrangements. |
| 2 | **compare** (vs, side, stacked, diagonal) | `before-after`, `split-screen`, `pros-cons`, `comparison-table`, `change-stat` | 🟡 | Two things contrasted, each side a box with a sentence. We have `before-after` and `split-screen`. **Diagonal** is missing, and so is a *stacked* (top and bottom) arrangement. **(check)** |
| 3 | **steps** (row, zigzag, column, staircase, grid, pipeline, arch) | `process-steps` (row, zigzag, staircase, arch, chevrons, list) | 🟡 | **grid** (4–6 steps over two rows) is missing. **pipeline** (stages joined as one pipeline, e.g. CI/CD) is probably covered by `chevrons`. **column** is our `list`. |
| 4 | **cycle** (ring, arc) | `cycle-diagram`, `cycle-arrows` | 🟡 | `ring` is covered. **arc** (3–5 stages on a rising arc, loop implied) is missing. |
| 5 | **flow** (auto, down, across) for branches and decisions, up to 12 nodes | `flowchart`, `decision-tree`, `swimlane` | 🟡 | Our `flowchart` is placed on a grid by hand. The gallery's version **lays out a graph automatically** (a node can have several next nodes). We have no auto-layout. |
| 6 | **timeline** (alternate, line, vertical) | `timeline` (ribbon, camera, filmstrip), `roadmap` | 🟡 | `alternate` is our ribbon. A flat `line` is covered by the ribbon without alternation **(check)**. **vertical** list-style timeline is missing. Our camera layout is a vertical track but is full-frame and heavy. |
| 7 | **hub** (ring, sides) | `hub-spoke`, `mind-map`, `pros-cons` | ✅ | `sides` (two groups left and right) is close to `pros-cons`. |
| 8 | **cards** (auto, feature, strip) | `card`, `icon-badge`, `icon-cluster` | ❌ | A **card collection**: 2–9 picture-with-label cards of equal weight, with a hero variant and a strip variant. We have a single `card`, not the collection. |
| 9 | **spotlight** (center, left, right) | `anatomy-figure`, `callout-label`, `loupe`, `spotlight` | ✅ | One large picture with labels naming its parts. Covered by `callout-label` on a figure or `media-frame`. A ready-made "picture plus label column" is not a single component. |
| 10 | **converge** (left, top, around) | `branch-connector`, `flow-line`, `block-arrow` | ❌ | Many sources feeding one result (2–5 inputs). We have the arrows, not the composed diagram. |
| 11 | **diverge** (right, bottom, around) | same | ❌ | One source splitting into 2–5 outputs. Same gap. |
| 12 | **process** (across, down, equation) | `formula`, `block-arrow` | ❌ | **Transform diagram**: inputs → one process → outputs (a reaction, a machine, a recipe), plus the one-line `in + in → process → out + out` equation form. |
| 13 | **exchange** (lanes, compact) | `swimlane`, `chat-thread` | ❌ | A true **sequence diagram**: 2–5 parties with lifelines and messages in order (request and response, handshake, login). `swimlane` places steps in actor lanes. It does not draw messages between lifelines. |
| 14 | **architecture** (tiers, layers) | `layer-stack`, `swimlane` | ❌ | A system diagram: zones (users, app, data) holding up to 10 components, with the links between them. `layer-stack` is stacked slabs only. |
| 15 | **stack** (bands, centered) | `layer-stack`, `pyramid` | ✅ | Layers stacked on each other. Ours is the 3D-slab version. A flat full-width **bands** version is not a built option **(check)**. |
| 16 | **structure** (array, list, stack, queue) | none | ❌ | **Data-structure pictures**: an array with indexes and pointers, a linked list, a stack, a queue. |
| 17 | **tree** (down, right) | `tree-diagram` (top-down, left-right), `decision-tree` | ✅ | |
| 18 | **states** (across, down) | `state-chip` (a status pill only) | ❌ | A **state machine**: 2–8 states with the events that move between them, transitions curving back. |
| 19 | **gitgraph** (lanes) | none | ❌ | Commits on 1–3 branches that split and merge (branch, merge vs rebase). |
| 20 | **anatomy** (bar, stacked) | `anatomy-figure` | ❌ | `anatomy-figure` is a human body. The gallery's **anatomy** is the parts of a message or format: a URL, an HTTP request, a packet header, a JWT. Different thing. |
| 21 | **trace** (main) | none | ❌ | **Algorithm walk-through**: a collection with side panels (queue, visited set, distances) for BFS, DFS, Dijkstra. |
| 22 | **code** (notes, stacked, split) | `code-block`, `terminal` | 🟡 | Both parts exist. **Code with notes beside it**, **notes below**, and **code next to its output** are not composed layouts. |


---

## 3. Grid elements (32)

| Group | Element | Our component | Verdict |
|---|---|---|---|
| Pictures | image | `media-frame` | ✅ |
| | illustration | `illustration` | ✅ |
| | icon | `animated-icon`, `styled-icon` | ✅ |
| | video | `media-frame` (a still with Ken Burns, not a clip) | 🟡 **(check)** |
| | avatar (photo, name, role) | `avatar-group` | ✅ |
| | logo | `icon-badge` | ❌ a plain brand-logo element, fade in only |
| | map (pins drop in) | `geo-map` | ✅ |
| Numbers | stat | `stat-counter` | ✅ |
| | multistat | `multi-stat` | ✅ |
| | gauge | `gauge` | ✅ |
| | scorecard (marks fill in order) | `rating` | ✅ |
| | progress | `progress-bar` | ✅ |
| Text | body (lines rise in) | none (nearest `note`, `caption-bar`) | ❌ a plain paragraph element |
| | quote | `quote` | ✅ |
| | callout (key takeaway) | `note`, `callout-label` | 🟡 a boxed takeaway with a wipe |
| | definition | `definition` | ✅ |
| | proscons | `pros-cons` | ✅ |
| | formula | `formula` | ✅ |
| Points | bullets | `key-points` | ✅ |
| | numbered | `key-points` | ✅ |
| | checklist | `key-points` | ✅ |
| Data | bar | `bar-chart` | ✅ |
| | line | `line-graph` | ✅ |
| | pie | `pie-chart` | ✅ |
| | table (key row flips to black) | `comparison-table` | 🟡 no "key row" |
| | comparison (options slide in from each side) | `comparison-table`, `before-after` | ✅ |
| Process | stepper | `process-steps` | ✅ |
| | timeline | `timeline` | ✅ |
| | flowchart | `flowchart` | ✅ |
| | funnel | `funnel` | ✅ |
| | cycle | `cycle-diagram` | ✅ |
| | matrix | `matrix-2x2` | ✅ |

Note: the gallery's element descriptions mention "primary / support / flex" roles and minimum sizes (for example `min 400×300`). We have no such sizing contract. That matters only if we adopt the slot system in section 5.

---

## 4. Story motions

Verbs the dev team uses to show *what happens* rather than only what exists.

| Group | Verb | What it does | Our equivalent | Verdict |
|---|---|---|---|---|
| Along a connector | **send** | a packet travels along an arrow, drawing it first | `connector` (draws), a token in `flowchart` and `swimlane` | 🟡 a general packet on any connector is missing |
| | send **fail** | packet stops halfway and turns red | none | ❌ |
| | send **wait** | packet pauses halfway (busy server) | none | ❌ |
| | **stream** | steady traffic along a link | none | ❌ |
| Position and status | **visit** | one "you are here" ring moves element to element | `pulse-ring`, `loupe`, `cycle` highlight | 🟡 |
| | **mark** ok / fail | a status tint on an element | `state-chip` | 🟡 |
| | **shake** | an element shakes | none | ❌ |
| Structures | **drop / lift** | push onto a stack, pop off | none | ❌ (needs the data-structure pictures first) |
| | **swap** | two cells trade places along arcs | none | ❌ |
| Values | **set** | text changes in place | none | ❌ |
| | **count** | number counts up | `stat-counter` | ✅ |
| | **strike** | line through an element, which dims | `strike` | ✅ |
| | **clone / merge** | copies fly out of one element; two fly into one | none | ❌ |
| Camera and scenes | **frame** a group | camera frames a group | `camera-move`, `rack-focus` | ✅ |
| | **frame close** | opens close, pulls out | `camera-move` | ✅ |
| | **emphasis** | the last item gets the most room | `emphasis` | ✅ |
| | **carry** | elements stay and glide into the next scene's layout | `scene-transition` | ❌ shared elements across scenes |
| | **into** | first scene zooms into an element, the next starts inside it | `camera-move` | ❌ |

---

## 5. Layout system

| Gallery feature | Our equivalent | Verdict |
|---|---|---|
| 12-column grid, 1920×1080, 96px margins, 32px gutters | `theme.grid` (contentWidth 1728 matches 1920 − 2×96) | ✅ same grid |
| **27 approved slot layouts** (L1 to L4: full, 50/50, 1/3 + 2/3, rail, featured, banner, 2×2, offset, list rows) | `frame-layout`, `split-screen` place 1–4 children | 🟡 We have a few arrangements. The 27 named layouts do not exist as a set. |
| **Elements fill slots in reading order**, each with its own built-in motion | none | ❌ |
| **Compose patterns** (auto, hero-left, hero-right, hero-top, hero-center, columns, rows, pyramid, z) with a constraint solver (Cassowary) | none | ❌ |

---

## 6. Decor kits and looks

| Gallery | Ours | Verdict |
|---|---|---|
| Decor kits: **plain, dashed, bold, soft**. One switch that changes the lines and cards of a whole video. | Per-theme stroke width and line caps. No switchable kit. | 🟡 / ❌ |
| 13 looks: chalk, paper, dark, light, editorial, neo-brutal, soft-pastel, tech-neon, magazine, bold-pop, crayon, midnight-luxe, blueprint | 4 active themes (daylight-clean, daylight-plain, aurora-night, aurora-plain) | Different thing. Archived themes stay archived unless you ask. Listed for reference only. |

---

## 7. What to build, in order

Every item is built in our style (our motion, our themes, our type scale) and as a real Remotion component first, then the HTML template, as we did for Stats, Process Steps and Timeline.

**A. Technical diagrams (all missing, biggest group, unlocks the gallery's engineering scenes)**
1. `sequence-diagram` (exchange)
2. `state-machine` (states)
3. `data-structure` (array, linked list, stack, queue) with push, pop and swap motions
4. `git-graph`
5. `architecture-diagram` (tiers and layers with links)
6. `message-anatomy` (URL, HTTP request, JWT)
7. `algorithm-trace` (collection plus side panels)

**B. Flow shapes**
8. `converge-diagram`
9. `diverge-diagram`
10. `transform-diagram` (inputs → process → outputs, plus the equation form)
11. Auto-layout for `flowchart` (branching graph up to 12 nodes)

**C. Gaps inside what we have**
12. `process-steps`: add a **grid** layout
13. `cycle-diagram`: add an **arc** layout
14. `timeline`: add a **vertical** layout
15. `compare`: add **diagonal** and **stacked** arrangements to `before-after`
16. `code-block`: add the **notes beside**, **notes below** and **output beside** layouts
17. A **card collection** (auto, feature, strip)
18. A **title scene** (center, left, split)

**D. Small elements**
19. `body` paragraph
20. `logo`
21. `callout` box (key takeaway)
22. `comparison-table` key row

**E. Story verbs (a motion layer on top of A and B)**
23. packet **send / fail / wait / stream** along any connector
24. **visit / mark / shake**
25. **set / clone / merge**
26. **carry** and **into** between scenes

**F. Layout system (decide separately)**
27. The 27 slot layouts and compose patterns. This is an engine decision, not a component, and it is the one item that changes how scenes are authored. I would not build it before A and B.
28. Decor kits (plain, dashed, bold, soft) as a switch over theme strokes.

---

## 8. Open points

- Items marked **(check)** need a look at the real component before we commit to building anything.
- I did not look at any gallery tile visually. Before building, open each missing template's tile once to confirm its look, because the dev team's UI is simple and motion-light, and ours is the opposite. We should keep their *content shape* (slots, fit ranges, variants) and restyle it in our look.
- The gallery's "use when / not if" rules (for example *compare: exactly two things; three or more → cards or hub*) are worth copying into each new component's manifest so the Story Studio picks the right one.
