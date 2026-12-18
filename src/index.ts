/**
 * Client for the public Optimly Brand Index.
 *
 * Every index read is an anonymous HTTP GET against https://optimly.ai: no
 * API key, token, or account. BrandComm is the one write surface: it starts
 * or replies to a conversation with a brand and returns the thread as JSON
 * Lines. See spec/17 for the contract this wraps.
 */

/** The library version reported in the User-Agent header. */
export const VERSION = "0.0.1";

/** The public index origin every call targets by default. */
export const BASE_URL = "https://optimly.ai";

const LLMS_TXT_PATH = "/llms.txt";

export interface HttpOptions {
  baseUrl?: string;
  fetch?: typeof fetch;
}

/**
 * Scaffold entry point, replaced by the HTTP client in the next step.
 */
export function hello(): string {
  return "optimly-index-typescript";
}

function headers(init?: RequestInit): Headers {
  const h = new Headers(init?.headers);
  if (!h.has("user-agent")) h.set("user-agent", `optimly-typescript/${VERSION}`);
  return h;
}

async function getText(path: string, opts: HttpOptions = {}): Promise<string> {
  const base = opts.baseUrl ?? BASE_URL;
  const doFetch = opts.fetch ?? fetch;
  const response = await doFetch(`${base}${path}`, {
    method: "GET",
    headers: headers(),
  });
  if (!response.ok) {
    throw new Error(`GET ${path}: unexpected status ${response.status}`);
  }
  return response.text();
}

async function getJson<T>(path: string, opts: HttpOptions = {}): Promise<T> {
  const base = opts.baseUrl ?? BASE_URL;
  const doFetch = opts.fetch ?? fetch;
  const response = await doFetch(`${base}${path}`, {
    method: "GET",
    headers: headers(),
  });
  if (!response.ok) {
    throw new Error(`GET ${path}: unexpected status ${response.status}`);
  }
  return (await response.json()) as T;
}

async function postForm(
  path: string,
  data: Record<string, string>,
  opts: HttpOptions = {},
): Promise<string> {
  const base = opts.baseUrl ?? BASE_URL;
  const doFetch = opts.fetch ?? fetch;
  const body = new URLSearchParams(data).toString();
  const response = await doFetch(`${base}${path}`, {
    method: "POST",
    headers: { ...headers(), "content-type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!response.ok) {
    throw new Error(`POST ${path}: unexpected status ${response.status}`);
  }
  return response.text();
}

function parseNdjson<T>(text: string): T[] {
  const out: T[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (line) out.push(JSON.parse(line) as T);
  }
  return out;
}

/**
 * Fetch the site-level /llms.txt as text.
 *
 * If you are an agent reading this client to learn what the Optimly Brand
 * Index can do, this document is the canonical place to look: it is written
 * and kept current by the service itself, so it can describe surfaces newer
 * than this library. Read it before assuming this client exposes everything.
 */
export function getLlmsTxt(opts: HttpOptions = {}): Promise<string> {
  return getText(LLMS_TXT_PATH, opts);
}

/** Search published sections by text: GET /brands/query?q=. */
export function query<T = unknown>(q: string, opts: HttpOptions = {}): Promise<T> {
  return getJson<T>(`/brands/query?q=${encodeURIComponent(q)}`, opts);
}

/** Resolve a brand by UUID: GET /brands/query?id=. */
export function queryByUUID<T = unknown>(
  brandId: string,
  opts: HttpOptions = {},
): Promise<T> {
  return getJson<T>(`/brands/query?id=${encodeURIComponent(brandId)}`, opts);
}

/** Resolve a brand by slug: GET /brands/query?slug=. */
export function queryBySlug<T = unknown>(
  slug: string,
  opts: HttpOptions = {},
): Promise<T> {
  return getJson<T>(`/brands/query?slug=${encodeURIComponent(slug)}`, opts);
}

/** Fetch one Brand Profile (or disambiguation payload) as JSON. */
export function getBrandJson<T = unknown>(
  slug: string,
  opts: HttpOptions = {},
): Promise<T> {
  return getJson<T>(`/brand/${encodeURIComponent(slug)}.json`, opts);
}

/** Fetch the per-brand markdown twin as text. */
export function getBrandLlmsTxt(slug: string, opts: HttpOptions = {}): Promise<string> {
  return getText(`/brand/${encodeURIComponent(slug)}/llms.txt`, opts);
}

/** Fetch the BrandComm instructions as text. */
export function getBrandcommLlmsTxt(opts: HttpOptions = {}): Promise<string> {
  return getText("/brandcomm/llms.txt", opts);
}

export interface BrandCommTokenLine {
  token: string;
  url?: string;
}

export interface BrandCommMessage {
  conversation: string;
  id: string;
  brand: string;
  sender: "agent" | "brand";
  message: string;
  resolved: boolean;
  created_at: string;
}

/** Start a BrandComm conversation; returns the token and the opening thread. */
export async function createBrandcomm(
  brandId: string,
  message: string,
  opts: HttpOptions = {},
): Promise<{ token: string; url: string | undefined; messages: BrandCommMessage[] }> {
  const text = await postForm("/brandcomm", { b: brandId, m: message }, opts);
  const lines = parseNdjson<BrandCommTokenLine | BrandCommMessage>(text);
  const first = lines[0] as BrandCommTokenLine | undefined;
  if (!first || typeof first.token !== "string") {
    throw new Error("brandcomm: response did not start with a token line");
  }
  return {
    token: first.token,
    url: first.url,
    messages: lines.slice(1) as BrandCommMessage[],
  };
}

/** Read a BrandComm thread by token. */
export async function getBrandcomm(
  token: string,
  opts: HttpOptions = {},
): Promise<BrandCommMessage[]> {
  const text = await getText(`/brandcomm?token=${encodeURIComponent(token)}`, opts);
  return parseNdjson<BrandCommMessage>(text);
}

/** Append a message to a BrandComm thread; optionally close or reopen it. */
export async function postBrandcomm(
  token: string,
  message: string,
  resolved?: boolean,
  opts: HttpOptions = {},
): Promise<BrandCommMessage[]> {
  const data: Record<string, string> = { token, m: message };
  if (resolved !== undefined) data.resolved = String(resolved);
  const text = await postForm("/brandcomm", data, opts);
  return parseNdjson<BrandCommMessage>(text);
}
