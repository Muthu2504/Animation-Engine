# Themes

A theme is a **palette** (colours and shadows). For most components that is all it changes: the
typeface (Inter), 12 px radius, 4 px stroke, spacing, layouts and motion stay the same, so a component
behaves the same everywhere — it just wears different colours.

Some themes also have a **full look** that only one component implements. Today that is the timeline
(see "Timeline-only themes" below).

## Active themes

Four themes: a light pair and a dark pair. In each pair one has a **backdrop** (faint grid plus soft, blurred colour
shapes behind every screen) and one is **plain** (flat white or flat black). All four apply to every component.
The default is `daylight-clean`.

| Theme | Mode | Backdrop | Use for |
|---|---|---|---|
| `daylight-clean` (**default**) | light | Faint blue grid + soft blurred blue and orange tints | business, product, finance, training |
| `daylight-plain` | light | None: flat white | text-heavy or data-heavy explainers |
| `aurora-night` | dark | Dot grid + soft glowing cyan, pink and violet clouds | science, futuristic, gaming, AI |
| `aurora-plain` | dark | None: flat black | text-heavy or data-heavy explainers in dark mode |

Each plain theme is **built from its patterned sibling** (`plainOf(base, own)` in `themes.ts`): it copies every colour and shadow,
and overrides only the background, cards, borders and overlay (flat white, or flat black) and has no backdrop. So an accent or text
colour is edited once, in `daylightClean` or `auroraNight`, and reaches both themes of the pair. Definitions live in `src/theme/themes.ts`: each fills every
token in `ColorTokens` plus two shadows and a `backdrop` setting (`'none' | 'daylight' | 'aurora'`). The backdrop is drawn by
`src/theme/ThemeBackdrop.tsx` behind every preview, tour and the UI vs UX video.

## Timeline-only themes

The timeline goes beyond colour: it picks a *look* from the active theme (`daylight-*` and `aurora-*` have their own; `playful-pop` and `neo-retro-print` looks are kept for the retired themes) — but only on the **timeline**
(`src/components/diagrams/Timeline.tsx`). The timeline picks a *look* from the active theme
(`src/components/diagrams/timelineLooks.ts`), which sets fonts, corner radius, border weight, shadow
style, connector style, date and node style, image frames and decoration (`TimelineDecor.tsx`). A look
contains no colours; colours always come from the theme.

| | `playful-pop` | `neo-retro-print` |
|---|---|---|
| Fonts | Fredoka headings, DM Sans text | Fraunces headings and text, JetBrains Mono labels |
| Cards | 28 px radius, 4 px coloured border, flat coloured offset shadow, slight tilt | Sharp corners, 3 px ink border, hard `4px 4px 0` ink shadow, tape strip |
| Connector | Thick wavy line, dashed base, sun-yellow marker | Double rule with an orange bar and arrow marker |
| Nodes / dates | Sticker dots, rotated pills in the event's colour | Ink diamonds, mono stamp labels (inverts when focused) |
| Pictures | Organic blob masks | Inset ink frame, sepia + halftone dots |
| Backdrop | Cream with dots and drifting colour blobs | Grainy paper with a printed double-rule page frame |

`daylight-clean`: Inter, plain year, 22 px radius, 2 px border, soft shadow, ribbon connector, ring nodes, pale grid backdrop with soft tints.
`aurora-night`: Inter, plain year, 18 px radius, 2 px border, soft shadow (glows on focus), ribbon connector, dashed stems, mono kicker, glowing cyan/pink/violet backdrop.

Charts, stats and other components placed inside timeline cards take the theme's *colours* but keep
the library's typeface and shapes (they are not themed beyond colour).
The extra fonts are loaded only when one of these looks is used.

**Not implemented (needs artwork):** 3D clay icons, hand-drawn arrow connectors, newspaper-cutout
photo frames beyond the tape-and-border treatment.

## Archived themes (kept, not active)

Archived 2026-11-20 at the project owner's request. They live, complete and type-checked, in
`src/theme/themes.archive.ts`. Nothing imports that file, so they do not appear in the Studio
dropdown, the J-Themes tours or the LLM's theme list.

| Theme | Mode | Look |
|---|---|---|
| `midnight-tech` | dark | Dark slate, electric blue, coral (was the original default) |
| `playful-pop` | light | Warm cream, coral, yellow; rounded and chunky (timeline look kept) |
| `neo-retro-print` | light | Vintage paper, ink black, burnt orange; sharp print style (timeline look kept) |
| `corporate-light` | light | Light grey and white, navy text, blue and orange |
| `fintech-premium` | dark | Deep green, emerald, muted gold |
| `blueprint` | dark | Engineering navy, cyan lines, soft yellow |

**Restoring one:** move its entry from `archivedThemes` into `themes` in `themes.ts` (change
`name: string` to its literal name, and keep its `backdrop` setting), add the name to `themeNameList`, then run `npm run typecheck`
and `npm run theme:check`. Its tour (`theme-<name>` in J-Themes) appears automatically.

**Adding a new theme:** same two steps — a new entry in `themes`, and its name in `themeNameList`.

## Seeing a theme

* **Studio → J-Themes:** one tour per theme that applies to all components — a swatch sheet, then
  settled frames of 14 different components.
* **Timeline looks:** Studio → G-Diagrams → `timeline-playful-pop` and `timeline-neo-retro-print`; on any
  timeline preview the **Props → theme** dropdown flips between all three.
* **Any composition:** open the **Props** panel and change `theme` (dropdown; lists the themes offered there).
* **Render from the command line:** `npx remotion still src/index.ts timeline out.png --props='{"theme":"midnight-tech"}'`
* A theme name that isn't active (for example an archived one) quietly falls back to the default.

## How it works

`theme.colors` and `theme.shadows` are **live objects**: one object for the lifetime of the page,
rewritten in place by `setTheme(name)`. Every composition is wrapped in `withTheme()`, which calls
`setTheme` before any child renders.

## Rules for components (important)

1. **Read colours while rendering.** `theme.colors.primary` inside a component or function is correct.
2. **Never copy a colour into a module-level constant.** This freezes it on whichever theme was
   active when the file loaded:

   ```ts
   // ✘ stays frozen
   const accent = theme.colors.primary;
   const styles = { color: theme.colors.text };
   const palette = [c.primary, c.secondary];

   // ✔ module-level objects that depend on the theme
   import { liveObject, liveArray } from '../../theme/live';
   const styles  = liveObject(() => ({ color: c.text }));
   const palette = liveArray(() => [c.primary, c.secondary]);
   ```
   (`const c = theme.colors;` at module level is fine — that is a reference to the live object, not a copy.)
3. **No hard-coded colours.** Use tokens. For text on a bright fill use `colors.ink`; for text on
   a primary/secondary fill use `colors.onAccent`. Translucent tints: `withAlpha(colors.primary, 0.3)`.
4. **Check it.** `node <scratch>/trace.cjs` (see below) lists every file that reads a colour at
   import time; the result must be `CAPTURES 0`.

## Shape and type settings (the `style` of a theme)

Besides colours, each theme has a `style` (`ThemeStyle` in `themes.ts`) that every component reads live:

| Setting | What it does | Example |
|---|---|---|
| `radius` | Corner radius of cards, bars, chips, frames | `0` sharp (retro), `12` default, `28` very round (playful) |
| `strokeWidth` | Weight of every line, outline, arrow and connector | `3` fine (retro), `4` default, `6` chunky (playful) |
| `lineCap` | How every line, arrow and connector ends | `'round'`, `'square'` (print-like), `'butt'` |
| `lineJoin` | How lines turn corners | `'round'`, `'miter'` (sharp points), `'bevel'` |
| `fonts` | Heading, body and mono typefaces | e.g. Fraunces for retro; list new families in `fontFamilies` and add a loader in `theme/fonts.ts` |

Components read these as `theme.radius`, `theme.lineCap`, `theme.lineJoin`, `theme.fonts.*` while rendering, so a theme changes
them with no per-component edits. The HTML templates get `--radius`, `--font` and `--font-heading` from the same settings
(`npm run themes:html`). `npm run theme:check` also watches these values for load-time captures.
Not theme-aware: bespoke looks such as the timeline's tape, tilt and wavy connectors (they are per-component work).
`playful-pop` and `neo-retro-print` (in the archive) already carry their real `style`.

## Choosing text colours: ask the theme, don't pick

Contrast problems came from components choosing their own text colour. Instead:

| Situation | Use |
|---|---|
| Text on a plain accent fill (`primary`, `secondary`, `tertiary`, `quaternary`, `positive`, `negative`) | `colors.onAccent` (the palette audit guarantees it reads on all of them, in every theme) |
| Text on a computed fill: a `mix(...)`, a colour ramp, a gradient stop or a translucent tint | `theme.onFill(fill)` returns the best readable colour for that fill |
| Captions and labels on a custom surface | `theme.captionOn(surface)` |
| Body text | `colors.text` |
| Inactive chart marks and outlines | `colors.muted` (never for text) |

Never write a colour literal (`'#FFF'`, `'white'`) in a component, and never put transparency below 0.55 on text.

## Three quick checks (no browser, no rendering)

| Command | What it proves | Time |
|---|---|---|
| `npm run theme:contrast` | Every active theme's 16 colours pass 20 contrast rules (text 7:1, captions 4.5:1, text on every accent 4.5:1, marks 3:1) | about 1 s |
| `npm run theme:lint` | No hard-coded colours, no `muted` text, no faint text in components (REVIEW lines are hints, not failures) | about 1 s |
| `npm run theme:check` | No module reads a colour at load time (frozen colours); must print `CAPTURES 0` | about 10 s |

Run all three after adding or changing a theme or a component. Only charts and images (colours drawn inside SVG) still
need an occasional look in the Studio. Rules live in `src/theme/contrast.ts`; intentional exceptions are marked in code with
`theme-lint-ok: reason`.

