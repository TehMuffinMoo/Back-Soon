// Serves the holding page for every request, as an HTTP 503 with Retry-After, so uptime monitors and search engines see a
// temporary outage rather than a normal page. To serve a plain 200, delete this file and the "main" and "run_worker_first"
// lines in wrangler.jsonc.
export default {
  async fetch(request, env) {
    let page = await env.ASSETS.fetch(new Request(new URL("/", request.url), { method: "GET" }));
    const destinations = env.REDIRECT_URLS;
    const hostname = new URL(request.url).hostname;
    let rewritten = false;

    if (destinations !== undefined) {
      if (!destinations || typeof destinations !== "object" || Array.isArray(destinations)) {
        console.error("REDIRECT_URLS must be an object mapping hostnames to URLs");
      } else if (Object.prototype.hasOwnProperty.call(destinations, hostname)) {
        let destination;
        try {
          if (typeof destinations[hostname] !== "string") throw new TypeError("URL must be a string");
          const url = new URL(destinations[hostname]);
          if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
            throw new TypeError("URL must be an HTTP(S) URL without credentials");
          }
          destination = url;
        } catch (error) {
          console.error(`Invalid REDIRECT_URLS destination for ${hostname}:`, error);
        }

        if (destination) {
          page = new HTMLRewriter().on("#new-home", {
            element(element) {
              element.removeAttribute("hidden");
              element.setAttribute("href", destination.href);
            },
          }).transform(page);
          rewritten = true;
        }
      }
    }

    const headers = new Headers(page.headers);
    if (rewritten) {
      headers.delete("ETag");
      headers.delete("Last-Modified");
    }
    headers.set("Retry-After", "3600");
    headers.set("Cache-Control", "no-store");
    return new Response(request.method === "HEAD" ? null : page.body, { status: 503, statusText: "Service Unavailable", headers });
  },
};
