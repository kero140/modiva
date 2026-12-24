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
