# Asset slot rules — what can replace what

A rule sheet for the adaptive templates in `HTML FILES/`. Many templates draw an **SVG icon** in a slot (a disc, a tile,
a card face). This file says, for every slot, which other assets may go there instead, and which may not, based on the
slot's size, shape and what the motion does to it.

All sizes are at the 1920×1080 stage. "Slot" = one place that holds one asset per item.

---

## 1. Asset types

| Code | Asset | Notes |
|---|---|---|
| **ICON** | SVG line icon | The default. Recolours to the theme accent; can "draw on". |
| **LOGO** | Brand mark (SVG or PNG with transparency) | Treated like an icon but never recoloured. |
| **AVATAR** | Person photo, circle crop | Faces only; always circle-cropped. |
| **IMG** | Photo or illustration (PNG/JPG/WebP/SVG) | Cropped to the slot shape ("cover"), subject centred. |
| **GIF** | Animated image | Same rules as IMG plus the motion limits below. |
| **VID** | Video clip | Muted, looping, no audio dependency. Same rules as IMG plus the motion limits below. |
| **TXT** | Short text (a word or phrase) | Length limits by size class (section 2). |
| **NUM** | Number / stat ("86%", "$42k", "1.2M") | Length limits by size class. |
| **CHART** | Mini chart (sparkline, mini bar, mini donut, gauge) | Built from our chart components; no axes below size L. |

---

## 2. Size classes and what each can hold

The smallest side of the slot decides the class.

| Class | Slot size | ICON | LOGO | AVATAR | IMG | GIF | VID | TXT | NUM | CHART |
|---|---|---|---|---|---|---|---|---|---|---|
| **XS** | under 48 px | ✅ | ⚠️ simple marks only | ❌ | ❌ | ❌ | ❌ | ❌ | ⚠️ ≤ 2 chars | ❌ |
| **S** | 48–96 px | ✅ | ✅ | ✅ | ⚠️ simple subject, circle/rounded crop | ❌ | ❌ | ❌ | ✅ ≤ 3 chars | ❌ |
| **M** | 96–200 px | ✅ | ✅ | ✅ | ✅ | ✅ | ⚠️ only if the slot never shrinks, blurs or rotates | ⚠️ ≤ 2 words | ✅ ≤ 5 chars | ⚠️ sparkline or mini donut, no labels |
| **L** | 200–450 px | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ ≤ 6 words | ✅ ≤ 8 chars | ✅ ≤ 6 points, minimal labels |
| **XL** | over 450 px / a full panel | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ full chart with labels |

✅ allowed · ⚠️ allowed with the condition shown · ❌ not allowed

---

## 3. Motion limits (apply on top of the size class)

| If the slot… | Then |
|---|---|
| **draws on** (stroke animation) | Only ICON draws on. Every other asset fades/scales in instead (same timing). |
| **rotates** (spins, tips, flips, orbits) | No TXT, NUM or CHART inside it (unreadable while turning). No VID. |
| **blurs or shrinks below its class** (depth, orbit back side, ghost states) | No VID; GIF pauses on its first frame while blurred. |
| **is masked to a shape** (circle disc, morphing polygon, wedge) | IMG/GIF/VID are cropped to the mask — keep the subject centred, avoid text inside the picture. |
| **is recoloured on focus** (accent fill when active) | Only ICON is recoloured. Pictures keep their colours; focus is shown by the ring/glow around the slot instead. |
| **appears many times at once** (rows, grids, rings) | All items in one scene use the **same asset type** (all icons, or all logos, or all photos). Never mix. |
| **holds for under 1.5 s** | No VID or GIF (too short to read the motion). |

**Video & GIF basics:** muted, loop seamlessly, 2–10 s, no burned-in text, at least 2× the slot's pixel size.
**Pictures:** at least 2× the slot size, subject centred, no important detail within 10% of the edge.

---

## 4. Per-template rules

Legend for the "Allowed" column uses the codes from section 1. "Fixed" = the slot has a meaning and must not be replaced.

### Stats (`stats-motion/`)

| Variant | Slot | Size / shape | Allowed | Not allowed / notes |
|---|---|---|---|---|
| All | Hero number | XL text | NUM | Always a number. |
| All | Label under the number | L text | TXT (≤ 6 words) | — |
| Unit Swarm | Each unit dot | XS→S square (42 px), many at once | ICON, small LOGO | No IMG/GIF/VID (100 of them). One icon for all units ("1 person = 1k"). |
| Bento Split | Tile interior | Rounded rectangle, sized by share | IMG, LOGO, ICON as a corner badge when the tile is ≥ 300 px on its short side; NUM + TXT otherwise | No VID (bubbles collide and move). Photos are circle-cropped; keep the number on top. |
| Liquid Tubes, Scale Zoom, Comet Trail, Tape Measure, Odometer | — | No icon/media slot | NUM, TXT only | The shape *is* the data; do not place pictures in tubes, squares, the tape or reels. |

### Process steps (`process-steps-motion/`)

| Variant | Slot | Size / shape | Allowed | Not allowed / notes |
|---|---|---|---|---|
| Morph Relay | Morphing shape (centre) | L, polygon mask that rotates | ICON, LOGO, IMG, GIF (masked) | No TXT/NUM/CHART/VID (it rotates and squashes). |
| Morph Relay | Stamps row | S (70 px) shapes | Fixed | They are the forms themselves. |
| Card Deck | Big step number | L (260 px tall) | NUM, IMG, LOGO | Keep it to 2 digits if NUM. |
| Card Deck | Icon disc | S (84 px) circle | ICON, LOGO, AVATAR | No IMG with detail. |
| Card Deck | Card body | XL panel (1040×470) | TXT, NUM, CHART (L), IMG (L, right side) | No VID during the flight to the tray. |
| Accordion Focus | Icon disc | S (76 px) circle | ICON, LOGO, AVATAR | — |
| Accordion Focus | Opened row detail | L strip (~980×110) | TXT, NUM, CHART (sparkline) | No VID (the row folds shut). |
| Orbit | Ring disc | M (170 px) circle, rotates round, back side shrinks + blurs | ICON, LOGO, AVATAR, IMG | No VID/GIF (blurred at the back), no TXT/NUM inside. |
| Block Stack | Block icon | XS (36 px) | ICON only | — |
| Block Stack | Callout beside the block | L text (660 px wide) | TXT, NUM, CHART (sparkline) | — |
| Domino Chain | Tile face | M (132×330), tips over 90° | ICON, LOGO, IMG (portrait) | No TXT/NUM/CHART/VID on the tile (it rotates). Text belongs under the floor. |
| Path Walker | Step disc | M (124 px) circle | ICON, LOGO, AVATAR, IMG, GIF | No VID (small, many). |
| Dolly Pan | Step disc | M→L (176 px) circle | ICON, LOGO, AVATAR, IMG, GIF | — |
| Dolly Pan | Step area (can swap the disc for a media card) | XL (820×400) | IMG, GIF, VID, CHART | The only steps variant with room for video. VID only on the centred step. |
| Number Rail | Giant numeral | XL text | NUM (2 digits) or TXT (≤ 2 chars) | No pictures (it rolls like a reel). |
| Number Rail | Step disc | S (80 px) | ICON, LOGO | — |

### Interaction kit (`interaction-motion/`)

| Variant | Slot | Size / shape | Allowed | Not allowed / notes |
|---|---|---|---|---|
| Cursor & Click | Button icon disc | S (64 px) | ICON, LOGO, AVATAR | — |
| Cursor & Click | Button label | L text (440×120) | TXT (≤ 3 words) | — |
| Drag & Drop | Card icon | XS (34 px) | ICON only | — |
| Prompt & Send | Sent message | Text bubble | TXT (≤ 120 chars) | — |
| Prompt & Send | Reply bubble | L, grows to fit | TXT, NUM, IMG / CHART thumbnail (≤ 300 px wide) | No VID. |
| Toggle Switches | Row icon disc | S (66 px) | ICON, LOGO | — |
| Toggle Switches | Switch | Fixed | — | — |
| Touch & Swipe | Phone card hero | L portrait (340×520 card, ~300×250 hero) | ICON, IMG, GIF, VID, CHART, NUM | One media type for all cards. VID only on the centred card. |

### Comparison (`comparison-motion/`)

| Variant | Slot | Size / shape | Allowed | Not allowed / notes |
|---|---|---|---|---|
| Split Wipe | Row disc on the divider | S (64 px) | ICON, LOGO | — |
| Split Wipe | Row pills (left / right) | L text (700×92) | TXT (≤ 30 chars), NUM | No pictures inside pills. |
| Verdict Columns | Row cells | L text (600×84) | TXT, NUM | — |
| Verdict Columns | ✕ / ✓ marks | S | Fixed | They are the verdict. |
| Balance | Chips | L text (420×58) | TXT (≤ 28 chars), NUM | No pictures (they drop and bounce). |
| Flip Cards | Card face text | L | TXT, NUM | No VID/CHART (the card flips). |
| Flip Cards | ✕ / ✓ disc | S | Fixed | — |
| Versus | Side tiles | L (700×190) | TXT, LOGO, IMG (wide) | No VID (they collide and recoil). |
| Versus | Row pills | L text | TXT, NUM | — |

### Charts (`charts/` — bar, line, donut, area, pie, stacked, grouped, gauge)

| Slot | Allowed | Notes |
|---|---|---|
| Data labels and values | TXT, NUM | Charts are data-driven: bars, lines, slices and arcs are the data and are **never** replaced by pictures. |
| Category label under a bar / point | TXT; ICON or LOGO (S) instead of text | Only when every category has one (e.g. brand logos under bars). |
| Donut / gauge centre | NUM + TXT | Fixed role. |
| Pie slice interior | NUM | No pictures inside wedges. |
| The chart as an asset | — | Any chart can itself be placed as **CHART** in an L/XL slot of another template (see the tables above). |

### Component galleries 11–13

These variations expose the slots of the existing components. Fixed geometry and controls belong to the component. Text is rendered literally, including source code, paths and URLs.

| Folder / variations | Slot | Accepted content |
|---|---|---|
| Lower thirds & captions / Speaker reveal, Closing credit | Identity | TXT for the name and role or credit. |
| Lower thirds & captions / Spoken rhythm, Phrase cut | Caption strip | TXT. Words page in groups of four or three. |
| Lower thirds & captions / Takeaway | Label, sentence, 80 px disc | TXT for the copy. ICON for the S disc. The selected line icon takes the theme accent. |
| Progress & loaders / Segment charge, Instrument rings | Meter rows | TXT label plus NUM (0–100) in each row. Segments and arcs are fixed. |
| Progress & loaders / Surface shimmer, Rotating aperture | Status | TXT label. Placeholder lines and the rotating indicator are fixed. |
| Progress & loaders / Mechanical countdown, Sweep countdown | Clock | NUM (1–30 seconds). The animated digits and dial are fixed clock geometry. |
| Code & terminal / Live authoring, Line inspection | Source panel | TXT for source lines. Line numbers and highlight are fixed. |
| Code & terminal / Command response, Rolling log | Terminal panel | TXT for the command and output. Prompt and cursor are fixed. |

These sets have no upload or external media slot. Their scene and visible-row capacities are listed in [Item limits](ITEM-LIMITS.md).

### Timeline (`timeline-component/`)

| Variant | Slot | Allowed | Notes |
|---|---|---|---|
| Ribbon | Event media card | IMG, GIF, TXT, NUM (stat) | No VID (several cards on screen). CHART: Remotion only. |
| Camera | Event media (large, one in focus) | IMG, GIF, VID, TXT, NUM | VID only on the focused event. |
| Filmstrip | Frame | IMG, GIF, VID | Frames are photos; TXT/NUM go in the caption, not the frame. |

### Titles (`titles/`)

| Slot | Size | Allowed | Notes |
|---|---|---|---|
| Kicker icon | XS (28 px) | ICON, simple LOGO | — |
| Logo reveal mark | L (240 px ring, 104 px glyph) | LOGO, ICON, IMG | The ring draws on; the mark fades in. No VID. |
| Card icon disc | S (52 px) | ICON, LOGO | — |
| Title / subtitle / byline | XL text | TXT | Title ≤ 8 words. |

### Text motion (`text-motion/`) and Transitions (`transitions/`)

| Set | Slots | Allowed |
|---|---|---|
| Text motion | Narration lines only | TXT. No media slots. |
| Transitions | Scene A / scene B panels (full frame) | Anything (IMG, GIF, VID, CHART, a whole template). These wrap scenes rather than hold assets. |

---

### Chat thread (`27-11-2026/chat-thread-motion/`)

| Slot | Size (class) | Default | Can replace with | Not allowed | Why |
|---|---|---|---|---|---|
| Message avatar | 60 px (S); 36 px in Phone (XS) | Initials | ICON (editor: icon), AVATAR, LOGO | IMG, GIF, VID, TXT > 2 letters | Circle disc that scales on a bouncy spring; at XS (Phone) only initials or ICON stay legible |
| Split Reveal speaker avatar | 112 px (M) | Initials | ICON, AVATAR, LOGO, IMG (circle crop) | VID (the half blurs when dimmed) | Large disc that dims and softens |
| Message bubble | text block, up to 74% of the thread width | TXT | TXT only (≤ ~20 words; 2–3 lines read best) | IMG, CHART, VID | The background grows from the dots into the text; media would break the typing → message beat |
| Sender | per message | Name | Any name; the first name in the list sits on the left, all others on the right | — | Side comes from the name, so reordering messages can swap sides |

## 5. Choosing an asset — decision order

1. Is the slot **Fixed**? → keep the template's own mark.
2. Find the slot's **size class** (section 2) → that's the allowed list.
3. Apply the **motion limits** (section 3) → remove what the motion breaks.
4. Use **one asset type for every item** in the scene.
5. If the wanted asset isn't allowed, **fall back** in this order: IMG → LOGO → ICON for visual slots; CHART → NUM → TXT for data slots.


### Soft typography (`soft-type/`)

| Slot | Allowed | Notes |
|---|---|---|
| Phrase and optional accent word | TXT | Text only. The selected word receives a gradient; background and typography are part of the template. |
