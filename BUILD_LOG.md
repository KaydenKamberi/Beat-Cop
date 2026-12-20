# Beat Cop — Build Log

Source of truth: `PRD.md`. Checks: `npm test` (unit, Node test runner) and `npm run e2e` (Playwright, 390×844, screenshots in `screenshots/cp-N/`).

## Checkpoint status

| # | Checkpoint | Status |
|---|---|---|
| 0 | Shell | ✅ done |

## Decisions

- **Hosting path.** All asset paths are relative, so the app runs from `https://kaydenkamberi.github.io/Beat-Cop/` (GitHub Pages, repo root, `main` branch). A `.nojekyll` file keeps Pages from processing files.
- **Pixel font.** Press Start 2P (SIL Open Font License) vendored in `fonts/` from the `@fontsource/press-start-2p` npm package. Body text uses the phone's system font for readability.
- **ZXing.** `@zxing/library` 0.21.3 UMD build vendored as `vendor/zxing.min.js` (fetched from the npm registry; unpkg was not reachable from the build machine).
- **ES modules, no build step.** The browser loads `js/app.js` as a module; the same pure logic modules are imported by the Node unit tests.
- **Test date override.** `?today=YYYY-MM-DD` in the URL makes the app pretend it is that date. Used by the headless tests; harmless for normal use.

## Open problems

- None yet.
