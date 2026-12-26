# Deploying the MODIVA site

- Cloudflare Pages project `modiva`; production branch is `main`. A deploy replaces the whole deployment, so the bundle has to contain every live file (`admin.html` and `admin.js` live only on Cloudflare).
- `_headers` sets the security headers for every response, and the CSP must allow what `index.html` relies on. The page sets `<base href="/">`, so the policy needs `base-uri 'self'`. With `base-uri 'none'` the base tag is blocked, relative assets then resolve under the current path (`/p/14` asks for `/p/style.css`), Cloudflare answers those with the SPA HTML, and the page renders blank.
- After any change to headers or routing, check it in a browser profile that has never loaded the site (no cache, no service worker) on a product link such as `/p/14`, not only on `/`.
