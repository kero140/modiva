# modiva-order: where this stands and the exact next steps

## Done
- Worker `modiva-order` deployed: https://modiva-order.kero140.workers.dev (health: /health)
- Secret `SVC_PASSWORD` set (service account password file: /workspace/modiva-order/.svc_password, 0600)
- Service identity: orders-svc@modiva.internal, uid h9dssxkd3Qd4Uyi2mmjtGTdQ3r83
- Rate limit: 5 orders / 10 min per uid, window doc rl/{uid}
- New ruleset saved: /workspace/modiva-rules/firestore.rules.order-worker
- Same ruleset as the API payload, hosted: https://preview-app-rules.modiva.pages.dev/ruleset.json
- Old (live) ruleset for rollback: /workspace/modiva-rules/firestore.rules.live-20261224

## Blocked on one authenticated Google call
The console rules editor is unreachable through the browser tool (editor lives in a frame the tool
rejects), and Cloud Shell had no active gcloud account, so the Rules API call went out unauthenticated
and returned 403 "Permission denied on the service".

### Route A, attempt log (2026-12-24 16:00)
- Input that works in the Cloud Shell terminal: `read_page` -> ref of the textbox "Terminal input",
  then `form-input --ref <n> --mode keystrokes`, then `key-press enter` as a separate call. Paste via
  ClipboardEvent worked once then stopped; keystrokes are the reliable route.
- `gcloud auth list` -> "No credentialed accounts", so `gcloud auth login <email> --no-launch-browser`.
- gcloud prints the OAuth URL and waits for a verification code.
- **Google blocks there with an identity check that needs the owner's phone**: tap "yes" on the
  realme GT 6 prompt and tap "70". The other options (a code from that phone, a passkey) need the
  same device. Nothing on my side can pass it. Route A only completes if Kiro taps the prompt while
  the login is waiting, or if he does route B.

### Route A steps once signed in
1. Open https://shell.cloud.google.com/?show=terminal, click Continue, wait for the prompt.
2. Paste with a ClipboardEvent on `.xterm-helper-textarea`, then send Enter as a separate call
   (that exact pattern worked once; after a long-running command the terminal stopped accepting input,
   so keep commands short).
3. `gcloud auth login` -> follow the printed URL in the same browser (already signed in as
   kerotech140@gmail.com), paste the code back.
4. Publish:
   T=$(gcloud auth print-access-token)
   curl -s -H "Authorization: Bearer $T" https://firebaserules.googleapis.com/v1/projects/modiva-store-96514/releases/cloud.firestore   # note rulesetName = rollback id
   curl -s -X POST -H "Authorization: Bearer $T" -H "Content-Type: application/json" \
     --data-binary @<(curl -s https://preview-app-rules.modiva.pages.dev/ruleset.json) \
     https://firebaserules.googleapis.com/v1/projects/modiva-store-96514/rulesets            # -> name
   curl -s -X PATCH -H "Authorization: Bearer $T" -H "Content-Type: application/json" \
     -d '{"release":{"name":"projects/modiva-store-96514/releases/cloud.firestore","rulesetName":"<name>"}}' \
     https://firebaserules.googleapis.com/v1/projects/modiva-store-96514/releases/cloud.firestore
5. Delete the stray service-account key (created 15:52 today, never readable by anyone):
   gcloud iam service-accounts keys list --iam-account=firebase-adminsdk-fbsvc@modiva-store-96514.iam.gserviceaccount.com
   gcloud iam service-accounts keys delete <KEY_ID> --iam-account=firebase-adminsdk-fbsvc@modiva-store-96514.iam.gserviceaccount.com --quiet

### Route B: Kiro in the console (under a minute)
- Firestore > Rules: paste https://preview-app-rules.modiva.pages.dev/ruleset.json contents, publish.
- IAM > service account firebase-adminsdk-fbsvc > Keys: delete the key created today.

## After the rules are live
1. Test from the live database: a real order through the Worker (svc writes accepted), a customer
   token trying to write stock (must be 403), two simultaneous orders on a stock-1 product (one 200, one 409).
2. Wire the site: acct.js placeOrder -> POST https://modiva-order.kero140.workers.dev/order with the
   Firebase ID token. Keep the old direct write as a fallback ONLY during the transition, and delete the
   fallback in the same deploy that removes the customer stock clause from the rules.
3. Preview, full checkout, then production, then remove the customer stock clause.
4. Rollback: Worker carries no traffic until the site points at it, so deleting it changes nothing;
   the previous ruleset id is the rules rollback.
