import type { MetadataRoute } from "next";

/**
 * Crawlers of SEO tools that build link databases to sell. They bring no visitors, but they walk through
 * every planet in every language, and almost none of those pages is in the cache. Each visit therefore runs
 * a function and keeps the database from going to sleep. All four honour robots.txt; search engines stay
 * allowed.
 */
export const BLOCKED_CRAWLERS = ["MJ12bot", "AhrefsBot", "SemrushBot", "DotBot"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: BLOCKED_CRAWLERS, disallow: "/" },
      { userAgent: "*", allow: "/" },
    ],
  };
}
