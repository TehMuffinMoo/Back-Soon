export default {
  async fetch(request, env) {
    const mode = env.PAGE_MODE;
    if (mode !== undefined && mode !== "review" && mode !== "moved") {
      console.error("PAGE_MODE must be 'review' or 'moved'; serving the review page");
    }
    const moved = mode === "moved";
    let page = await env.ASSETS.fetch(new Request(new URL(moved ? "/moved" : "/", request.url), { method: "GET" }));
    if (!page.ok) {
      console.error(`Could not load the ${moved ? "moved" : "review"} page: ${page.status}`);
      return new Response(request.method === "HEAD" ? null : "Unable to load the page", {
        status: 500,
        headers: { "Cache-Control": "no-store" },
      });
    }

    let destinations = env.REDIRECT_URLS;
    if (typeof destinations === "string") {
      try {
        destinations = JSON.parse(destinations);
      } catch (error) {
        console.error("REDIRECT_URLS must contain valid JSON:", error);
        destinations = undefined;
      }
    }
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
    if (moved) headers.delete("Retry-After");
    else headers.set("Retry-After", "3600");
    headers.set("Cache-Control", "no-store");
    return new Response(request.method === "HEAD" ? null : page.body, {
      status: moved ? 200 : 503,
      statusText: moved ? "OK" : "Service Unavailable",
      headers,
    });
  },
};
