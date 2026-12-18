import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = await readFile(new URL("../src/index.js", import.meta.url), "utf8");
const { default: worker } = await import(`data:text/javascript,${encodeURIComponent(source)}`);
const html = await readFile(new URL("../public/index.html", import.meta.url), "utf8");

let rewritten;
globalThis.HTMLRewriter = class {
  on(selector, handler) {
    assert.equal(selector, "#new-home");
    this.handler = handler;
    return this;
  }
  transform(response) {
    rewritten = { hidden: true };
    this.handler.element({
      removeAttribute(name) { delete rewritten[name]; },
      setAttribute(name, value) { rewritten[name] = value; },
    });
    return response;
  }
};

async function fetchPage(host, destinations, method = "GET") {
  rewritten = undefined;
  return worker.fetch(new Request(`https://${host}/some/path?query=1`, { method }), {
    REDIRECT_URLS: destinations,
    ASSETS: {
      fetch(request) {
        assert.equal(new URL(request.url).pathname, "/");
        assert.equal(request.method, "GET");
        return new Response(html, { headers: {
          "Content-Type": "text/html",
          "ETag": '"asset"',
          "Last-Modified": "Wed, 01 Jan 2025 00:00:00 GMT",
        } });
      },
    },
  });
}

test("configured hostnames show their own new-home link while retaining outage headers", async () => {
  assert.match(html, /<a id="new-home"[^>]* hidden>/);
  const response = await fetchPage("example.com", {
    "example.com": "https://new.example.com/app?from=old&mode=1",
    "sub.example.com": "https://other.example.com/",
  });
  assert.deepEqual(rewritten, { href: "https://new.example.com/app?from=old&mode=1" });
  assert.equal(response.status, 503);
  assert.equal(response.headers.get("Retry-After"), "3600");
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.equal(response.headers.get("ETag"), null);
  assert.equal(response.headers.get("Last-Modified"), null);
  assert.match(await response.text(), /security check-up/);
});

test("unconfigured hostnames do not get a link and HEAD has no body", async () => {
  const response = await fetchPage("www.example.com", { "example.com": "https://new.example.com/" }, "HEAD");
  assert.equal(rewritten, undefined);
  assert.equal(response.status, 503);
  assert.equal(response.headers.get("ETag"), '"asset"');
  assert.equal(await response.text(), "");
});

test("invalid configuration is logged and never produces a link", async () => {
  const errors = [];
  const original = console.error;
  console.error = (...args) => errors.push(args);
  try {
    for (const destinations of [
      null,
      { "example.com": "javascript:alert(1)" },
      { "example.com": "https://user:password@new.example.com/" },
      { "example.com": "/relative" },
      { "example.com": 42 },
    ]) {
      await fetchPage("example.com", destinations);
      assert.equal(rewritten, undefined);
    }
    assert.equal(errors.length, 5);
  } finally {
    console.error = original;
  }
});
