# Back-Soon

A holding page for a site undergoing a security review, or a notice that it has moved. The same Worker works for `example.com`, `sub.example.com` or any other name pointed at it.

The pages are self-contained HTML files in `public/`: no build step or external requests, and they adapt to light and dark mode and small screens.

## Host it on Cloudflare (Workers static assets)

The pages are in `public/`, and `src/index.js` selects one using the Cloudflare variables described below.

1. In the Cloudflare dashboard, open **Workers & Pages → Create → Import a repository** and choose this repository. Leave the build command empty and the deploy command as `npx wrangler deploy`.
2. Under the Worker's **Settings → Domains & Routes**, add each hostname as a **Custom domain** (for example `example.com` and `sub.example.com`). If the domain's DNS is on Cloudflare the records are created for you.
3. Configure the variables below under **Settings → Variables and Secrets**, then select **Deploy**.
4. `curl -I https://<hostname>` should show `503` and `retry-after` for the review page, or `200` for the moved page.

The Wrangler configuration keeps variables set in the dashboard when deploying. Dashboard changes may prompt Cloudflare to suggest updating the Wrangler configuration; `keep_vars` is enabled so the dashboard remains the source for these variables.

## Choose a page

Set the **text** variable `PAGE_MODE` to `moved` to show the "We've moved" page, or `review` for the security-review page. If it is unset, the review page is shown. This setting applies to all hostnames.

The review page returns HTTP 503 with `Retry-After`; the moved page returns HTTP 200 without it. An invalid `PAGE_MODE` is logged and shows the review page.

## Link to a new home

Set the **text** variable `REDIRECT_URLS` to a JSON object mapping each incoming hostname to its new URL. JSON-type variables are also supported:

```json
{
  "example.com": "https://new.example.com/",
  "sub.example.com": "https://new.example.com/app"
}
```

Hostnames are matched exactly, so configure `www.example.com` separately if needed. Destinations must be absolute HTTP or HTTPS URLs without credentials. Both pages show a link to the configured URL; visitors are not redirected automatically, and their original path and query are not appended. Hosts without a destination show no link; invalid configuration is logged. Leave the variable unset or use `{}` to disable all links.

## Change the wording

Edit the text in `public/index.html` for the review page or `public/moved.html` for the moved page.
