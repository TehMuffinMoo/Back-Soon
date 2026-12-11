# Back-Soon

A holding page for any site that is down for a security review and move to a new home. It shows the hostname the visitor came to, so the same page works for `example.com`, `sub.example.com` or any other name pointed at it.

It is one self-contained file, [`public/index.html`](public/index.html): no build step, no external requests, and it adapts to light and dark mode, small screens and reduced-motion settings.

## Host it on Cloudflare (Workers static assets)

The page is in `public/`, and `src/index.js` serves it with an HTTP 503 and `Retry-After`, configured by `wrangler.jsonc`.

1. In the Cloudflare dashboard, open **Workers & Pages → Create → Import a repository** and choose this repository. Leave the build command empty and the deploy command as `npx wrangler deploy`.
2. Under the Worker's **Settings → Domains & Routes**, add each hostname as a **Custom domain** (for example `example.com` and `sub.example.com`). If the domain's DNS is on Cloudflare the records are created for you.
3. `curl -I https://<hostname>` should show `503` and `retry-after`.

To serve a plain 200 instead, delete `src/` and the `main` and `run_worker_first` lines in `wrangler.jsonc`.

## Change the wording

Edit the text in `public/index.html` (the heading, the paragraph under it and the `quips` list at the bottom).
