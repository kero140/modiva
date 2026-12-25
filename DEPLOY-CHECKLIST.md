# Before anything goes live

Every item here is something that actually went wrong once, or would have. Nothing is promoted to production
until every line is ticked. "It looked fine" is not a tick.

## 1. The code is the code that is live

- [ ] `git status` is clean, and what you are deploying is a commit, not a working directory.
- [ ] The file list matches the previous deployment. Compare the new deployment's files against the last
      production one by name *and* by content-type. A missing image or script does not error: Pages serves the
      single-page-app fallback, so a missing `hero.jpg` comes back as `text/html` with status 200 and the page
      looks broken in a way that is easy to blame on something else. This is how four files went missing once.

## 2. Deploy to a preview, never straight to production

    CLOUDFLARE_API_TOKEN=$(cat /workspace/.cf_token2) CLOUDFLARE_ACCOUNT_ID=4b869bdd6facaa03026f652d568e1cc3 \
      npx wrangler@latest pages deploy /workspace/modiva-live --project-name=modiva --branch=preview

- [ ] Wait for propagation before testing. Asset propagation lags a deploy by seconds to about a minute. Testing
      too early is how a preview gets promoted with new files that still 404. Re-fetch the changed files and
      check the content-type, not just the status.

## 3. Test on the preview, in a real browser

- [ ] **Storefront**: the page renders, the product card shows its photo at the right size, no console errors.
- [ ] **Product sheet**: opens; the main photo, every colour swatch and every gallery photo load (check
      `naturalWidth > 0` for each, not just that the tag exists).
- [ ] **Cart**: add, change quantity, remove; the subtotal, shipping and total agree with the product price.
- [ ] **Order**: a full checkout as a guest. Fill name, phone, city, address, place the order, and see the
      confirmation with an order number. Then delete that test order from the console, and check the product's
      stock and the order counter are back where they should be.
- [ ] **Account panel**: opens, guest sign-in works, "my orders" lists the order just placed.
- [ ] **Admin**: open `/admin` and confirm the panel itself renders (sign-in screen or the panel), and that
      `/admin.js` comes back as JavaScript with a byte count near 101,381 - not as HTML. A missing admin file is
      served as the shop fallback with status 200, so a status check alone proves nothing. Then: staff login works,
      the orders list shows the new order, and a product can be edited and saved. The panel is a page nothing on
      the shop links to, so nothing else catches its disappearance: this step is the only thing that does.
- [ ] **Security headers**: `curl -I` shows the content-security-policy and strict-transport-security, and the
      browser console shows no security-policy violation. The policy must keep the four endpoints Analytics and
      Remote Config need in `connect-src` (`firebaseremoteconfig`, `firebaseinstallations`, `google-analytics`,
      `region1.google-analytics`) and `googletagmanager` in `script-src`. A policy that drops them fails silently:
      the page looks fine and no data arrives.
- [ ] **Flags**: `window.MODIVA_FLAGS` exists in the console after the page settles, and it reads `false` for
      `new_product_sheet` unless the rollout says otherwise. A missing object means rc.js did not run; a thrown
      error in the console means the flag loader is touching the shop's own Firebase app, which it must not.
- [ ] **Analytics privacy**: every hit must carry `npa=1` in its `g/collect` request (open the network tab and
      read one), and there must be no `uid`, email or phone in it. Then turn the switch on /privacy off, reload,
      and confirm there are **zero** requests to google-analytics.com or googletagmanager.com and that gtag is
      not even loaded. Setting `ga-disable-` without stopping the requests is a fail, not a pass.

## 4. Promote, then look again

    ... pages deploy /workspace/modiva-live --project-name=modiva --branch=main

- [ ] Repeat the storefront, product sheet and account checks on production itself.
- [ ] Record the deployment id you just replaced. That id, not "we can rebuild it", is the rollback.

## 5. After

- [ ] Check the error beacon at https://modiva-ops.kero140.workers.dev/e (key in /workspace/.ops_key) for new
      entries, and https://modiva-ops.kero140.workers.dev/health for the uptime check.

## Rollback

- Site: Cloudflare dashboard -> Pages -> modiva -> Deployments -> the previous deployment -> Rollback. Or redeploy
  the previous commit. Old deployments stay addressable at `<id>.modiva.pages.dev`.
- Database rules: the previous ruleset is kept in /workspace/modiva-rules/. Paste it in the Firestore console and
  Publish.
- Data: before any change to documents, export the affected documents to JSON first. /workspace/modiva-migrate/backup/
  holds the pre-migration copies of products/14, gal/14 and settings/site.
