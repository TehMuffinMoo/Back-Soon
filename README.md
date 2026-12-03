# Back-Soon

A holding page for any site that is down for a security review and move to a new home. It shows the hostname the visitor came to, so the same page works for `ib.tools`, `stage.ib.tools` or any other name pointed at it.

It is one self-contained file, [`public/index.html`](public/index.html): no build step, no external requests, and it adapts to light and dark mode, small screens and reduced-motion settings.

## Host it on GitHub Pages

Pages serves the repository root, so use a Pages workflow, or copy `public/index.html` to the root, for this option.

1. In the repository, open **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`, and save.
3. The page is served at `https://<owner>.github.io/Back-Soon/`.

To serve it on a real hostname, add it under **Custom domain** (one hostname per Pages site) and point the DNS records at GitHub Pages. For several hostnames, publish the same page from more than one Pages site, or from any host that can serve a static page for all of them. Remove the custom domain and restore the original DNS records when the site returns.

GitHub Pages cannot send an HTTP 503, so search engines see a normal page. The page carries `noindex` so it is not indexed.

## Change the wording

Edit the text in `public/index.html` (the heading, the paragraph under it and the `quips` list at the bottom).

## Host it on Cloudflare (Workers static assets)

The page is in `public/`, and `src/index.js` serves it with an HTTP 503 and `Retry-After`, configured by `wrangler.jsonc`.

1. In the Cloudflare dashboard, open **Workers & Pages → Create → Import a repository** and choose this repository. Leave the build command empty and the deploy command as `npx wrangler deploy`.
2. Under the Worker's **Settings → Domains & Routes**, add each hostname as a **Custom domain** (for example `ib.tools` and `stage.ib.tools`). If the domain's DNS is on Cloudflare the records are created for you.
3. `curl -I https://<hostname>` should show `503` and `retry-after`.

To serve a plain 200 instead, delete `src/` and the `main` and `run_worker_first` lines in `wrangler.jsonc`.
