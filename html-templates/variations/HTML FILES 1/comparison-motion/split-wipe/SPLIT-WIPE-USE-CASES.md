# Split Wipe: use cases for a narrated comparison

There is one variant, Split Wipe (`../v1-split-wipe.html`), and 12 ways to use it. This brief explains:

- what a viewer needs from a comparison
- how Split Wipe gives it to them, point by point and at the end

Every use case is a ready page: `sw-01 … sw-12`. The gallery is `split-uses.html`.

---

## 1. How Split Wipe tells a comparison (never changes)

- **Two sides:** one fixed divider splits the frame. Each side has its **own soft colour** (purple and teal by default; editable). Each side's background stays tinted all the time and deepens while that side is being spoken. Neither side looks like "the answer" by colour alone.
- **One point at a time, as the voice-over speaks:**
  - the left point wipes out of the divider and is focused
  - then the right point answers it, and the focus crosses over
  - earlier rows step back
- **The divider never moves.** Nothing re-lays out once placed.
- **An ending:** what comes back at the end depends on what the viewer should take away (§3).

## 2. What viewers expect from a comparison

| Viewer need | What they think | What Split Wipe does |
|-------------|-----------------|----------------------|
| **Fairness** | "Don't sell me one side." | Equal colours, one point each in turn, the whole picture at the end. |
| **Memory** | "Too many points. Which ones matter?" | **Key points:** a star on the divider, and only those rows stay bright at the end. |
| **Trade-off** | "Each has a strength. What is it?" | **Best of each side:** one card per side gets a "★ Best of …" ribbon at the end. |
| **Certainty** | "Which statement is actually true?" | **Right / wrong:** ✓ on the correct point, ✕ on the other, landing after both are heard. |
| **Score-keeping** | "Who wins this round?" | ✓ per row (it can change sides); the scorecard counts points won. |
| **Fair weighting** | "Not every point matters equally." | **Scores and weights:** each card shows its score; the ending shows weighted scores out of 10 and who comes out ahead. |
| **Direction** | "So what should I do?" | **Verdict card:** the recommended side plus one sentence, written or worked out from the scores. |

## 3. Settings

| Setting | Where | Effect |
|---------|-------|--------|
| Row 1 | Left / right fields | The two side names (chips at the top of each side). |
| Rows 2–6 | Left / right fields | One point each, ≤ 26 characters. |
| **Judgement** (per row, optional) | Third field on each row | Any of these, in any order: `6 / 9` (scores out of 10) · `weight 3` (importance, default 1) · `key` (main point) · `right A` / `right B` (that side is correct; the other gets ✕) · `best A` / `best B` (the strongest point of that side). |
| **End with** | Ending and colours | **Recap:** every row back; if any rows are `key`, only they stay lit. **Best of each side:** the crowned cards, the rest dimmed. **Weighted scorecard:** mirrored score bars from the divider, plus a "… comes out ahead · 8.3 vs 4" chip. **Verdict card.** |
| Verdict line | Verdict | The sentence on the verdict card. Leave it empty to have it worked out from the scores ("Automated is the better choice here"). |
| Side colours | Ending and colours | A theme token or a custom colour per side. Text on a coloured chip flips dark or light to stay readable. |

**How the result is worked out:**

- **With scores:** the weighted average out of 10, so a weight-3 row counts three times.
- **With ✓ only:** weighted points won.
- **Close totals:** within 0.05 of each other, the result reads "Even".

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
| Scorecard | Rows recede to 80%; the bars grow over 1 s; the winner chip lands at 1.6 s, and the winning side's chip fills | 4 s |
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

- `split-uses.cjs`: the 12 use cases (data, ending, judgements, guide text, feel / expect).
- `make-split-pages.cjs`: run `node make-split-pages.cjs` to rebuild `sw-01 … sw-12` and `split-uses.html`.
- **Saved data:** every page saves its own edits (key `comparison-split-<id>-v1`). The main `v1-split-wipe.html` keeps its own data and now has the "End with" option and the judgement field too.
