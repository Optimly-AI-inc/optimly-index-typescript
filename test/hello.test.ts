import assert from "node:assert/strict";
import { test } from "node:test";

import { BASE_URL, getLlmsTxt, hello } from "../src/index.ts";

test("hello", () => {
  assert.equal(hello(), "optimly-index-typescript");
});

test("base url is https", () => {
  assert.equal(BASE_URL, "https://optimly.ai");
});

test("getLlmsTxt fetches the site document", async () => {
  const originalFetch = globalThis.fetch;
  const seen: { url: string; init?: RequestInit }[] = [];
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    seen.push({ url: String(url), init });
    return new Response("# Optimly llms.txt\n", {
      status: 200,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }) as typeof fetch;

  try {
    const text = await getLlmsTxt();
    assert.equal(text, "# Optimly llms.txt\n");
    assert.equal(seen.length, 1);
    assert.equal(seen[0]!.url, "https://optimly.ai/llms.txt");
    assert.equal(seen[0]!.init?.method, "GET");
    const userAgent = new Headers(seen[0]!.init?.headers).get("user-agent");
    assert.ok(userAgent?.startsWith("optimly-typescript/"));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("getLlmsTxt throws on non-2xx", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () => new Response("", { status: 503 })) as typeof fetch;
  try {
    await assert.rejects(() => getLlmsTxt(), /unexpected status 503/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
