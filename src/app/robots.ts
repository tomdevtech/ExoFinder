import type { MetadataRoute } from "next";

/**
 * Only the search engines that bring visitors may crawl. All other crawlers (SEO tools, AI search and
 * training) walk through every planet in every language, and almost none of those pages is in the cache:
 * each visit runs a function and keeps the database from going to sleep. Crawlers that ignore robots.txt
 * are stopped by the Vercel Firewall, see docs/DEPLOYMENT.md, Crawlers.
 */
export const ALLOWED_CRAWLERS = ["Googlebot", "Bingbot"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: ALLOWED_CRAWLERS, allow: "/" },
      { userAgent: "*", disallow: "/" },
    ],
  };
}
