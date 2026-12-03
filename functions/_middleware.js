// Cloudflare Pages Function: serve the holding page with an HTTP 503 and a Retry-After header, so monitors and search engines
// see a temporary outage instead of a normal page. Delete this folder to serve the page with a plain 200.
export async function onRequest(context) {
  const res = await context.next();
  const headers = new Headers(res.headers);
  headers.set("Retry-After", "3600");
  headers.set("Cache-Control", "no-store");
  return new Response(res.body, { status: 503, statusText: "Service Unavailable", headers });
}
