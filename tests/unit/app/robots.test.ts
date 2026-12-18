import { describe, expect, it } from "vitest";
import robots, { ALLOWED_CRAWLERS } from "@/app/robots";

describe("robots.txt", () => {
  it("lets Google and Bing in and shuts every other crawler out", () => {
    const rules = [robots().rules].flat();
    const allowed = rules.find((rule) => rule.allow === "/");
    const everyone = rules.find((rule) => rule.userAgent === "*");

    expect(allowed?.userAgent).toEqual(ALLOWED_CRAWLERS);
    expect(ALLOWED_CRAWLERS).toEqual(["Googlebot", "Bingbot"]);
    expect(everyone).toEqual({ userAgent: "*", disallow: "/" });
  });
});
