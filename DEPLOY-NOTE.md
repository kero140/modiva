# Coffee theme: the production deploy, ready to run

## What ships
Only the theme. Built from the commit that is live today (4e014ac, deployment 847780f7) plus the
one-line themes.js change that adds `25-coffee` to MODIVA_THEMES (24 -> 25 themes).
No rc.js, no ux.js, no measurementId, no privacy page. Verified by listing the tree, not assumed.

## Where it is
- Tree: /workspace/modiva-coffee
- Preview: https://preview-coffee.modiva.pages.dev (deployment 12888477)

## Deploy (production)
    cd /workspace/modiva-coffee
    export CLOUDFLARE_API_TOKEN=$(cat /workspace/.cf_token2) \
           CLOUDFLARE_ACCOUNT_ID=4b869bdd6facaa03026f652d568e1cc3
    npx --yes wrangler@latest pages deploy . --project-name=modiva --branch=main --commit-dirty=true

## After it goes live (from DEPLOY-CHECKLIST.md)
1. `/admin` renders (it is a page nothing on the shop links to; check it by hand every deploy).
2. Storefront, product sheet, cart, account panel.
3. `curl -I https://modiva.pages.dev` still shows the CSP and HSTS.
4. Record the deployment id you replaced.

## Rollback
Cloudflare > Pages > modiva > Deployments > the previous one > Rollback.
The deployment live before this change is **847780f7** (2026-12-24 10:34 UTC).
Nothing in this deploy touches Firestore, the rules, the Worker or the app.

## The open question that came with it
The header sits on the cream page colour and has almost no separation from the hero.
That is the one thing to look at in the screenshots; the fix is a hairline border or a very slight
tint on the header, and it is a two-line change once he says which he prefers.
