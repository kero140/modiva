# MODIVA: where everything stands

Written 2026-12-25 by the audit task agent, for whoever picks this up next.
Read this page first; it is the map. The code in this branch is the site source.

## What is live right now

- **Store:** https://modiva.pages.dev, Cloudflare Pages project `modiva`
  (account `4b869bdd6facaa03026f652d568e1cc3`), production deployment **847780f7**
  (2026-12-24 10:34 UTC), built from commit `4e014ac`.
- **Rollback for production:** the deployment before it, **6678a555**. In the
  Cloudflare dashboard: Pages > modiva > Deployments > that one > Rollback.
- Firestore rules live since 10:43 on 2026-12-24: subtotal recomputed from the
  lines, stock enforced with `getAfter`, order create validated. The ruleset
  from before that change is `firestore.rules.live-20261224` in this branch.
- `/admin` and `/admin.js` serve (11,930 B and 101,381 B). The admin page had
  been missing since the Dec 14 deploy; it was restored from deployment
  `291498b3`. Nothing on the shop links to it, so **open /admin after every
  deploy** - that is the only thing that catches it disappearing again.
- `/.well-known/assetlinks.json` is live: package `com.modiva.store`,
  fingerprint `18:EF:2B:2E:E7:32:8B:2B:4D:19:98:1A:E2:E3:05:44:E2:A8:1E:68:DB:69:D7:DF:43:79:DB:DE:B7:E7:A9:52`.

## Previews, and what is on each

| Preview | Latest deployment | What it carries | State |
|---|---|---|---|
| https://preview-coffee.modiva.pages.dev | 12888477 | live code + the coffee theme only (25th theme in `themes.js`) | production candidate, **waiting on Kiro's verdict** |
| https://preview-app-rules.modiva.pages.dev | 084bb73e | Analytics + Remote Config, the app rules (`ux.js`/`ux.css`), `/privacy`, monochrome icon, plus helper files `ruleset.json`, `okeys.txt`, `orules.txt` | tested, **not live**, waits on its own go-ahead |

Neither preview is production. Nothing from 2026-12-24 after 10:34 is live.

## Deployed but dark

- **`modiva-order` Worker**, https://modiva-order.kero140.workers.dev (version
  85e1929c). The server in front of order creation: verifies the caller's
  Firebase ID token, rate limits 5 orders / 10 min per account, recomputes
  prices and shipping from the database, decrements stock, writes the order,
  the counter and the rate-limit window in one atomic commit with `updateTime`
  preconditions. **It carries no traffic** and its writes are currently denied,
  because the rules that trust it are not published yet. See NEXT.md.
- The service identity it writes as: `orders-svc@modiva.internal`, uid
  `h9dssxkd3Qd4Uyi2mmjtGTdQ3r83`. Its password exists only as the Worker secret
  `SVC_PASSWORD` (and a 0600 file in the old workspace; regenerate rather than
  hunt for it).
- **A stray service-account key** for `firebase-adminsdk-fbsvc@` was generated
  in the Firebase console on 2026-12-24 and its download landed in an isolated
  browser profile nobody can read. It is inert but should be deleted:
  Google Cloud console > IAM > service accounts > that account > Keys.

## What waits on Kiro

1. **The coffee theme verdict**, plus one question that came with it: the header
   sits on the cream page colour with almost no separation from the hero. A
   hairline border or a slight tint fixes it; which one is his call.
2. **The admin path**: does the panel go back behind the secret path he asked
   for on Dec 12?
3. **The admin source in a public repo at all?** The repo is public. The
   storefront code is already visible to anyone who opens the shop; `admin.js`
   is not served, so publishing it would be a real exposure. It stays out until
   he answers.
4. **A minute in the Firebase console** to publish the ruleset and delete the
   stray key (see NEXT.md). This is the only thing blocking the order Worker.
5. The 23 remaining themes, which follow his verdict on the first.

## Where the credentials live (never in this repo)

- Cloudflare API token: `/workspace/.cf_token2` (expires 2026-12-31).
- Ops Worker run key: `/workspace/.ops_key`.
- Android signing key: `/workspace/modiva-app/keystore/modiva.keystore`; its
  password is in a 0600 file beside it and in the vault item
  "MODIVA Android signing key (keystore)". **Losing that key means the app can
  never be updated.**
- SSH key for pushing this repo: private half `/workspace/.ssh/modiva_push`,
  public half added to the kero140 GitHub account as `modiva-push-20261225`.
  (The workspace volume ignores `chmod`, so copy the key to `/tmp` with mode
  600 before using it.)
- TWA APK: `/workspace/modiva-app/modiva-1.0.0.apk` (versionCode 6, versionName
  1.0.0), source in `/workspace/modiva-app/source/`.

## The commits that matter

On this branch:

- `405c092` the pushed site source (57 files, no admin, no ops)

On the local `master` (workspace only, **not** on GitHub and not live):

| Commit | What |
|---|---|
| `4360081` | Analytics + Remote Config after-paint loader, flag off for everyone, CSP opened for the endpoints it needs |
| `5d50d88` | app rules batch 1: haptics, bars hiding on scroll, long-press menu, real connectivity, image states, iPhone keyboard, flying add-to-cart, collapsing sheet header, one-time tour |
| `f418758` | dark-mode circular reveal, monochrome icon |
| `c0f4ab6` | every analytics hit `npa=1`, an opt-out that stops the hits, `/privacy` and the footer link |
| `70a5d68` | the card grows into the product page and returns |
| `3de79c5` | success checkmark animates once per order |
| `b3ac4c2` | checklist gate: prove the opt-out by the absence of requests |

## Rules of engagement that were set and still apply

- Free tiers only. If something costs money, drop it and say so.
- The store must not break: preview, test, then production; keep the previous
  deployment as the rollback.
- Say what was actually checked, and never claim a test that did not happen.
  Two items stay unverified and are parked as such: the flying add-to-cart and
  the collapsing product header need a real touch gesture; upload compression
  needs a real phone photo through the admin.
- Do not use the Km gate login. It was never used and must not be.
