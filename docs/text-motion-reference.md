# Text Motion Reference — Blur-Focus Kinetic Typography

Analysis of two reference videos, frame by frame. Both use the same core idea: **text comes into focus instead of sliding in.** Blur, opacity and a small scale/offset change all settle together, so each word looks like a camera lens racking focus onto it. These notes describe that motion language so we can rebuild it in our own engine and style. They describe the technique, not the reference footage.

| | Video A — `63163854.mp4` | Video B — `61556691.mp4` |
|---|---|---|
| Format | 3840×2160, 60 fps, 21.6 s | 1920×1080, 29.97 fps, 28.6 s |
| Mood | Light, airy, editorial | Dark, cinematic, premium |
| Background | Off-white (#E6E6E8) with soft lime/mint vignette in corners and a fine noise/grain | Near-black (#05070B) with a cyan-blue light glow at the bottom edge and a faint glow at the top |
| Type | Geometric sans (Inter/SF style), medium weight, tight tracking (≈ -2%) | Grotesk sans (Inter Tight / Neue Haas style), bold, tight tracking |
| Colour accents | Per-word gradients: crimson → magenta → violet; pink; red; indigo | White, plus a lavender → violet (#8B7BFF → #6A4CFF) gradient on accent words |
| Rhythm | Fast, ~1.3–1.8 s per card | Slower, ~2.5–3 s per scene, numbered #01–#10 |
| Persistent UI | None | Scene counter `#01` at top centre, play-dot icon on the right, progress line along the bottom |

---

## 1. Shared motion DNA (applies to every effect below)

1. **Blur is the main tool.** Every entrance starts at roughly 12–24 px blur (at 1080p) and resolves to 0. Every exit goes back to blur. Nothing ever cuts hard.
2. **Opacity follows blur.** Opacity goes 0 → 1 over about the first 60% of the blur ramp, so letters show up as soft smudges before they sharpen.
3. **Small spatial travel.** Offsets are 8–40 px, never full-screen slides. The motion is felt more than seen.
4. **Stagger rather than group.** Text is split into words or characters with 30–80 ms offsets, so a line reads like a wave of focus.
5. **Easing.** Entrances use a strong ease-out (`cubic-bezier(0.16, 1, 0.3, 1)`, expo-out). Exits use ease-in (`cubic-bezier(0.7, 0, 0.84, 0)`). There is no bounce or overshoot except the slight scale settle in §2.1.
6. **Scenes cross-dissolve through blur.** The old line blurs out while the new one blurs in, overlapping by 100–200 ms. You never see a fully empty frame except at the very end.
7. **A slow push on hold.** While a line is on screen it scales up by about 1–3% or drifts a few pixels, so the frame never goes fully still.
8. **Soft glow on dark (Video B).** White text has a faint outer glow (`text-shadow: 0 0 12px rgba(255,255,255,.25)`), which makes the blur states look luminous instead of muddy.

### Canonical keyframe: "focus-in"
```
t=0      opacity 0    blur 20px   scale 1.06   y +12px
t=60%    opacity 1    blur 4px    scale 1.01   y +2px
t=100%   opacity 1    blur 0      scale 1.00   y 0
duration 500–700 ms, ease expo-out
```
### Canonical keyframe: "focus-out"
```
t=0      opacity 1    blur 0      scale 1.00
t=100%   opacity 0    blur 16px   scale 0.97 (or 1.04 for "push-through")
duration 300–450 ms, ease in
```

---

## 2. Video A — Light editorial set (effect catalogue)

Times are approximate (±0.1 s).

### A1. Zoom-focus title — "Text" (0.0–1.0 s)
- The word starts **very large (~2.2× final size)**, light grey, heavily blurred (~25 px), and near the top of the frame.
- It **scales down** to its final size while blur resolves and colour darkens from grey to near-black. It reads as the lens pulling back and focusing.
- Scale ease: expo-out over ~700 ms. Blur reaches 0 at about 80% of the scale ramp.
- **Exit:** a horizontal **motion-blur smear** (directional blur on X, ~20 px) with letters ghosting sideways, lasting about 150 ms. This hands off to the next line.

### A2. Character focus-cascade with gradient — "Text **Animation**" (1.0–2.5 s)
- "Text" stays in place in black. "Animation" reveals **character by character, left to right**.
- Each character fades in from blurred and pale (pink tint, 40% opacity) to sharp, with a stagger of ~40 ms per character.
- The accent word has a **horizontal gradient fill** (dark crimson #8A1E3C → magenta #D63AA0 → violet #7A2BE0). The gradient is fixed to the word box, so later letters arrive already in the cooler colours.
- **Hold:** a slight scale-up (1.00 → 1.03) over ~0.8 s.
- **Exit:** the whole line blurs and fades together (~300 ms).

### A3. Word drop-in — "Animate your **text**" (2.5–4.0 s)
- Words enter **one at a time, each dropping in from about 20 px below** with blur → sharp. The stagger is ~120 ms per word.
- The previous line is still fading out above it, so the two cross-dissolve (see the frame at 2.75 s where "Text Animation" ghosts above "Animate your").
- The accent word "text" uses a crimson → magenta gradient.
- **Exit:** the line collapses. It blurs, and the first letters of the next word ("T", "y") are already focusing in on top of it.

### A4. Vertical gradient-mask title — "Type" (4.25–5.25 s)
- Large word with a **vertical gradient fill**: a light top (#BFBFBF) fading to dark (#1A1A1A) at the baseline. It looks like light falling from above.
- Entrance: characters rise from below with blur, staggered.
- **Exit:** the word **slides up out of a mask**. The top of the glyphs gets clipped (the "T" loses its crossbar first) while blur increases. A clip-rect is anchored at the cap line.

### A5. Wave rise — "Adjust" (5.25–6.0 s)
- Red/coral vertical gradient (top #F59A9A → bottom #E5262B).
- **Characters rise one by one from below on a staggered wave.** Each glyph starts ~30 px low, blurred and at 30% opacity, and its baseline settles into place. In mid-animation the trailing letters ("st") sit visibly lower and paler than the leading ones, which is what makes it look like a wave.
- Stagger is ~45 ms per character, 400 ms per character.
- **Exit:** the word fades and blurs uniformly while the next word's first letters ("P", "Pre") already focus in. Characters overlap across scenes.

### A6. Same wave, rotating colours — "Preview" (pink), "Export" (indigo) (6.0–7.5 s)
- A5 is reused with a different gradient per word: hot pink #E8329A for **Preview** and indigo/violet #5B2BE8 → #3A10D0 for **Export**.
- **Exit variant:** the word **slides up and crops at the top edge** (it moves up ~25 px and the top of the glyphs is masked off) while blurring. This is the same mask-up exit as A4.

### A7. Two-line word cascade — "Pre-built **animations** / ready to use" (7.5–9.5 s)
- Small type (~32 px at 1080p), centred.
- Line 1 builds word by word, then line 2 builds word by word with each word **rising ~15 px with blur**. Words land one at a time ("ready" → "ready to" → "ready to use").
- The accent word "animations" is half black and half gradient. The gradient starts mid-word ("ani" black, "mations" crimson → magenta). The gradient is mapped across the whole line, not per word.
- **Exit:** the line **drifts up** and blurs while the next line rises in underneath, so both lines are visible together for ~200 ms.

### A8. Multi-colour list — "For **titles**, **ads**, **social**" (9.5–11.0 s)
- Each list item gets its own colour from the gradient (titles crimson, ads magenta-red, social violet).
- Words pop in left to right with small blur.
- **Exit:** words disappear **right to left** (reverse stagger). "social" goes first, then "ads", and so on, so the list rewinds.

### A9. Gradient sweep — "Boost your **workflow**" (11.0–13.0 s)
- Words focus in left to right. "workflow" has a crimson → violet gradient.
- **Exit:** a uniform fade to grey and blur.

### A10. Focus pull — "**Focus** on creativity" (13.0–14.0 s)
- "Focus" appears first in hot pink, alone. "on creativity" then focuses in to its right, and the colour of the **whole line shifts from pink to black** as it settles, as if the accent colour drains away once the line is complete.
- Over the hold, the line **loses contrast toward grey** (black → #4A4A4A) before exiting. This "colour drain" works as a soft outro cue.

### A11. Letter cascade with gradient — "Build", "Faster" (14.25–16.5 s)
- Big heavy display words with a **diagonal gradient** (dark maroon top-left → red → magenta → violet bottom-right).
- Characters cascade in left to right. Each one fades from blur at 30% opacity, and the trailing letters are lighter and still blurred ("Faste" sharp while "r" is a ghost).
- Stagger ~50 ms, 500 ms per character.
- **Exit:** the whole word desaturates and blurs together.

### A12. Clean hold — "Get **started** now" (16.5–17.5 s)
- Standard word focus-in. "started" has a red → magenta gradient.
- Exit: the whole line blurs out and goes grey.

### A13. Typewriter with colour trail and auto-fit — "yoursite.com" (17.5–20.5 s)
- A **pink caret** (2 px bar, #E8329A) appears first and blinks once. It briefly doubles (`||`) for a frame, like a stutter blink.
- Characters are **typed one at a time** at ~70 ms per character.
- **Colour trail:** each new character arrives **hot pink** and then fades to near-black (#1A0A14) over ~300 ms. The last 2–4 typed characters therefore always glow pink while the rest are dark ("you**rsit**|").
- **Auto-fit scale:** the text starts **large** (2 characters fill a big size) and **scales down continuously** as characters are added, so the word block keeps a roughly constant visual width. "yo" is huge and "yoursite.com" is small.
- Text has a soft drop shadow (0 2px 6px rgba(0,0,0,.25)) that gives slight depth.
- The caret keeps blinking at ~500 ms on and 500 ms off after typing ends.
- **Final exit (~20.75 s):** the whole URL blurs out to an empty background, which holds for ~0.75 s before the end.

---

## 3. Video B — Dark cinematic set (effect catalogue)

There is a persistent frame chrome. The **scene number** (`#01` … `#10`, ~12 px, white) at top centre switches at the cut point of each scene. The **progress line** along the bottom (1 px, white at 60%) fills left to right linearly over the full 28.6 s. The **play dot** (white circle, 14 px) stays fixed on the right edge. The background glow pulses very slowly.

### B1. #01 "Motion Bear" — Horizontal blur slide (0.0–1.0 s)
- The text enters **from the right**. It travels about 300 px leftward with strong horizontal motion blur, then decelerates hard into sharp focus (expo-out, ~600 ms).
- Characters arrive with a slight stagger. The leading letters are sharp before the trailing "ar" is, so the word looks like it is skidding into place.
- **Hold:** a slow scale-down (1.0 → 0.96) and slight blur creeps in before the exit. It "breathes out".

### B2. #01 "Presents" — Gradient soft-focus (1.0–2.4 s)
- A smaller word in a white → lavender → violet gradient (left to right).
- The whole word blurs in at once with no stagger (~400 ms).
- Exit: a fade and blur down to a dark smudge.

### B3. #02 "Text / Animations" — Slit-scan / scanline reveal (2.4–5.0 s)
- **This is the signature effect.** "Text" is revealed **through a horizontal slit**. At first only a thin horizontal band of the glyphs is visible (a dash and a dot). The visible band then **expands vertically from the centre line** while the letters are still blurred. The look is like a CRT turning on, or a scanline unmasking the word.
- Then the second line, "Animations" (white → violet gradient), reveals the same way. It starts as a **thin sliver at its own baseline / x-height** with a broken, dashed look and expands upward into the full glyphs.
- Mechanics: `clip-path: inset(50% 0 50% 0)` → `inset(0 0 0 0)` over ~350 ms, with blur 8 px → 0. Line 2 starts ~250 ms after line 1.
- **Hold:** a two-line stack with tight leading (~0.85). The block **scales down** (≈1.0 → 0.7) smoothly over ~1.2 s, so it pulls back away from the viewer.
- **Exit:** the lines blur out one after another, bottom line first ("Animations" goes, then "Text").

### B4. #03 "Animate your text effortlessly" — Word slide-in with italic-skew exit (5.0–7.4 s)
- **Entrance:** words come in left to right, each from blur and a small rightward offset. The final word "effortlessly" enters **in italic and slides into upright**. It starts skewed (~-12°) and offset to the right, and the skew settles to 0 as it lands.
- **Exit (the distinctive part):** words leave **right to left**. Each word **skews into italic, drops down ~15 px, shrinks slightly and blurs out**. So "effortlessly" tilts and falls first, then "text", then "your", then "Animate". Mid-exit, the remaining words sit at descending heights like a staircase falling away.
- Exit stagger ~100 ms per word, ~350 ms per word, ease-in.

### B5. #04 "Save time, / boost your / workflow" — Phrase chain with depth (7.4–11.4 s)
- **One phrase replaces another in the same spot.** Each phrase blurs in from above (y −10 px), holds, and blurs out downward while the next one blurs in. They cross-dissolve through blur.
- "boost your" uses the lavender → violet gradient. Its exit is a **gradient-to-grey fade** where the colour desaturates as it blurs.
- "workflow" **starts small and grey and scales up** (≈0.7 → 1.25) while brightening to white. It moves toward the camera and becomes the hero word of the scene.
- **Exit:** "workflow" blurs heavily and drifts right as it fades, a push-through exit.

### B6. #05 "Supports any language." — Word-gap fill (11.4–13.4 s)
- "language." blurs in first, positioned on the right. Then "Supports" and "any" fill in from the left. The words arrive **out of reading order**, and the gaps between them close up as they settle.
- **Exit:** reverse reading order. "language." fades first and leaves "Supports any", then "Supports" alone, then nothing.

### B7. #06 "4K Resolution" — Character scatter-assemble (13.4–15.4 s)
- **Characters focus in in random order**, not left to right. First the scattered letters "K", "n", then "es", "o", then "4K", "Reso", "t", "n", then the gaps fill until the word is complete.
- Each character has its own blur → sharp ramp (~300 ms), and start times are randomised across a ~600 ms window. It looks like the word is coming into focus through digital noise.
- Letters keep their final positions throughout. Only visibility and blur change, with no movement.
- **Exit:** a **dissolve in reverse random order**. "Resolution" blurs to grey first, then "4K", and a few stray letters ("g", "s") from the next scene are already ghosting in.

### B8. #07 "No Plugins" — Scatter-assemble, then character drop-out (15.4–17.6 s)
- Entrance is the same random scatter as B7: "N o l g s" → "No lugins" → "No Plugins".
- **Exit:** characters drop out **right to left**. Each one **slides down ~10 px and blurs** ("No Plugi**ns**" → "No Plu**g**" → "No"). It looks like the letters are falling off the end of the word.

### B9. #08 "Easily" — Gradient character rise (17.6–19.0 s)
- Large word in a white → lavender → violet gradient (left to right).
- Characters rise from below in a left-to-right stagger (the A5 wave rise, but on dark). The trailing "ly" is still blurred and low while "Eas" is already sharp.
- **Hold:** the word **scales down** (1.0 → 0.75) and blurs slightly before the exit.

### B10. #08 "adjust duration" — Squeeze-expand (19.0–20.8 s)
- The phrase enters **horizontally compressed**: letter-spacing is very tight (about −20%) or `scaleX ≈ 0.75`, and it is blurred. It then **expands to normal width** while sharpening. The text appears to stretch open.
- **Exit:** a uniform blur-fade with a slight scale-up (push-through).

### B11. #09 "Video / Tutorial / Included" — Rapid word replacement (20.8–24.4 s)
- Single words replace each other in the centre. Each one blurs in and blurs out with a ~150 ms overlap.
- "Video" drifts right while exiting. "Tutorial" is in the violet gradient. "Included" is **large and blurred grey at first, then sharpens to white and scales down** to its resting size. It is the reverse of the A1 zoom-focus, done on a dark background.
- "Included" holds the longest (~1.8 s) with a slow continuous scale-down, then fades grey and blurs.

### B12. #10 "Thank you!" — Outro (24.4–28.6 s)
- "Th" appears as a heavy blur blob, then "Thank" sharpens, then "you!" focuses in (word stagger ~250 ms).
- A long hold (~2.5 s) with an almost imperceptible drift.
- **Exit:** words leave in reverse order: "you!" blurs first, then "Thank". The scene ends on the empty background with the glow, the progress line completes at 100%, and the video ends.

---

## 4. Effect taxonomy (reusable motion presets)

| # | Preset name (ours) | Split | Entrance | Exit | Seen in |
|---|---|---|---|---|---|
| 1 | `focus-zoom` | whole | scale 2.2→1, blur 25→0, grey→ink | motion-blur smear on X | A1, B11 ("Included") |
| 2 | `focus-cascade` | chars | blur+opacity per char, L→R, 40 ms stagger | group blur-fade | A2, A11 |
| 3 | `wave-rise` | chars | y +30→0, blur, opacity, 45 ms stagger | mask-up crop | A5, A6, B9 |
| 4 | `word-drop` | words | y +20→0 with blur, 120 ms stagger | collapse to blur | A3, A7 |
| 5 | `mask-up-exit` | whole | — | translateY −25 px inside a clip box + blur | A4, A6 |
| 6 | `colour-drain` | whole | accent colour → ink after landing | contrast fades to grey | A10, B5 |
| 7 | `typewriter-trail` | chars | 70 ms/char, new chars pink → ink, auto-fit scale-down, caret | blur-out | A13 |
| 8 | `skid-in` | whole/chars | x +300→0 with horizontal blur, expo-out | breathe-out (scale 0.96, blur) | B1 |
| 9 | `slit-reveal` | lines | clip inset 50%→0 from centre, blur 8→0, line stagger 250 ms | bottom-line-first blur | B3 |
| 10 | `italic-fall-exit` | words | skew −12°→0 slide-in | R→L: skew + drop 15 px + blur | B4 |
| 11 | `phrase-swap` | phrases | blur-in from y −10 | blur-out to y +10, cross-dissolve | B5, B11 |
| 12 | `scatter-assemble` | chars | random-order blur-in, no movement, 600 ms window | random/reverse dissolve | B7, B8 |
| 13 | `char-dropout-exit` | chars | — | R→L, y +10 and blur per char | B8 |
| 14 | `squeeze-expand` | whole | scaleX 0.75→1 (or tracking −20%→0) + blur | push-through blur | B10 |
| 15 | `reverse-stagger-exit` | words | — | words leave in reverse reading order | A8, B6, B12 |
| 16 | `breathe-hold` | whole | — (during hold) scale ±2–25% slowly, linear or sine | — | almost all |

---

## 5. Implementation notes (Remotion / our engine)

- **Blur cost:** CSS `filter: blur()` on many separate spans is expensive at 4K. Clamp it to integer px values, apply blur per word rather than per character where possible, and set `will-change: filter, transform, opacity`.
- **Gradient text that stays aligned while splitting:** to map a gradient across a *line* (A7) and not per character, give every character span the same `background-size` as the line width and set `background-position-x = -charOffsetX`. Then use `background-clip: text; color: transparent`.
- **Slit reveal (B3):** `clip-path: inset(${50 - 50*p}% 0 ${50 - 50*p}% 0)` on each line wrapper. Combine it with blur. For the dashed sliver look on line 2, start from a baseline-anchored inset (`inset(70% 0 20% 0)`) instead of the exact centre.
- **Scatter order (B7):** use a seeded shuffle (`random(seed + i)` in Remotion) so renders are deterministic.
- **Typewriter auto-fit (A13):** compute `fontSize = clamp(min, targetWidth / measuredWidth(typed), max)` per frame and interpolate with a spring (damping ~20) so the shrink is smooth rather than steppy.
- **Colour trail (A13):** for each character, `colour = mix(accent, ink, clamp((frame - charStart) / 9, 0, 1))`, which is about 300 ms at 30 fps.
- **Italic fall (B4):** `transform: translateY(${15*p}px) skewX(${-12*p}deg) scale(${1 - 0.05*p})`, plus `blur(${10*p}px)` and opacity `1 - p`. Order the words with a reverse stagger.
- **Background:** both looks rely on a slow, low-contrast animated background. A has a corner vignette tint plus grain. B has bottom and top radial cyan glows (#3A8BD0 at ~35%) that pulse ±10% over 4–6 s. Static backgrounds make the blur look flat.
- **Timing budget per card:** entrance 500–700 ms, hold 600–1500 ms, exit 300–450 ms, overlap 100–200 ms.

---

## 6. What makes it feel premium (do / don't)

**Do**
- Animate blur, opacity and a small transform together. Never use one of them alone.
- Use different motion ideas per scene, but keep the one shared focus-blur language.
- Overlap scenes so there is never a dead frame.
- Use stagger direction to tell the story: L→R to build, R→L or reverse order to leave.
- Keep accent colour to 1 word per line and put the gradient there.

**Don't**
- Don't use bounce, elastic or big overshoot. It breaks the lens feel.
- Don't use large travel distances (more than ~40 px), except the single B1 skid.
- Don't cut hard between lines.
- Don't use pure black (#000) or pure white (#FFF) backgrounds. Use tinted near-black or near-white with a glow or grain.
