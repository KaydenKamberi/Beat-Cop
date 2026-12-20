# Beat Cop

A detective-noir pixel-art workout app for Sheriff Explorer academy prep. Plain HTML/CSS/JS, no build step, installable PWA, all data in `localStorage`.

- Live: https://kaydenkamberi.github.io/Beat-Cop/ (GitHub Pages from `main`, root)
- Spec: `PRD.md` · Build notes and decisions: `BUILD_LOG.md` · Phone checklist: `TEST_GUIDE.md`

## Run locally
```bash
npm run serve        # http://127.0.0.1:8080/
npm test             # unit tests (node --test)
npm run e2e          # headless browser tests at 390x844, screenshots in screenshots/cp-N/
```
After adding or changing app files, run `node tools/update-sw.mjs` so the offline cache includes them.

## Layout
- `js/logic/` — pure rules (dates, schedule, workouts/progression, streak, ranks, food) shared by the app and the unit tests
- `js/ui/` — screens · `js/art/` — all pixel art drawn in code (palette in `js/art/palette.js`)
- `data/foods.json` — built-in food list · `vendor/zxing.min.js` — barcode library · `fonts/` — Press Start 2P
