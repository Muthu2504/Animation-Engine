# Item limits per template

> The gate for every template is `TEMPLATE-RULES.md`: purpose, narration elements, per-variation character limits and test cases. This file keeps the count table.

How many items each variant can show on a 1920×1080 frame without overlapping or running off screen.
The limits are set in each set's scene file (`min` / `max`, or `minItems` / `maxItems` for stats) and enforced by the editor.

| Set | Variant | Min | Max | Why |
|---|---|---|---|---|
| **Stats** | Tape Measure | 1 | 6 | Flags and labels stay readable |
| | Unit Swarm | 1 | 6 | One beat per stat |
| | Unit Split | 2 | 6 | A split needs 2 parts; 6 colours stay distinct |
| | Liquid Tubes | 2 | 6 | Tube labels touch beyond 6 |
| | Bento Split (was Bubble Pack) | 2 | 6 | Tiles below ~4% of the board stop being readable beyond 6
| | Scale Zoom | 2 | 6 | Needs a first value to compare against |
| | Marked Zones | 3 | 8 | A trend needs 3 points; max 3 marked areas are shown |
| | Comet Trail | 2 | 8 | A line needs 2 points; pins fit up to 8 |
| | Odometer | 1 | 6 | History rail fits 5 chips |
| **Process steps** | Orbit | 3 | 6 | A ring of 2 looks empty; crowded beyond 6 |
| | Morph Relay, Card Deck, Accordion Focus, Block Stack, Domino Chain, Path Walker, Dolly Pan, Number Rail | 2 | 6 | A process needs 2 steps; layout fits 6 |
| **Interaction kit** | Cursor & Click, Drag & Drop, Prompt & Send | 1 | 6 | Grid / list / chat fit 6 |
| | Toggle Switches | 1 | 5 | A 6th row runs into the heading |
| | Touch & Swipe | 2 | 6 | A swipe needs 2 cards |
| **Comparison** | Split Wipe, Verdict Columns, Balance, Flip Cards, Versus | 2 | 6 | Item 1 = side names, then 1–5 rows |
| **Charts · Bar** | Spring Rise, Sort Race, Scan Sweep, LED Segments, Glow Wipe | 2 | 8 | 8 bars fit with readable labels |
| **Charts · Line** | Rise from Flat, Constellation, Bars to Line, Focus Zoom | 3 | 8 | A trend needs 3 points |
| **Charts · Donut** | Focus Ring, Bar to Ring, Radial Ticks | 2 | 6 | Legend fits 6 rows |
| | Activity Rings | 2 | 5 | 5 concentric rings fit the frame |
| **Charts · Area** | Live Stream, Wave Surface, Depth Stack, Annotation Story | 4 | 9 | Item 1 = series names (1–3), then 3–8 time points |
| **Charts · Pie** | Spring Slices, Bubble Merge, Hover Pop, Elastic Shares | 2 | 7 | Legend fits 7 slices |
| **Charts · Stacked bar** | Layer Pour, Exploded View, Percent Morph, Flow Ribbons | 3 | 7 | Item 1 = series names (1–3), then 2–6 bars |
| **Charts · Grouped bar** | Emerge from Behind, Difference Brackets, Centre-out Wave, Lane Highlight | 3 | 7 | Item 1 = series names (2–3), then 2–6 groups |
| **Charts · Gauge** | Needle Inertia, Segmented Bezel, Target Chase, Dashboard Swing | 1 | 2 | Item 1 = the score; item 2 = optional target |
| **Timeline** | Ribbon, Camera, Filmstrip | 2 | 8 | A timeline needs 2 events |
| **Chat thread** | Thread, Split Reveal, Phone · Turn, Volley Pan | 2 | 6 | A dialogue needs 2 messages; the window scrolls, 6 keeps it readable |
| | Follow Cam, Spotlight Answer | 2 | 5 | The pull-back / spotlight must show every message without scrolling |
| **Text motion** | all | 1 | 10 | Lines of narration |
| **Titles / Transitions** | all | — | — | No item list |

## How the editor enforces it

These are per-variant **visible item limits** for a 1920×1080 scene. Developers must set `min` and `max` on every new variant based on its label and mark geometry, then use the same maximum in any Remotion host. For charts with several series, one item is one category or time point; series are values within that item. When content exceeds the maximum, split it into another scene or choose a chart that supports the density. Never silently compress labels to fit more items.

- **+ Add** is disabled once the variant's maximum is reached.
- **✕ Remove** is disabled at the minimum.
- The list heading shows the range, e.g. *"Points (this variant takes 3–8)"*.
- All variants of a set share one item list. Items beyond a variant's maximum stay in the list (marked "not shown") and are simply not drawn in that variant.
- If a variant gets fewer items than its minimum (for example from an imported JSON), the stage shows *"This variant needs at least N items"* instead of a broken layout.
- The Remotion host (`src/components/gallery-additions/MotionSets.tsx`) applies the same maximum.

## Component galleries 11–13

Limits apply to each 1920 × 1080 scene. Variable-length editors disable Add at the maximum and Remove at the minimum. These editors accept direct text edits and validate the whole draft before updating playback. The HTML editor shows a validation message and keeps displaying the last valid input when an edit exceeds its limit.

| Variation | Scene capacity |
| --- | --- |
| Speaker reveal, Closing credit | One identity with one name and one role or credit |
| Spoken rhythm, Phrase cut | One caption, paged in groups of four or three words respectively |
| Takeaway | One callout with one label and one sentence |
| Segment charge, Instrument rings | 1–5 segmented meters or 1–3 circular meters, each with a named value from 0–100 |
| Surface shimmer, Rotating aperture | One loader and one label; shimmer uses three placeholder lines |
| Mechanical countdown, Sweep countdown | One clock from 1–30 seconds |
| Live authoring, Line inspection | One editor with 1–8 or 1–10 lines respectively, including at least one nonempty line |
| Command response | One terminal with two to six transcript lines |
| Rolling log | One terminal with two to ten transcript lines, four rows visible |


**Explainer journey** supports 3–5 ordered steps, with up to 28 characters per step in each variation.


## Soft typography

Each scene plays 1–5 phrases in sequence. Each phrase allows 1–6 words, up to 55 characters total and 20 characters per word. The optional accent is one matching word. Invalid input displays a message on the stage.

## Character limits and stress tests (27-11-2026 sets)

Limits are enforced by the editor (`maxlength` + live counter) and applied to saved data on load. Every page also shows a
**Purpose / Use when / Example / Avoid / Limits / Narration** panel. Each set has stress datasets: open any variant with
`?test=max` (most items, every field at its limit), `?test=wide` (widest letters, unbroken words, markup) or `?test=min`.
Test data is never saved. All variants were rendered against these tests and fixed until nothing overlapped or left the frame.

| Set | Items | Field 1 (title) | Field 2 (detail) | Kicker / heading | Safety behaviour |
|---|---|---|---|---|---|
| Lower thirds & captions | 1–6 | Name / label ≤ 32 | Role / spoken line ≤ 90 | 24 / 48 | Captions page by length (≤ 42 chars); hero scales to fit; long text ends with … ; `*stars*` mark the callout key phrase |
| Progress bar | 1–5 (circular zoom 1–4, steps 2–6) | Label ≤ 24 | Value 0–100, ≤ 6 chars | 24 / 48 | Not a number → 0% (never a false 100%); decimals shown (99.5%); labels wrap in their own ring/step |
| Loading | 1–6 (grids 1–3) | Status line ≤ 32 | not used | 24 / 48 | Grid labels end with … |
| Countdown | 1 | Label ≤ 32 | Seconds ≤ 2 chars (1–30) | 24 / 48 | Above 30 → 30; not a number → 5 |
| Code & terminal | see variants (typing/highlight 1–9, caret/lens 1–8, run 1–6, depth 1–10, packets 1–7) | Code line ≤ 48 | Result / note ≤ 28 | 24 / 48 | Long comments end with … ; markup shows as text |
| Chat thread | 2–6 (follow cam, spotlight 2–5) | Sender ≤ 16 | Message ≤ 120 (1–3 lines) | 24 / 48 | Unbroken links wrap; follow cam's final view fits every message; nothing scrolls under the heading; timing scales with message length, optional secs per message (0.5–30) |
| Focus text effects | fixed fields | per effect: 12 (Wave Rise words) to 36 (Focus Zoom, Italic Fall, Reverse Stagger) | — | — | Lines shrink to fit; limits keep the shrunk text readable |

## Narration controls (explain layer) — pilot: Progress bar

Optional per item, from the editor ("Explain this …") or in the data an LLM writes: `explain` (≤ 140 chars of narration, shown in a panel with a timer line), `focus` (highlight; others dim),
`note` (≤ 60 chars, drawn with an arrow: text, a number like "+24%" shown big, or `img:<url>` shown 300×170),
`zoom` (camera moves in on the item), `hold` (0–15 s extra), `cue` (start time in seconds, to sync with the voice-over).
Notes place themselves on the side that covers the fewest other items. Code: `27-11-2026/explain.js` + `explain.css`.
Scenario test: `?test=scenario`. Machine-readable catalog for LLMs: `27-11-2026/TEMPLATES.json` (rebuild with `node make-catalog.cjs`).

