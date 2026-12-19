import type { MetadataRoute } from "next";
import { notFound } from "next/navigation";
import { listPlanetSlugs } from "@/app/planets/queries";
import { requestOrigin } from "@/app/seo/origin";
import { FIXED_PAGES, isSitemapPart, pageEntries, SITEMAP_PARTS } from "@/app/seo/sitemapEntries";
import { SOLAR_BODIES } from "@/app/solar-system/bodies";
import { SMALL_MOON_LIST } from "@/app/solar-system/smallMoons";
import { listStarSlugs } from "@/app/stars/queries";

export async function generateSitemaps() {
  return SITEMAP_PARTS.map((id) => ({ id }));
}

/**
 * The sitemap, in parts at `/sitemap/<part>.xml` (see seo/sitemapEntries.ts); robots.txt names them. It lets
 * Google and Bing find every page once, instead of following the filters of the planet list into countless
 * combinations. The origin comes from the request, which also keeps the queries out of `next build`.
 */
export default async function sitemap({ id }: { id: Promise<string> }): Promise<MetadataRoute.Sitemap> {
  const part = await id;
  if (!isSitemapPart(part)) notFound();
  const origin = await requestOrigin();

  switch (part) {
    case "pages":
      return FIXED_PAGES.flatMap((href) => pageEntries(origin, href));
    case "planets":
      return (await listPlanetSlugs()).flatMap(({ slug, updatedAt }) =>
        pageEntries(origin, `/planets/${slug}`, updatedAt),
      );
    case "stars":
      return (await listStarSlugs()).flatMap(({ slug, updatedAt }) => pageEntries(origin, `/stars/${slug}`, updatedAt));
    case "solar-system":
      return [...SOLAR_BODIES, ...SMALL_MOON_LIST].flatMap(({ slug }) => pageEntries(origin, `/solar-system/${slug}`));
  }
}
