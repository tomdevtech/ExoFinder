import { describe, expect, it } from "vitest";
import robots, { BLOCKED_CRAWLERS } from "@/app/robots";

describe("robots.txt", () => {
  it("shuts out the SEO crawlers and lets every other crawler in", () => {
    const rules = [robots().rules].flat();
    const blocked = rules.find((rule) => rule.disallow === "/");
    const everyone = rules.find((rule) => rule.userAgent === "*");

    expect(blocked?.userAgent).toEqual(BLOCKED_CRAWLERS);
    expect(BLOCKED_CRAWLERS).toContain("MJ12bot");
    expect(everyone).toEqual({ userAgent: "*", allow: "/" });
  });
});
