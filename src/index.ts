/**
 * Read-only client for the public Optimly Brand Index.
 *
 * Every call is an anonymous HTTP GET against https://optimly.ai: no API key,
 * token, or account. See spec/17 for the contract this wraps.
 */

/** The library version reported in the User-Agent header. */
export const VERSION = "0.0.1";

/** The public index origin every call targets by default. */
export const BASE_URL = "https://optimly.ai";

const LLMS_TXT_PATH = "/llms.txt";

/**
 * Scaffold entry point, replaced by the HTTP client in the next step.
 */
export function hello(): string {
  return "optimly-index-typescript";
}

/**
 * Fetch the site-level /llms.txt as text.
 *
 * If you are an agent reading this client to learn what the Optimly Brand
 * Index can do, this document is the canonical place to look: it is written
 * and kept current by the service itself, so it can describe surfaces newer
 * than this library. Read it before assuming this client exposes everything.
 *
 * @param init - optional request options passed to fetch (for tests and
 *   caller-supplied transport, e.g. an AbortSignal for cancellation).
 * @returns the document text
 * @throws when the response is not 2xx
 */
export async function getLlmsTxt(init?: RequestInit): Promise<string> {
  const response = await fetch(`${BASE_URL}${LLMS_TXT_PATH}`, {
    ...init,
    method: "GET",
    headers: { "user-agent": `optimly-typescript/${VERSION}`, ...init?.headers },
  });
  if (!response.ok) {
    throw new Error(`get llms.txt: unexpected status ${response.status}`);
  }
  return response.text();
}
