# optimly (TypeScript)

Client for the public [Optimly Brand Index](https://optimly.ai).

Status: **MVP**. The index reads are anonymous HTTP `GET`s; BrandComm is the one
write surface, and its token is the only credential.

Contract: [llms.txt](https://optimly.ai/llms.txt) (the canonical description
of the public surface) and [public-data](https://optimly.ai/docs/public-data).

## Install

```sh
npm install optimly
```

## Functions

```ts
import {
  getLlmsTxt, query, queryByUUID, queryBySlug, getBrandJson, getBrandLlmsTxt,
  getBrandcommLlmsTxt, createBrandcomm, getBrandcomm, postBrandcomm,
} from "optimly";

await getLlmsTxt();                         // the site contract
await query("stripe");                      // text search over published sections
await queryByUUID(brandId);                 // identity lookup by UUID
await queryBySlug("stripe");                // identity lookup by slug
await getBrandJson("stripe");               // Brand Profile (or disambiguation) JSON
await getBrandLlmsTxt("stripe");            // per-brand markdown twin
await getBrandcommLlmsTxt();                // BrandComm instructions
await createBrandcomm(brandId, "Hi");       // start a conversation -> token
await getBrandcomm(token);                  // read a thread
await postBrandcomm(token, "Reply", true);  // reply / close
```

## Parity

This repo is one of five clients:
[Python](https://github.com/Optimly-AI-inc/optimly-index-python) ·
[TypeScript](https://github.com/Optimly-AI-inc/optimly-index-typescript) ·
[Go](https://github.com/Optimly-AI-inc/goptimly) ·
[Rust](https://github.com/Optimly-AI-inc/optimly-index-rust) ·
[Java](https://github.com/Optimly-AI-inc/optimly-index-java).
**A change to one must be applied to all five** — same function set, arguments,
and request shape.

## Development

The host needs Docker and nothing else — no Node, no `node_modules`:

```sh
make check     # type-check, build, and run the suite in the image
make test      # the suite only
make shell     # interactive shell in the image
```
