import type { MetadataRoute } from "next";
import { DEFAULT_LOCALE, LOCALES, localHref } from "@/i18n/locales";

/**
 * The parts the sitemap is split into, each served as `/sitemap/<part>.xml`. Together they hold some 35,000
 * addresses, below Google's limit of 50,000 for one file, but with the links between the languages a single
 * file would be large, and the catalogue keeps growing.
 */
export const SITEMAP_PARTS = ["pages", "planets", "stars", "solar-system"] as const;

export type SitemapPart = (typeof SITEMAP_PARTS)[number];

/** The pages that are not about one planet, star or moon. The search is left out: it shows nothing without a query. */
export const FIXED_PAGES = ["/", "/planets", "/map", "/credits", "/legal/notice", "/legal/privacy"];

export function isSitemapPart(value: string): value is SitemapPart {
  return (SITEMAP_PARTS as readonly string[]).includes(value);
}

/** The addresses of the sitemap parts, for robots.txt. */
export function sitemapUrls(origin: string): string[] {
  return SITEMAP_PARTS.map((part) => `${origin}/sitemap/${part}.xml`);
}

/**
 * One entry per language for a page, given by its address without a language such as `/planets/earth`.
 * Each entry names the page in every language, and English as the one for everybody else, so that search
 * engines show each visitor the page in their own language.
 */
export function pageEntries(origin: string, href: string, lastModified?: Date | string): MetadataRoute.Sitemap {
  const languages: Record<string, string> = {};
  for (const locale of LOCALES) languages[locale] = origin + localHref(locale, href);
  languages["x-default"] = origin + localHref(DEFAULT_LOCALE, href);
  return LOCALES.map((locale) => ({
    url: languages[locale],
    ...(lastModified ? { lastModified } : {}),
    alternates: { languages },
  }));
}
