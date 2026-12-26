# Presentations

Static GitHub Pages site for public presentation decks.

- Index: <https://j2h4u.github.io/presentations/>
- 2026-07-01 deck: <https://j2h4u.github.io/presentations/20260701/>

## Structure

- `index.html` is the public index page.
- `YYYYMMDD/index.html` contains a standalone presentation deck.
- `YYYYMMDD/YYYYMMDD.pdf` is the same deck as a PDF. It is generated, do not edit it by hand.

## PDF

The `PDF` workflow (`.github/workflows/pdf.yml`) does not run on push. Start it by hand
(Actions → PDF → Run workflow), or wait for the nightly run, which exits at once if no deck changed since
the last build. It opens each `YYYYMMDD/index.html` in Chromium, prints one page per slide and commits changed PDFs
back to `main`. New `YYYYMMDD` folders are picked up automatically.

- A deck must keep its slides as direct children of `#deck` and mark the current one with the class `on`.
- The index card is still added by hand. Copy an existing `<div class="talk">` block and change
  the folder name in both links (deck and PDF).
- `.github/pdf/built` holds the fingerprint of the sources the current PDFs were built from.
- GitHub turns the nightly run off after 60 days without activity in the repository.
  The button on the same Actions page turns it back on.
- To build locally: `cd .github/pdf && npm ci && npx playwright install chromium && npm run build`.

## Analytics

Pages include GoatCounter analytics.

- Dashboard: <https://j2h4u.goatcounter.com/>
- Tracking endpoint: `https://j2h4u.goatcounter.com/count`

When adding a new HTML page, include the GoatCounter snippet before `</body>`:

```html
<script data-goatcounter="https://j2h4u.goatcounter.com/count"
        async src="//gc.zgo.at/count.js"></script>
```
