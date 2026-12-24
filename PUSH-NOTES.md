# What this branch is, and what it deliberately leaves out

This branch is the store source only: the files needed to build and deploy modiva.pages.dev as a shop.
It is staged and waiting; nothing has been pushed anywhere.

Left out on purpose, pending two answers from Kiro:

- `admin.html` and `admin.js` - the admin panel. He asked on Dec 12 for the admin to live at a secret path, and
  whether admin source belongs in a public repository is his call. Until he answers, the panel stays live on the
  site (it is served from /admin) and out of this branch.
- the ops Worker (`modiva-ops`) - it lives in its own directory, not in this one, and is not part of the store
  source.

Consequences to keep in mind when this branch becomes the deploy source:

- A deploy made from this branch alone will NOT contain the admin panel, and /admin would fall back to the shop.
  Either the admin files are copied into the deploy directory before deploying, or the repo carries them. This is
  the same failure that took the admin down between Dec 14 and Dec 24: the panel is a page nothing on the shop
  links to, so nothing notices when it disappears.
- Whatever path the admin ends up on, it must be checked after every deploy by opening it, not by assuming it.
