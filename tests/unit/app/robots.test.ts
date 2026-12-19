import { describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({
  headers: async () => new Headers({ host: "www.exofinder.space", "x-forwarded-proto": "https" }),
}));

const { default: robots, ALLOWED_CRAWLERS, QUERY_ADDRESSES } = await import("@/app/robots");

describe("robots.txt", () => {
  it("lets Google and Bing in and shuts every other crawler out", async () => {
    const rules = [(await robots()).rules].flat();
    const allowed = rules.find((rule) => rule.allow === "/");
    const everyone = rules.find((rule) => rule.userAgent === "*");

    expect(allowed?.userAgent).toEqual(ALLOWED_CRAWLERS);
    expect(ALLOWED_CRAWLERS).toEqual(["Googlebot", "Bingbot"]);
    expect(everyone).toEqual({ userAgent: "*", disallow: "/" });
  });

  it("keeps Google and Bing out of the addresses with a query, such as the filters of the planet list", async () => {
    const rules = [(await robots()).rules].flat();
    expect(rules.find((rule) => rule.allow === "/")?.disallow).toBe(QUERY_ADDRESSES);
    expect(QUERY_ADDRESSES).toBe("/*?");
  });

  it("names every part of the sitemap on the address it was asked on", async () => {
    expect((await robots()).sitemap).toEqual([
      "https://www.exofinder.space/sitemap/pages.xml",
      "https://www.exofinder.space/sitemap/planets.xml",
      "https://www.exofinder.space/sitemap/stars.xml",
      "https://www.exofinder.space/sitemap/solar-system.xml",
    ]);
  });
});
