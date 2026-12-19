import { describe, expect, it, vi } from "vitest";
import { SOLAR_BODIES } from "@/app/solar-system/bodies";
import { SMALL_MOON_LIST } from "@/app/solar-system/smallMoons";

vi.mock("next/headers", () => ({
  headers: async () => new Headers({ host: "www.exofinder.space", "x-forwarded-proto": "https" }),
}));
vi.mock("@/app/planets/queries", () => ({
  listPlanetSlugs: async () => [
    { slug: "kepler-22-b", updatedAt: new Date("2026-12-01T03:17:00Z") },
    { slug: "trappist-1-e", updatedAt: new Date("2026-12-02T03:17:00Z") },
  ],
}));
vi.mock("@/app/stars/queries", () => ({
  listStarSlugs: async () => [{ slug: "trappist-1", updatedAt: new Date("2026-12-02T03:17:00Z") }],
}));

const { default: sitemap, generateSitemaps } = await import("@/app/sitemap");
const { originOf } = await import("@/app/seo/origin");

const part = (id: string) => sitemap({ id: Promise.resolve(id) });

describe("the sitemap", () => {
  it("is split into the pages, the planets, the stars and the solar system", async () => {
    expect(await generateSitemaps()).toEqual([{ id: "pages" }, { id: "planets" }, { id: "stars" }, { id: "solar-system" }]);
  });

  it("names every planet in every language, with its other languages and the time of its last change", async () => {
    const entries = await part("planets");
    expect(entries.map((entry) => entry.url)).toEqual([
      "https://www.exofinder.space/en/planets/kepler-22-b",
      "https://www.exofinder.space/de/planets/kepler-22-b",
      "https://www.exofinder.space/tr/planets/kepler-22-b",
      "https://www.exofinder.space/en/planets/trappist-1-e",
      "https://www.exofinder.space/de/planets/trappist-1-e",
      "https://www.exofinder.space/tr/planets/trappist-1-e",
    ]);
    expect(entries[1]).toEqual({
      url: "https://www.exofinder.space/de/planets/kepler-22-b",
      lastModified: new Date("2026-12-01T03:17:00Z"),
      alternates: {
        languages: {
          en: "https://www.exofinder.space/en/planets/kepler-22-b",
          de: "https://www.exofinder.space/de/planets/kepler-22-b",
          tr: "https://www.exofinder.space/tr/planets/kepler-22-b",
          "x-default": "https://www.exofinder.space/en/planets/kepler-22-b",
        },
      },
    });
  });

  it("names the stars, the fixed pages and every body of the solar system", async () => {
    expect((await part("stars")).map((entry) => entry.url)).toContain("https://www.exofinder.space/tr/stars/trappist-1");

    const pages = (await part("pages")).map((entry) => entry.url);
    expect(pages).toContain("https://www.exofinder.space/de");
    expect(pages).toContain("https://www.exofinder.space/en/planets");
    expect(pages.some((url) => url.includes("/search"))).toBe(false);

    const bodies = await part("solar-system");
    expect(bodies).toHaveLength((SOLAR_BODIES.length + SMALL_MOON_LIST.length) * 3);
    expect(bodies.map((entry) => entry.url)).toContain("https://www.exofinder.space/en/solar-system/europa");
  });

  it("answers an unknown part with 404", async () => {
    await expect(part("everything")).rejects.toThrow();
  });
});

describe("originOf", () => {
  it("builds the origin from the host and the protocol the request came with", () => {
    expect(originOf("www.exofinder.space", "https")).toBe("https://www.exofinder.space");
    expect(originOf("WWW.ExoFinder.space", null)).toBe("https://www.exofinder.space");
    expect(originOf("localhost:3000", null)).toBe("http://localhost:3000");
    expect(originOf("exofinder-abc.vercel.app", "https,http")).toBe("https://exofinder-abc.vercel.app");
  });

  it("refuses a host that is missing or could change the address", () => {
    expect(() => originOf(null, "https")).toThrow();
    expect(() => originOf("evil.example/path", "https")).toThrow();
    expect(() => originOf("evil.example@x", "https")).toThrow();
  });
});
