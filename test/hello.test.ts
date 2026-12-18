import assert from "node:assert/strict";
import { test } from "node:test";

import {
  BASE_URL,
  getBrandcomm,
  getBrandcommLlmsTxt,
  getBrandJson,
  getBrandLlmsTxt,
  getLlmsTxt,
  hello,
  createBrandcomm,
  postBrandcomm,
  query,
  queryBySlug,
  queryByUUID,
} from "../src/index.ts";

function fakeFetch(
  handler: (url: string, init?: RequestInit) => Response,
): { fetch: typeof fetch; seen: { url: string; init?: RequestInit }[] } {
  const seen: { url: string; init?: RequestInit }[] = [];
  const f = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    seen.push({ url, init });
    return handler(url, init);
  }) as typeof fetch;
  return { fetch: f, seen };
}

test("hello", () => {
  assert.equal(hello(), "optimly-index-typescript");
});

test("base url is https", () => {
  assert.equal(BASE_URL, "https://optimly.ai");
});

test("getLlmsTxt fetches the site document", async () => {
  const { fetch, seen } = fakeFetch(() => new Response("# Optimly llms.txt\n"));
  const text = await getLlmsTxt({ fetch });
  assert.equal(text, "# Optimly llms.txt\n");
  assert.equal(seen[0]!.url, "https://optimly.ai/llms.txt");
  assert.equal(seen[0]!.init?.method, "GET");
});

test("getLlmsTxt throws on non-2xx", async () => {
  const { fetch } = fakeFetch(() => new Response("", { status: 503 }));
  await assert.rejects(() => getLlmsTxt({ fetch }), /unexpected status 503/);
});

test("query uses q parameter", async () => {
  const { fetch, seen } = fakeFetch(() => Response.json({ items: [] }));
  await query("stripe", { fetch });
  assert.equal(seen[0]!.url, "https://optimly.ai/brands/query?q=stripe");
});

test("queryByUUID uses id parameter", async () => {
  const { fetch, seen } = fakeFetch(() => Response.json({ items: [] }));
  await queryByUUID("00000000-0000-4000-8000-000000000001", { fetch });
  assert.equal(
    seen[0]!.url,
    "https://optimly.ai/brands/query?id=00000000-0000-4000-8000-000000000001",
  );
});

test("queryBySlug uses slug parameter", async () => {
  const { fetch, seen } = fakeFetch(() => Response.json({ items: [] }));
  await queryBySlug("stripe", { fetch });
  assert.equal(seen[0]!.url, "https://optimly.ai/brands/query?slug=stripe");
});

test("getBrandJson fetches slug json", async () => {
  const { fetch, seen } = fakeFetch(() => Response.json({ id: "b1", slug: "stripe" }));
  const data = await getBrandJson<{ id: string }>("stripe", { fetch });
  assert.equal(data.id, "b1");
  assert.equal(seen[0]!.url, "https://optimly.ai/brand/stripe.json");
});

test("getBrandLlmsTxt fetches slug markdown", async () => {
  const { fetch, seen } = fakeFetch(() => new Response("# Stripe\n"));
  const text = await getBrandLlmsTxt("stripe", { fetch });
  assert.equal(text, "# Stripe\n");
  assert.equal(seen[0]!.url, "https://optimly.ai/brand/stripe/llms.txt");
});

test("getBrandcommLlmsTxt fetches instructions", async () => {
  const { fetch, seen } = fakeFetch(() => new Response("# BrandComm\n"));
  const text = await getBrandcommLlmsTxt({ fetch });
  assert.equal(text, "# BrandComm\n");
  assert.equal(seen[0]!.url, "https://optimly.ai/brandcomm/llms.txt");
});

test("createBrandcomm starts a conversation and returns token", async () => {
  const body =
    JSON.stringify({ token: "bc_test", url: "https://optimly.ai/brandcomm?token=bc_test" }) +
    "\n" +
    JSON.stringify({ id: "m1", message: "Hi" }) +
    "\n";
  const { fetch, seen } = fakeFetch(() => new Response(body, { status: 201 }));
  const created = await createBrandcomm("00000000-0000-4000-8000-000000000001", "Hi", { fetch });
  assert.equal(created.token, "bc_test");
  assert.equal(created.messages.length, 1);
  assert.equal(seen[0]!.init?.method, "POST");
  assert.equal(seen[0]!.init?.body, "b=00000000-0000-4000-8000-000000000001&m=Hi");
});

test("getBrandcomm parses ndjson", async () => {
  const { fetch, seen } = fakeFetch(
    () => new Response(JSON.stringify({ id: "m1", message: "Hi" }) + "\n"),
  );
  const messages = await getBrandcomm("bc_test", { fetch });
  assert.equal(messages.length, 1);
  assert.equal(seen[0]!.url, "https://optimly.ai/brandcomm?token=bc_test");
});

test("postBrandcomm sends token, message and resolved", async () => {
  const { fetch, seen } = fakeFetch(
    () => new Response(JSON.stringify({ id: "m2", message: "Reply" }) + "\n", { status: 201 }),
  );
  const messages = await postBrandcomm("bc_test", "Reply", true, { fetch });
  assert.equal(messages.length, 1);
  assert.equal(seen[0]!.init?.method, "POST");
  assert.equal(seen[0]!.init?.body, "token=bc_test&m=Reply&resolved=true");
});
