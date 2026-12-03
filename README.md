# Back-Soon

A holding page for any site that is down for a security review and move to a new home. It shows the hostname the visitor came to, so the same page works for `ib.tools`, `stage.ib.tools` or any other name pointed at it.

It is one self-contained file, [`index.html`](index.html): no build step, no external requests, and it adapts to light and dark mode, small screens and reduced-motion settings.

## Host it on GitHub Pages

1. In the repository, open **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`, and save.
3. The page is served at `https://<owner>.github.io/Back-Soon/`.

To serve it on a real hostname, add it under **Custom domain** (one hostname per Pages site) and point the DNS records at GitHub Pages. For several hostnames, publish the same page from more than one Pages site, or from any host that can serve a static page for all of them. Remove the custom domain and restore the original DNS records when the site returns.

GitHub Pages cannot send an HTTP 503, so search engines see a normal page. The page carries `noindex` so it is not indexed.

## Change the wording

Edit the text in `index.html` (the heading, the paragraph under it and the `quips` list at the bottom).

## Host it on Cloudflare Pages

1. In the Cloudflare dashboard, open **Workers & Pages → Create → Pages → Connect to Git** and choose this repository.
2. Build settings: framework **None**, build command empty, output directory `/` (the repository root). Deploy.
3. Under the project's **Custom domains**, add each hostname (for example `ib.tools` and `stage.ib.tools`). If the domain's DNS is on Cloudflare the records are created for you; otherwise add the `CNAME` shown.
4. `functions/_middleware.js` makes every response an HTTP 503 with `Retry-After`, so uptime monitors and search engines treat it as a temporary outage. `_headers` adds a few response headers. Delete `functions/` to serve a plain 200 instead.
