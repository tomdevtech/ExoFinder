import type { MetadataRoute } from "next";
import { requestOrigin } from "@/app/seo/origin";
import { sitemapUrls } from "@/app/seo/sitemapEntries";

/**
 * Only the search engines that bring visitors may crawl. All other crawlers (SEO tools, AI search and
 * training) walk through every planet in every language, and almost none of those pages is in the cache:
 * each visit runs a function and keeps the database from going to sleep. Crawlers that ignore robots.txt
 * are stopped by the Vercel Firewall, see docs/DEPLOYMENT.md, Crawlers.
 */
export const ALLOWED_CRAWLERS = ["Googlebot", "Bingbot"];

/**
 * Addresses with a query: the filters and pages of the planet list and the search. Their combinations are
 * countless and show nothing a planet's own page does not; the sitemap names every page without them.
 */
export const QUERY_ADDRESSES = "/*?";

export default async function robots(): Promise<MetadataRoute.Robots> {
  return {
    rules: [
      { userAgent: ALLOWED_CRAWLERS, allow: "/", disallow: QUERY_ADDRESSES },
      { userAgent: "*", disallow: "/" },
    ],
    sitemap: sitemapUrls(await requestOrigin()),
  };
}
