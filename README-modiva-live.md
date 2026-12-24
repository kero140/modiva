# modiva-live — the code that is actually deployed at modiva.pages.dev

Pulled from the live site on 2026-12-24 (every file byte-identical to production,
verified by sha256). The GitHub repo kero140/modiva is a Nov 26 snapshot and is NOT
this code. Treat this directory as the source of truth until the repo is refreshed.

Change in this commit: acct.js placeOrder now writes the order, the order number and
the stock decrement in ONE Firestore transaction (was: order first, stock in a second
transaction with Math.max(0), which let two buyers take the last piece).

Deploy:  npx wrangler pages deploy /workspace/modiva-live --project-name=modiva --branch=main
Preview: same with --branch=preview  -> https://preview.modiva.pages.dev
Tests:   /workspace/modiva-test/sim.mjs  (node sim.mjs)

## Asset trap (2026-12-24, learned the hard way)
The site references files by bare name inside app.js template strings: im() appends '.jpg', and the
lookbook uses src="look.jpg", the hero falls back to 'hero.jpg'. A crawl that only follows src=/href=
misses them. hero.jpg, look.jpg, icons/icon-512.png and icons/maskable-512.png were dropped from the
first reconstruction and served HTML (the SPA fallback) for hours; the service worker cache hid it
from repeat visitors, and the error beacon is what caught it. Before any deploy, compare against the
previous deployment: https://<deployment-id>.modiva.pages.dev/<path> still serves the old files.

## Perf changes 2026-12-24
- search input debounced 150 ms (was: full grid rebuild per keystroke)
- cursor-magnet mousemove throttled to one per animation frame
- lookbook image lazy + decoding=async + hides itself if the file is missing
- hero and lookbook served as WebP (99 KB vs 197 KB, 33 KB vs 78 KB) through <picture>, JPEG kept as the fallback
