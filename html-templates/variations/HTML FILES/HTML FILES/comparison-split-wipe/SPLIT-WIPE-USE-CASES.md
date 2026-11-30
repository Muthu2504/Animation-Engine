# Split Wipe: use cases for a narrated comparison

This folder is a **copy** of the original **01 · Split Wipe** (`../comparison-motion/v1-split-wipe.html`), which stays untouched. It has the same look and 12 ways to use it. This brief explains:

- what a viewer needs from a comparison
- how Split Wipe gives it to them, point by point and at the end

- **Main editable page:** `split-wipe.html`
- **Use cases:** `sw-01 … sw-12`
- **Gallery:** `index.html`

---

## 1. How Split Wipe tells a comparison

**Kept from the original layout:**

- two side panes
- the line with its ⟷ handle
- rows
- icons on the line
- side names at the top

**Changed for a narrated video:**

| Before (original) | Now |
|-------------------|-----|
| The line kept nudging to and fro on every row | It **sweeps in once, with no overshoot, and stays still**. The handle fades once the line has settled. |
| The right side was blue with a glow, so it read as the "main" answer | **Each side has its own flat, light wash** (purple and teal by default; editable). The spoken side's name brightens a little; nothing moves under it. |
| Both points of a row arrived together | **One point at a time:** the left card fades in with its text already on it, gliding a few pixels outward from the line, then the right card answers it. Earlier rows soften their text, but their ✓ / ✕ stay at full strength. |
| Glows, halos, coloured rings, zoom, wide-spaced capitals | **Quiet by default, one signal at a time:** flat cards with a hairline. The spoken card gets a slim bar in its side colour and a slightly stronger edge. There is no zoom and no glow. |

**Type, one family:**

| Element | Size and weight |
|---------|-----------------|
| Points | 30 / 500 |
| Side names | 26 / 600, sentence case |
| In-card labels and scores | 20 / 600 |
| Small labels | 18–20 / 500 |
| Ending sentence | 34 / 500, the side's name at 600 in its colour |
| Totals | 60 / 600 (one number per side at most) |

**Endings summarise; they never repeat what is already on screen:**

| Ending | What it shows |
|--------|---------------|
| Points won | The losing points fade away, and each side's won points slide up into one list ("Electric · won 3"), then one sentence: "Electric wins 3 of 5 points". No bars, no chip. |
| Weighted score | One total under each column, the higher one in its side colour, then one sentence: "Automated comes out ahead". |
| Verdict | A small "Verdict" label and one plain sentence. |
| Right / wrong (any ending except points won) | Each side reorders itself: its ✓ points slide to the top and its ✕ points settle below. The icons on the line fade, since rows no longer pair up across it. |
| Key points / best of each | Only those rows stay; the rest fade. A key point is a solid dark icon on the line. The best card shows a small tinted "★ Best point" label inside it and keeps its side bar. |

## 2. What viewers expect from a comparison

| Viewer need | What they think | What Split Wipe does |
|-------------|-----------------|----------------------|
| **Fairness** | "Don't sell me one side." | Equal colours, one point each in turn, the whole picture at the end. |
| **Memory** | "Too many points. Which ones matter?" | **Key points:** a solid dark icon on the line, and only those rows stay at the end. |
| **Trade-off** | "Each has a strength. What is it?" | **Best of each side:** one card per side gets a "★ Best point" label inside it and keeps its side bar; the rest fade. |
| **Certainty** | "Which statement is actually true?" | **Right / wrong:** a green ✓ badge on the correct point and a red ✕ badge on the other (round, softly tinted), landing after both are heard. |
| **Score-keeping** | "Who wins this round?" | ✓ per row (it can change sides); at the end each side's won points gather into one list and one sentence gives the count. |
| **Fair weighting** | "Not every point matters equally." | **Scores and weights:** each card shows its score as a colour-coded chip (8–10 green, 5–7 amber, 0–4 red); the ending shows one weighted total per side and one sentence. |
| **Direction** | "So what should I do?" | **Verdict card:** the recommended side plus one sentence, written or worked out from the scores. |

## 3. Settings

| Setting | Where | Effect |
|---------|-------|--------|
| Row 1 | Left / right fields | The two side names (at the top of each side). |
| Rows 2–6 | Left / right fields | One point each, ≤ 26 characters. |
| **Judgement** (per row, optional) | Third field on each row | Any of these, in any order: `6 / 9` (scores out of 10) · `weight 3` (importance, default 1) · `key` (main point) · `right A` / `right B` (that side is correct; the other gets ✕) · `best A` / `best B` (the strongest point of that side). |
| **End with** | Ending and colours | **Everything, step by step:** ✓ on top → totals → verdict (see 4a). **Recap:** every row back; if any rows are `key`, only they stay lit. **Best of each side:** the crowned cards, the rest dimmed. **Score:** with scores, one weighted total per side plus one sentence; with ✓ only, the won points gather into one list per side plus "… wins 3 of 5 points". **Verdict:** a plain line. |
| Verdict line | Verdict | The sentence on the verdict card. Leave it empty to have it worked out from the scores ("Automated is the better choice here"). |
| Side colours | Ending and colours | A theme token or a custom colour per side (pane wash, spoken bar, underline, winning number). |

**How the result is worked out:**

- **With scores:** the weighted average out of 10, so a weight-3 row counts three times.
- **With ✓ only:** weighted points won.
- **Close totals:** within 0.05 of each other, the result reads "Even".

## 4a. All in one: every takeaway in one scene (`sw-00-all-in-one.html`)

One Split Wipe that shows most of the use cases together, revealed one layer at a time so the viewer is never asked to read everything at once.

**Example:** petrol car vs electric car, 5 points, each with a score, a weight, ✓ / ✕, 2 key points and the best point of each side.

| Step | What the viewer sees | The use case it covers |
|------|----------------------|------------------------|
| Narration (row by row) | The left point, then the right point. Each has a colour-coded score; ✓ / ✕ land when the row ends. The key rows have a dark icon, and each side's best point has a "★ Best point" label. | Fair comparison, key points, best of each side, right / wrong, scores |
| Ending step 1 | Each side reorders: ✓ points on top, ✕ below. Cards fade out and back in at their new place, so nothing crosses. | Who wins where |
| Ending step 2 | One weighted total under each side (6.5 vs 6.3) and one line: "Petrol car comes out ahead · weighted by how much each point matters". | Weightage, end result |
| Ending step 3 | That line gives way to the verdict in the same spot: "Electric if you drive 40+ km a day; otherwise petrol". | Verdict |

**How to set it up:**

- Set **End with: Everything, step by step**.
- Fill the judgement field on each row, for example `3 / 9 · weight 3 · key · right B · best B`.
- Write the verdict line.

**Notes:**

- Without scores, step 2 is skipped. Without ✓ / ✕, step 1 is skipped.
- The steps add about 7.6 s to the scene.

## 4. The 12 use cases

| # | Category | Use case | The viewer feels | The viewer expects | Setup |
|---|----------|----------|------------------|--------------------|-------|
| 01 | Personal finance | **Two good options, fairly** | Undecided; distrusts bias | Equal sides, everything back at the end | No judgement · recap |
| 02 | Insurance | **What matters most** | Overloaded by 5 points | Only the 2 deciding rows stay lit | `key` on 2 rows · recap |
| 03 | Education | **The best of each side** | Accepts a trade-off | One crowned strength per side | `best A`, `best B` · best |
| 04 | Health | **Myth vs fact** | Wants certainty | ✓ on every fact, ✕ on every myth | `right B` on all · recap |
| 05 | Automobiles | **Who wins each point** | Keeping score | A ✓ per round, then the tally | `right A/B` per row · scorecard |
| 06 | Business tools | **Weighted scorecard** | Wants a defensible decision | Scores, weights, a weighted result | `3 / 9 · weight 3` … · scorecard |
| 07 | Tax | **The verdict** | Wants to be told what to do | Scored points, then a clear recommendation | scores + weights · verdict |
| 08 | Health · lifestyle | **An everyday choice** | Recognises their own habit | Gentle key points, advice-like verdict | `key · right A` · verdict |
| 09 | Software · SaaS | **Free vs paid plan** | Value-seeking | The deciding feature, price included, the gap | key + scores + weights · scorecard |
| 10 | Careers | **It depends on you** | Wants to see themselves | Who each side is for | `best A`, `best B` · best |
| 11 | Construction | **Specification decision** | Professional caution | Measurable criteria, a conditional pick | scores + weights · verdict |
| 12 | Investing | **Safety vs growth** | Afraid of losing money | The risk row unmissable, a verdict by horizon | `key · right A/B` · verdict |

## 5. Timing (30 fps; one beat ≈ 0.72 × the pace beat)

**Per row:**
1. The left point wipes in and is focused for one beat.
2. The right point does the same.
3. The score shows with each point. ✓ / ✕ pop 0.5 s after the right point starts, once both sides are heard.

**Ending** (starts 0.2 s after the last row):

| Ending | What happens | Extra time |
|--------|--------------|------------|
| Recap | Rows come back (key rows only, if any) | 0 s |
| Best | Rows dim; the two crowns land 0.35 s apart | 3 s |
| Score | With scores: the totals count up over 0.9 s and the sentence lands at 1.3 s. With ✓ only: the losers fade, the winners slide up over 0.9 s, the count joins each name, and the sentence lands at 1.2 s | 4 s |
| Verdict | Rows recede; the card rises and its sentence wipes in | 3.6 s |

## 6. Narration patterns

| Ending | Pattern |
|--------|---------|
| Recap | "On one hand… on the other…", then "here is the whole picture" (or "remember these two"). |
| Best | "If you remember one thing about each: the laptop's keyboard, the tablet's handwriting." |
| ✓ / ✕ | "You may have heard [myth]. In fact, [fact]." The marks land as the row ends. |
| Scorecard | Before it: "weighted by what matters most: speed and accuracy count three times". |
| Verdict | One sentence with its condition: "Pick the new regime unless your deductions top ₹3.75 L." |

## 7. Don'ts

- **Don't** colour one side as the winner by default. Colour shows *which side*; ✓ / ✕, scores and the verdict show *which is better*, and only when the story needs it.
- **Don't** mark every row `key` or `best`. Then nothing stands out.
- **Don't** use scores you can't justify. Say where they come from.
- **Don't** write a verdict that contradicts the points shown.
- **Don't** use more than 5 points or text over 26 characters.

## 8. Files

- `split-fx.js` / `split-fx.css`: the Split Wipe copy (motion, judgement, endings).
- `split-uses.cjs`: the 12 use cases (data, ending, judgements, guide text, feel / expect).
- `make-pages.cjs`: run `node make-pages.cjs` to rebuild `split-wipe.html`, `sw-01 … sw-12` and `index.html`.
- `shell/`: this copy's own player files (editor, themes, motion kit), so the original folders are never changed.
- **Saved data:** every page saves its own edits (key `comparison-split-wipe-copy-…`), separately from the original.
