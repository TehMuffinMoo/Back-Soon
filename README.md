# Back-Soon

A holding page for `ib.tools` and `stage.ib.tools` while they are down for a security review and move to a new home.

It is one self-contained file, [`index.html`](index.html): no build step, no external requests, and it adapts to light and dark mode, small screens and reduced-motion settings.

## Host it on GitHub Pages

1. In the repository, open **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`, and save.
3. The page is served at `https://<owner>.github.io/Back-Soon/`.

To serve it on the real hostnames, add them under **Custom domain** (one hostname per Pages site) and point the DNS records at GitHub Pages. Remove the custom domain and restore the original DNS records when the tools return.

GitHub Pages cannot send an HTTP 503, so search engines see a normal page. The page carries `noindex` so it is not indexed.

## Change the wording

Edit the text in `index.html` (the heading, the paragraph under it and the `quips` list at the bottom).
