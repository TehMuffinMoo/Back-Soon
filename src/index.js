// Serves the holding page for every request, as an HTTP 503 with Retry-After, so uptime monitors and search engines see a
// temporary outage rather than a normal page. To serve a plain 200, delete this file and the "main" and "run_worker_first"
// lines in wrangler.jsonc.
export default {
  async fetch(request, env) {
    const page = await env.ASSETS.fetch(new Request(new URL("/", request.url), { method: "GET" }));
    const headers = new Headers(page.headers);
    headers.set("Retry-After", "3600");
    headers.set("Cache-Control", "no-store");
    return new Response(request.method === "HEAD" ? null : page.body, { status: 503, statusText: "Service Unavailable", headers });
  },
};
