import { headers } from "next/headers";

const HOST = /^[a-z0-9.-]+(:\d+)?$/i;

/**
 * The origin a request came to, such as `https://www.exofinder.space`, built from its Host header. The
 * sitemap and robots.txt need absolute addresses. Taking them from the request keeps a preview on its
 * own address, and it avoids Vercel's VERCEL_PROJECT_PRODUCTION_URL, which names the shortest domain:
 * `exofinder.space`, which only redirects to `www`, and search engines do not want redirects in a sitemap.
 */
export function originOf(host: string | null, forwardedProto: string | null): string {
  if (!host || !HOST.test(host)) {
    throw new Error(`The request names no usable host: ${JSON.stringify(host)}`);
  }
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  const proto = forwardedProto?.split(",")[0].trim() || (local ? "http" : "https");
  return `${proto === "http" ? "http" : "https"}://${host.toLowerCase()}`;
}

/** The origin of the current request. Reading the headers also keeps the caller out of `next build`. */
export async function requestOrigin(): Promise<string> {
  const list = await headers();
  return originOf(list.get("host"), list.get("x-forwarded-proto"));
}
