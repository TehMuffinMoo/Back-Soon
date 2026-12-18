import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = await readFile(new URL("../src/index.js", import.meta.url), "utf8");
const { default: worker } = await import(`data:text/javascript,${encodeURIComponent(source)}`);
const reviewHtml = await readFile(new URL("../public/index.html", import.meta.url), "utf8");
const movedHtml = await readFile(new URL("../public/moved.html", import.meta.url), "utf8");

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

async function fetchPage(host, destinations, method = "GET", mode, assetStatus = 200) {
  rewritten = undefined;
  return worker.fetch(new Request(`https://${host}/some/path?query=1`, { method }), {
    REDIRECT_URLS: destinations,
    PAGE_MODE: mode,
    ASSETS: {
      fetch(request) {
        const path = new URL(request.url).pathname;
        assert.equal(path, mode === "moved" ? "/moved" : "/");
        assert.equal(request.method, "GET");
        return new Response(path === "/moved" ? movedHtml : reviewHtml, { status: assetStatus, headers: {
          "Content-Type": "text/html",
          "ETag": '"asset"',
          "Last-Modified": "Wed, 01 Jan 2025 00:00:00 GMT",
        } });
      },
    },
  });
}

test("configured hostnames show their own new-home link while retaining outage headers", async () => {
  assert.match(reviewHtml, /<a id="new-home"[^>]* hidden>/);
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

test("moved mode uses the text JSON mapping and serves a successful moved page", async () => {
  assert.match(movedHtml, /<a id="new-home"[^>]* hidden>/);
  const response = await fetchPage("example.com", JSON.stringify({
    "example.com": "https://new.example.com/app",
  }), "GET", "moved");
  assert.deepEqual(rewritten, { href: "https://new.example.com/app" });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Retry-After"), null);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.match(await response.text(), /We&rsquo;ve moved/);
});

test("moved mode supports unconfigured hosts and HEAD requests", async () => {
  const response = await fetchPage("other.example.com", { "example.com": "https://new.example.com/" }, "HEAD", "moved");
  assert.equal(rewritten, undefined);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Retry-After"), null);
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
      "not JSON",
    ]) {
      await fetchPage("example.com", destinations);
      assert.equal(rewritten, undefined);
    }
    assert.equal(errors.length, 6);
  } finally {
    console.error = original;
  }
});

test("invalid page mode is logged and falls back to the review page", async () => {
  const errors = [];
  const original = console.error;
  console.error = (...args) => errors.push(args);
  try {
    const response = await fetchPage("example.com", undefined, "GET", "unknown");
    assert.equal(response.status, 503);
    assert.match(await response.text(), /security check-up/);
    assert.equal(errors.length, 1);
  } finally {
    console.error = original;
  }
});

test("an unavailable page asset returns an error rather than a successful moved page", async () => {
  const original = console.error;
  console.error = () => {};
  try {
    const response = await fetchPage("example.com", undefined, "GET", "moved", 404);
    assert.equal(response.status, 500);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
  } finally {
    console.error = original;
  }
});
