# Motion ledger

One signature motion per variant, chosen from what the component *means*. Before building a new variant, check its motion
here; if the kind is already taken, pick another. Supporting text treatments are listed separately: they come from the
small Text-motion vocabulary on purpose, and no two variants in the same set share one.

## Stats: magnitude, comparison, change (`stats-motion/`)

| Variant | Signature motion | Why it fits stats | Text |
|---|---|---|---|
| Tape Measure | A ruler scrolls under a fixed needle; the distance travelled is the change; flags mark past values | A number is something you *measure* | wipe |
| Unit Swarm | Particles fly from a cloud into a 10×10 unit grid | Quantity as countable units | blur |
| Liquid Tubes | Fluid fill with slosh that settles, plus rising bubbles; focus walks tube to tube | Level and capacity | mask |
| Marked Zones | Line plots, then each area needing attention rises as a hatched band with a numbered badge and card; misses auto-marked from a target line | Missed targets, focus windows | — (sibling of Comet Trail) |
| Unit Split | Same dot grid as Unit Swarm; each part keeps its own coloured run and every colour lights at the end | Parts of one total (expenses, budget) | — (sibling of Unit Swarm) |
| Bento Split (was Bubble Pack) | Rounded tiles fill a bento board, each sized to its share %, percent counts up; focus tile keeps its note | Parts of a whole | scale |
| Scale Zoom | Nested squares from one corner; the camera pulls back so the newest always fills the frame | "How much bigger" | track |
| Comet Trail | A comet draws the line and the number rides it as a live value, with a level line to the axis | Change over time | drop |
| Odometer | Per-digit mechanical reels; low digits spin more; speed blur; history rail | A counter counting up | flip |

## Process steps: sequence, cause and effect (`process-steps-motion/`)

| Variant | Signature motion | Why it fits steps | Text |
|---|---|---|---|
| Morph Relay | One shape morphs form → form, with an icon swap and stamps | One thing passing through stages | track |
| Card Deck | The top card lifts, tips back in 3D and arcs into a "done" tray | Tasks completed one by one | mask |
| Accordion Focus | A spring highlight slides; rows open and close and the list reflows; checks draw | Instructions / checklist | wipe |
| Orbit | A tilted 3D ring rotates the current step to the front, with depth of field | Steps of equal weight, repeating | blur |
| Block Stack | Gravity drop, squash & stretch, shudder, dust; a leader line to the detail | Each step builds on the last | drop |
| Domino Chain | Knock, then teeter (held tension), then fall into the next tile | Cause → effect | scale |
| Path Walker | A glowing traveller walks a winding road; the road ahead is dashed and solid behind; steps bloom on arrival | A journey from start to goal | flip |
| Dolly Pan | The camera dollies sideways across a wide set; parallax numerals and specks; speed softening | Walking through stations in order | slide |
| Number Rail | A giant step numeral rolls like a reel; a progress rail fills | Editorial "step 3 of 5" | shear |

## Interaction kit: how a person uses the product (`interaction-motion/`)

| Variant | Signature motion | Why it fits | Text |
|---|---|---|---|
| Cursor & Click | Arced cursor glide with a tiny overshoot; hover lift; press with a ripple from the click point; drawn check | Pointing and choosing | scale |
| Drag & Drop | Grab and lift; tilt from the card's own speed; drop-zone glow; settle bounce; ghost outline left behind | Moving things into place | drop |
| Prompt & Send | Typing caret; send press; text lifts out of the input into a bubble; chat scrolls up; typing dots resolve | Asking and getting an answer | blur |
| Toggle Switches | Knob stretches while sliding and snaps round; track fills behind it | Turning features on | wipe |
| Touch & Swipe | Fingertip ripple; 1:1 drag; release with momentum and a spring snap | Mobile use | mask |

## Connector scenes: how things link (Remotion `ConnectorScene`, built only from existing relation components)

| Variant | Signature motion | Built from |
|---|---|---|
| chain | Relay: each link draws only after the previous node lands (glow, no packets) | Connector + DemoNode + LinkLabel |
| fanout | Broadcast: one hub branches to many, packets leave together | BranchConnector (fan-out) |
| fanin | Converge: many sources join into one result | BranchConnector (fan-in) |
| stream | Live system: particles flow continuously on angular routes | FlowLine |
| roundtrip | Request & response: a packet hops out node by node, then a check hops back | PacketSend |
| cycle | Loop: a ring of arrows chases round, highlighting each stage | CycleArrows |

## Focus scenes: walking the eye (Remotion `FocusScene`, built only from existing focus components)

| Variant | Signature motion | Built from |
|---|---|---|
| spotlight | The scene dims; a ringed window travels card to card | Spotlight + DemoCardRow |
| loupe | A magnifying glass glides over each card and enlarges its detail | Loupe + DemoCardRow |
| marker | Key words in a sentence are highlighted, underlined or circled as they are said | MarkerSweep |
| pulse | "Look here" rings pulse from each card's icon, with a small burst | PulseRing + Accent + DemoCardRow |

## Comparison: this vs that (`comparison-motion/`, from BeforeAfter, Compare, ScaleBalance, ProsCons)

| Variant | Signature motion | Text |
|---|---|---|
| Split Wipe | A fixed divider draws once; each point wipes out of it (left, then right) and takes focus | wipe |
| Table Scan (file v2-verdict-columns) | A band scans down the table; a spotlight glides from the left cell to the right cell | mask |
| Balance | Each point drops into its pan; the beam dips under it, then swings back to level when the other side answers | drop |
| Flip Cards | Mistake → fix: card shows the wrong way, flips in 3D to the right way, then a How line lands | blur |
| Versus | The sides charge in, meet with a VS hit and spring back; points called out left then right | slide |

All comparison variants except Flip Cards (mistake → fix) are neutral (equal A/B colours, no winner) and narrated one point at a time: left, then right.

`comparison-motion-classic/` is the same five ideas in the original look (pill rows, glass panes, slider handle, verdict-style columns with icon marks, beam scale, flip cards with ✕/✓ discs, VS tiles), with the same narration, colour and layout rules. The motion signatures are shared, so do not count them as new ideas.

## Charts (`charts/`: one folder per chart, from BarChart, LineGraph, DonutRing)

| Chart | Variant | Signature motion |
|---|---|---|
| Bar | Spring Rise | Bars spring up one by one with overshoot and squash; values count |
| Bar | Sort Race | Bars rise in order, then slide into ranked order; a #1 badge pops |
| Bar | Scan Sweep | A glowing scan line crosses; each bar shoots up as it passes |
| Bar | LED Segments | Columns of segments light bottom-up like a level meter |
| Bar | Glow Wipe | Horizontal bars revealed by a bright leading edge; value at the tip |
| Line | Rise from Flat | The line lies on the baseline, then every point springs to its value |
| Line | Constellation | Dots ripple in first, then links snap dot to dot |
| Line | Bars to Line | Columns arrive, their tops join into a line, then the columns melt |
| Line | Focus Zoom | The line draws fast, then the camera pushes in on the peak with a change badge |
| Donut | Focus Ring | Slim rounded arcs draw with a glowing tip; each slice in turn thickens and glows, others dim, centre switches |
| Donut | Activity Rings | One concentric ring per category fills to its share with a glowing rounded head |
| Donut | Bar to Ring | A 100% bar bends and closes into the ring |
| Donut | Radial Ticks | 120 ticks light up as a soft beam sweeps round; the largest slice extends and glows |

| Area | Draw Sweep | The filled trend draws from left to right |
| Area | Point Wave | Points spring up one by one, pulling the area behind them |
| Area | Trend Spotlight | A light band scans the settled area |
| Pie | Slice Sweep | Slices sweep in sequence into a full circle |
| Pie | Petal Pop | Each slice appears with a brief outward pop |
| Pie | Slice Spotlight | The circle settles, then attention moves between slices |
| Stacked bar | Segment Build | Each category builds from its individual segments |
| Stacked bar | Stack Cascade | Complete stacks rise category by category |
| Stacked bar | Stack Scan | A vertical scan line releases each stack |
| Grouped bar | Pair Rise | Bars within each group rise together |
| Grouped bar | Series Relay | One series arrives across all groups, then the next |
| Grouped bar | Series Focus | The finished groups take turns emphasizing each series |
| Gauge | Arc Sweep | The arc sweeps to the score while the number counts |
| Gauge | Needle Spring | The needle springs to the score and settles |
| Gauge | Target Pulse | The target tick pulses after the meter fills |

## Charts, second batch (area, pie, stacked, grouped, gauge)

| Chart | Variant | Signature motion |
|---|---|---|
| Area | Live Stream | Real-time feed: points arrive from the right while the chart scrolls; live dot and ticking value |
| Area | Wave Surface | Spring-coupled ridge: points release, overshoot and ripple into neighbours, then breathe |
| Area | Depth Stack | Bands float apart in 3D under a slow camera orbit, then collapse flat |
| Area | Annotation Story | Pins drop on key moments (start, biggest jump, peak) with sliding callout cards |
| Pie | Spring Slices | Slices spring from their own centres; focus walk pulls each out with its value inside |
| Pie | Bubble Merge | Share-sized bubbles drift, then glide together and morph into wedges |
| Pie | Hover Pop | A cursor glides over the pie; slices lift with a glass tooltip |
| Pie | Elastic Shares | Equal slices spring to the real shares with an elastic wobble; % counts |
| Stacked | Layer Pour | Series pour in across all bars in a wave, layer on layer |
| Stacked | Exploded View | Bars split into floating segments with values, then rejoin |
| Stacked | Percent Morph | Absolute bars morph into 100% bars; labels become shares |
| Stacked | Flow Ribbons | Ribbons join each series from bar to bar (Sankey-like) |
| Grouped | Emerge from Behind | Each next series slides out from behind the first |
| Grouped | Difference Brackets | Brackets draw between pairs; the gap pops as a label |
| Grouped | Centre-out Wave | Bars rise in a wave spreading from the middle group |
| Grouped | Lane Highlight | Each series lights up across groups with its average |
| Gauge | Needle Inertia | A weighted needle overshoots and settles with a damped wobble |
| Gauge | Segmented Bezel | Watch-bezel segments light along a colour ramp |
| Gauge | Target Chase | The target pin drops first; the fill chases it and reports the verdict |
| Gauge | Dashboard Swing | The gauge swings up from a 3D tilt with a glass sheen |

## Earlier sets (owners of these motions)

- **Titles:** rise, curtain, logo reveal, shine, card tilt, cinema push, beam, weight wave, elastic, depth, **reel**, liquid distortion, spotlight, convergence.
- **Transitions:** wipe, push, **zoom-through**, iris, slats, split doors, defocus, cube, panel sweep, ripple.
- **Timeline:** ribbon draw, **camera track**, filmstrip focus.
- **Text motion:** beats, fade, typewriter, decode, rise, tracking, flip, karaoke.
- **Cards:** row rise, split slide, cover fade.

## Repeats removed on 2026-11-25

- Digit reels (Stats Odometer, Steps Number Rail) duplicated **Titles · Reel**. Tape Measure and Accordion Focus were added, and **both Odometer and Number Rail were then restored on the owner's call**. Odometer spins each digit by place value (ones spin most, speed blur); Number Rail rolls whole step numbers; Titles · Reel spins letters.
- A traveller on a line with camera follow (Steps Path Walker, plus the camera on Comet) duplicated **Timeline · Camera track**. Removed the camera follow from Comet. **Path Walker was restored on the owner's call** alongside Morph Relay: its camera only leans slightly toward the traveller, and full camera tracking stays with Timeline. Note that Path Walker and Comet Trail both draw a line behind a glowing head: Comet is a value on a chart, Path Walker is a journey between steps.
- Camera travel to each item (Stats Depth Flight, Steps Dolly Pan) duplicated **Transitions · Zoom-through**. Depth Flight was replaced by Bubble Pack. **Dolly Pan was restored on the owner's call** alongside Domino Chain: it travels sideways with parallax, while Zoom-through travels in depth.
- One word blur-rise on all 12 duplicated **Text · Fade**. Each variant now has its own text treatment (column "Text").

## Still overlapping in earlier sets (not changed; your call)

- Titles · Depth (words come from far behind, out of focus) vs Transitions · Zoom-through: both are z-depth arrivals.
- Titles · Shine (resolves from a big blur) vs Text · Fade vs Cards · Cover fade: all "out of blur".
- Titles · Reel vs Text · Decode: both cycle through glyphs before landing.
- Titles · Rise vs Text · Rise: the same mask slide-up.

## Lower thirds & captions (`27-11-2026/lower-thirds-motion/`) — rebuilt 2026-11-27 on the real components

Look and motion are the components' own (LowerThird, CaptionBar, Callout; Remotion springs from ../springs.js). Variants differ by staging/camera only.

| Variant | Component | Staging / camera |
|---|---|---|
| Bar | LowerThird bar | anchored bottom-left, as shipped |
| Boxed · Zoom-in | LowerThird boxed | camera eases in toward the card during the hold |
| Minimal · Hero | LowerThird minimal | hero: large, centred, slow upward drift |
| Tag · Truck | LowerThird tag | slow lateral camera truck during the hold |
| Caption · Pill | CaptionBar pill | bottom-centre, word chip |
| Caption · Karaoke | CaptionBar karaoke | bottom-centre, accent sweep |
| Callout · Dolly | Callout | centred, slight dolly-in during the hold |

## Progress components — split 2026-11-27 into one set per real component (shared code: `27-11-2026/progress-kit/`)

Look and motion are the components' own; variations differ by staging/camera only.

**Progress bar** (`27-11-2026/progress-bar-motion/`, ProgressBar): Bar · All at once · Bar · Build-up (focus) · Bar · Pull-back (close-up → reveal) ·
Segmented · All at once · Segmented · Camera track (follows the charging row) · Circular · Zoom-in · Circular · Camera pan (ring to ring) ·
Steps · Steps · Camera track (follows the active step).

**Loading** (`27-11-2026/loading-motion/`, Loading): Spinner (hero) · Spinner · Push-in · Dots · Skeleton · Skeleton · Grid · Shimmer · Dolly · Shimmer · Grid.

**Countdown** (`27-11-2026/countdown-motion/`, Countdown): Ring (per-tick) · Ring · Total sweep · Ring · Push-in (tension) · Flip digits · Flip · Clock (mm:ss) · Bar.

## Code & terminal (`code-terminal-motion/`) — built 2026-11-27

| Variant | Signature motion | Why it fits | Text |
|---|---|---|---|
| Typing (standard) | Flat editor; lines type with a human keystroke rhythm (uneven keys, pauses after punctuation), syntax colours, caret on the highlighted current line | Writing code, plainly | typed + syntax |
| Line Highlight (standard) | Full listing; highlight bar slides row to row with a soft settle, other rows dim, numbered explanation panel tracks the row | Explaining code line by line | blur |
| Caret Camera | Tilted 3D editor; camera pushes in and follows the caret while typing; pulls back at the end | Writing code | typed + syntax |
| Lens Focus | Magnifier glides line to line enlarging the line; rest blurs back; note tag pops beside the lens | Inspecting code | shear |
| Run & Return | Command types, Return keycap presses, braille spinner, output with ✔ | Running a command | typed |
| Depth Log | Log lines stream up a plane laid back in perspective; older lines recede and fog out | A growing log | — |
| Run Packets | Run marker steps down the gutter; each line fires a packet along a curved wire into the output panel | Cause → effect of each line | slide |

## Chat thread (`27-11-2026/chat-thread-motion/`, ChatThread) — built 2026-11-27

**Narration timing (all six):** each message's typing and reading time come from its own word count (~3.6 words/s at normal pace, scaled by the pace control). The optional `secs` field on a message fixes its whole slot to match a voiceover line. Total length updates by itself.

Look and motion are the component's own (typing dots hop on a 24-frame loop, bubble pops on `snappy`, avatar on `bouncy`); the bubble's background grows from the dots' size into the message. Variations differ by staging/camera.

| Variant | Signature staging | Why it fits a chat |
|---|---|---|
| Thread (standard) | Centred column; scrolls up smoothly once full | The component as it ships |
| Split Reveal | Each speaker owns a half with a big avatar; the speaking half lights up, the other dims and softens | Two sides of a dialogue |
| Phone · Turn | Thread inside a phone with a contact bar; the phone swings to face the viewer | A real messaging app |
| Follow Cam | Close-up glides to each new bubble, then pulls back to the whole thread | Reading along as it happens |
| Volley Pan | Camera swings toward whoever is talking, with a slight turn | Back-and-forth exchange |
| Spotlight Answer | Thread builds, then the last message lifts out, enlarges and holds; the rest blurs back | The answer is the takeaway |
