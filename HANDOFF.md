# Handoff — the ten-point fix work (2026-12-24, ~05:10 EET)

## Done and live
- acct.js placeOrder: order + counter + stock decrement in ONE Firestore transaction.
  Deployed to production (deployment d6a8608c). Previous production: 196b7902 (rollback in Pages UI).
- Verified: simulation (../modiva-test/sim.mjs), live concurrency against real Firestore+rules
  (stock 1 -> two creates both 200 = old bug; two transactions -> one accepted), and a real
  order through the checkout form (#1003, deleted afterwards).
- Cleanup: test orders deleted (orders collection empty), T-shirt stock field removed,
  temporary Cloudflare token deleted. Leftover: counters/orders n = 1003 (should be 1002).

## Deploy
npx wrangler pages deploy /workspace/modiva-live --project-name=modiva --branch=main
(needs a Pages:Edit API token in CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID=4b869bdd6facaa03026f652d568e1cc3)

## Next, in order
1. Push this directory to GitHub kero140/modiva. The repo is a Nov 26 snapshot; the live code
   was never committed. Until that is done there is no real version history for the store.
2. Error tracking: window.onerror/unhandledrejection -> small Pages Function (/e) that logs, or
   Sentry free tier. No third-party script is loaded today.
3. Backups: weekly export of products/orders/settings/firstClaims to JSON. Needs owner auth
   (anonymous reads of orders are 403 by design).
4. Quota watch: cron Worker that reads Firestore every 15 min and messages Kiro in the app chat
   when the store fails to load.
5. Rules hardening (needs its own test): bind the stock write to an order create in the same
   commit via getAfter(), so a signed-in user can no longer zero a product's stock alone.

## Not possible without source
- KERO LINK login throttle: worker source not on GitHub (404) and the Dec 22 build's workspace is gone.
- Gift-site gate throttle: Pages Function source not in the deployed files.

## Known traps
- Firebase rules: signed-in users may update products with only stock/stk changed. That is why
  the client transaction works; do not "lock down" products without also changing the client.
- The checkout caches products for 5 minutes; a stale price makes the order fail the rules'
  price check with a generic error. Not fixed.
- Order numbers come from counters/orders, incremented inside the transaction now.
