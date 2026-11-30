# Explainer Component Inventory (draft v0.1)

**Purpose.** A focused list of the **mid-level components** our explainer videos need. They are the parts that **high-level templates** are built from. It is filtered from the general *Universal Motion Design System* inventory down to what helps someone *understand a concept*. Each entry is marked against what Anim Studio already has.

**Status:** draft for research and discussion. Nothing here is decided. Items marked *proposal* are suggestions to test.

---

## 1. Ground rules

1. **Mid-level only.** A component is something an LLM can name and fill on its own, like a stat with a label or a chart. Low-level effects (fades, wipes, counters, typewriter) are **options inside** components, not components of their own.
2. **Every component describes itself.** The LLM picks components from their metadata, not from long prompts (see §2).
3. **Same template, many experiences.** A finished scene is built from five choices:

   ```
   scene = template × variant × staging × style × look
           (what idea)  (geometry) (how it plays out over time) (visual style) (palette)
   ```
   Anim Studio already has *template*, *variant* and *look*. **Staging** and **style** are the new choices (see §5 and §6).
4. **Every component must support recall.** Any component on screen can be stored under an id and brought back later, for when the narration says "remember the leaf from earlier".
5. **Time-stretch safe.** Narration sets how long a scene lasts. The entrance and exit animations keep a fixed length, and only the hold in the middle stretches.

---

## 2. Component metadata (what the LLM sees)

*Proposal.* Each component ships with a short manifest:

| Field | Example (StatCounter) |
|---|---|
| `name` | `stat-counter` |
| `oneLine` | One big number that counts up, with a short label |
| `useWhen` | A single number is the point: a percentage, a count, a record |
| `notIf` | Several numbers need comparing → `bar-chart` or `multi-stat` |
| `slots` | `value`, `label`, `prefix?`, `suffix?`, `delta?` |
| `options` | `entrance: count-up \| slam \| fade`, `emphasis: pulse \| underline`, `size: hero \| inline` |
| `stagings` | works in: `hero-fullbleed`, `focus-and-fade`, `build-up` |
| `cost` | 2 (see §3) |
| `recall` | yes |

Keep `oneLine`, `useWhen` and `notIf` very short and use words the LLM already knows. That way a few tokens do the work of a long prompt, which was the meeting's point.

---

## 3. Cost model (proposal)

The meeting asked for a cost per element so the LLM understands how heavy a scene is. Draft points:

| Element | Points |
|---|---|
| Text line (title, label, sentence) | 1 |
| Icon | 1 |
| Connector / arrow | 1 |
| Focus or accent effect | 1 |
| Image / photo | 2 |
| Stat / counter | 2 |
| Chart | 3, +1 for each data point over 5 |
| Illustration / domain figure (body, map) | 3 |
| Device or UI mockup | 3 |

**Draft budgets:** about **8 points** on screen at once, and about **3 points** introduced per narration beat. These numbers are for testing and tuning, not fixed.

---

## 4. Component catalogue

Status key: ✅ exists in Anim Studio · ◐ partial · ➕ new

### A. Text

| Component | What it is | Use when | Key options | Cost | Status |
|---|---|---|---|---|---|
| `title-block` | Kicker + headline + subtitle | Opening a scene or chapter | align, size, entrance (write / word-by-word / slam) | 1–3 | ✅ title |
| `big-statement` | One short sentence, full screen | The single idea to remember | type scale, marker sweep on a key word | 1 | ◐ |
| `definition` | Term + plain meaning | Introducing a new word | term style, reveal order | 2 | ✅ |
| `key-points` | 2–5 points: bullets, numbers or checklist | A summary or a list of reasons | marker, one-by-one / all, tick-off | 1 per point | ✅ bullets / numbered / checklist |
| `quote` | Quote + source | An authority or a memorable line | size, mark style | 2 | ✅ |
| `formula` | Equation or reaction | Science or maths relations | term-by-term reveal, highlight a term | 2 | ✅ |
| `code-block` | Code with line focus | Programming topics | typewriter, line highlight, diff | 3 | ✅ code template |
| `pros-cons` | Two columns | Trade-offs | — | 2 | ✅ |

### B. Numbers & data

| Component | What it is | Use when | Key options | Cost | Status |
|---|---|---|---|---|---|
| `stat-counter` | Big number + label | One number is the point | count-up, prefix / suffix, delta badge | 2 | ✅ stat |
| `multi-stat` | 2–4 numbers side by side | A few headline figures | — | 2 each | ✅ |
| `delta-badge` | ▲ +12% / ▼ −4% | Showing change | up / down colour | 1 | ➕ |
| `bar-chart` | Vertical / horizontal bars | Comparing amounts | highlight bar, stagger, sort | 3+ | ✅ (also in the Remotion sandbox) |
| `line-graph` | Trend over time | Change over time | draw-on, mark a point | 3+ | ✅ |
| `donut-ring` | Parts of a whole | Shares / percentages | sweep, explode a slice | 3 | ✅ pie |
| `gauge` | Arc meter | Score, level, risk | — | 2 | ✅ |
| `unit-pictograph` | 10 or 100 icons, some filled | "3 in 10 people…", for kids and general audiences | fill order | 3 | ➕ |
| `comparison-table` | Rows × options | Feature comparison | row-by-row | 3 | ✅ table / comparison |

### C. Visual subjects

| Component | What it is | Use when | Key options | Cost | Status |
|---|---|---|---|---|---|
| `icon-badge` | Icon + label | Naming a thing simply | shape (circle / rounded / none), duotone / line | 1 | ✅ icon |
| `hero-visual` | One huge icon or image, small caption | One subject deserves the whole screen | full-bleed / framed, Ken Burns | 2–3 | ◐ |
| `illustration` | Layered vector with separate moving parts | Showing an object or place | which parts move | 3 | ✅ asset / illustration |
| `anatomy-figure` | Body / organ with named regions | Biology, health | `highlight: left-chest`, labels, cutaway | 3 | ◐ anatomy template |
| `geo-map` | Map with named regions and pins | Places, spread, routes | `highlight: India`, pins, route arcs, heat | 3 | ✅ map (routes / heat ➕) |
| `media-frame` | Photo or video holder | Real-world evidence | polaroid / plain / circle, Ken Burns | 2 | ✅ image / video |
| `device-frame` | Phone / laptop / browser shell | Apps, websites, software | screen content, cursor click | 3 | ➕ |
| `character` | Simple presenter / learner figure | Kids' content, stories, analogies | pose, expression | 3 | ➕ (research) |

### D. Relationships (the "connections" the meeting said are missing)

| Component | What it is | Use when | Key options | Cost | Status |
|---|---|---|---|---|---|
| `connector` | Arrow: straight, curved or elbow | A causes or leads to B | self-draw, sketchy, packet travelling along it | 1 | ✅ arrow + send |
| `step-node` | Numbered node `01` | Ordered steps | number style | 1 | ✅ (in steps) |
| `group-bracket` | Brace / outline around items | "These belong together" | brace / dashed box / tint | 1 | ➕ |
| `link-label` | Short label on a connector | Naming the relationship ("converts to") | — | 1 | ◐ |

### E. Focus & annotation (the key to "same template, many experiences")

| Component | What it is | Use when | Key options | Cost | Status |
|---|---|---|---|---|---|
| `spotlight` | Dims everything except the target | Narration talks about one item among many | dim amount, blur others | 1 | ◐ focus |
| `pulse-ring` | Ring pulsing on a target | "Look here" | colour, repeat | 1 | ◐ pulse |
| `loupe` | Magnifier zooming into a detail | A small part matters | zoom level | 2 | ➕ |
| `marker-sweep` | Highlighter / underline over text | Stressing a word | highlight / underline / circle-scribble | 1 | ➕ |
| `callout-label` | Label with leader line | Naming parts of a visual | side, line style | 1 | ✅ (spotlight labels) |
| `strike` | Line through an item | Myth vs fact, a wrong idea | — | 1 | ✅ |

### F. Transitions & accents

| Component | What it is | Use when | Key options | Cost | Status |
|---|---|---|---|---|---|
| `scene-transition` | Wipe, push, zoom-through, match-cut | Between scenes | type, direction | 1 | ◐ (in:into, carry) |
| `accent` | Pop, sparkle, shockwave, scribble | Marking the "aha" moment | type | 1 | ➕ |

### G. System capabilities (not visible, but every template depends on them)

| Capability | What it does | Status |
|---|---|---|
| Theme tokens | Palette, fonts, radius, stroke | ✅ 13 looks |
| Grid & reflow | 12-column grid; later 9:16 and 1:1 | ✅ 16:9 Rule Book · ➕ reflow |
| Time-stretch | Entrance and exit keep a fixed length; only the hold stretches with narration | ◐ (to verify) |
| Recall | Save a visual by id and bring it back later | ◐ carry= |
| SFX cues | Whoosh with entrances, pop with icons | ➕ |
| Cost & budget | Points per element, budget per scene | ➕ |

---

## 5. Stagings: how a scene plays out over time (new axis, proposal)

The same components and the same content, played out differently. This is the direct answer to "it looks like nothing is changing".

| Staging | How it plays out |
|---|---|
| `all-at-once` | Everything appears together, then items are highlighted in turn (today's default) |
| `build-up` | Items arrive one by one and stay on screen |
| `focus-and-fade` | One item comes forward large; the others shrink and fade into the background |
| `card-deck` | Cards stack; each new card slides over the last |
| `carousel` | One item at a time slides in, the previous one slides out |
| `hero-fullbleed` | Each item takes the whole screen in turn: huge icon, small caption |
| `zoom-into` | The camera dives into one item, and the next layout lives inside it |
| `big-type` | No icons; large typography carries the idea |
| `split-reveal` | The screen splits and the content is revealed behind it |

## 6. Styles: the overall visual style (new axis, research)

Not just palette. A style also sets depth, layering, texture, shape language and camera. Its name should be a term an LLM already knows.

| Candidate name | Character |
|---|---|
| `editorial-slide` | Clean, grid-led, the closest to today's look |
| `motion-graphics` | Layered cards, depth, overlapping elements, camera moves |
| `retro-anime` | Halftone, bold outlines, speed lines, flat cel colours |
| `chalkboard` | Hand-drawn strokes, sketchy connectors (✅ chalk look) |
| `blueprint` | Technical line work, grid paper (✅ blueprint look) |
| `paper-cutout` | Layered paper, soft shadows; good for kids |

---

## 7. Explainer starter kit (proposed v1 order)

Build these first. Together with the stagings they cover most explainer scenes.

1. `title-block` and `big-statement`
2. `stat-counter` + `delta-badge`
3. `bar-chart` (✅ in the sandbox) + `donut-ring` + `line-graph`
4. `icon-badge` + `hero-visual`
5. `connector` + `step-node`
6. `spotlight` + `marker-sweep`
7. `scene-transition` (1 type) + `accent` (pop)
8. Stagings: `build-up`, `focus-and-fade`, `card-deck`, `hero-fullbleed`
9. Styles: `editorial-slide` + `motion-graphics`

---

## 8. Open questions for research

- Do stagings live inside the engine (Anim Studio) or are they prototyped in the Remotion sandbox first?
- Cost points and budgets: set by hand, or tuned from what looks good on test videos?
- Style names: test which names the LLM reliably understands, as with the narration-keyword research.
- Recall: should a recalled visual come back exactly as it was, or simplified into a thumbnail-like reference?
- Domain figures (anatomy, maps): which regions and labels make the first set? Where do the assets come from?
- GenUI: which 1–2 components or templates should GenUI fill automatically?
