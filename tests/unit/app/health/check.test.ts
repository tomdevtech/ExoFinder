import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { assertReadOnly, checkHealth, currentCommit } from "@/app/health/check";

describe("assertReadOnly", () => {
  it("accepts a read-only connection", () => {
    expect(() => assertReadOnly("on", true)).not.toThrow();
  });

  it("refuses a connection that may write where read-only is required", () => {
    expect(() => assertReadOnly("off", true)).toThrow(/may write/);
    expect(() => assertReadOnly(undefined, true)).toThrow(/may write/);
  });

  it("lets local runs read with write access", () => {
    expect(() => assertReadOnly("off", false)).not.toThrow();
  });

  it("makes the health check fail without naming the reason in the report", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const report = await checkHealth(async () => assertReadOnly("off", true), { commit: null });
    expect(report).toEqual({ status: "error", database: "unreachable", commit: null });
    log.mockRestore();
  });
});

describe("checkHealth", () => {
  let log: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    log = vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => log.mockRestore());

  it("reports ok when the database answers", async () => {
    const report = await checkHealth(async () => [{ "?column?": 1 }], { commit: "abc1234" });
    expect(report).toEqual({ status: "ok", database: "ok", commit: "abc1234" });
  });

  it("reports an error without details when the database fails", async () => {
    const secret = "password authentication failed for user exofinder at db.internal";
    const report = await checkHealth(
      async () => {
        throw new Error(secret);
      },
      { commit: null },
    );
    expect(report).toEqual({ status: "error", database: "unreachable", commit: null });
    expect(JSON.stringify(report)).not.toContain("password");
    expect(log).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ message: secret }));
  });

  it("gives up on a database that hangs", async () => {
    const start = Date.now();
    const report = await checkHealth(() => new Promise(() => {}), { timeoutMs: 50, commit: null });
    expect(report.status).toBe("error");
    expect(Date.now() - start).toBeLessThan(1_000);
  });
});

describe("currentCommit", () => {
  it("shortens the commit Vercel provides", () => {
    expect(currentCommit({ VERCEL_GIT_COMMIT_SHA: "0123456789abcdef" })).toBe("0123456");
  });

  it("is null outside Vercel", () => {
    expect(currentCommit({})).toBeNull();
    expect(currentCommit({ VERCEL_GIT_COMMIT_SHA: " " })).toBeNull();
  });
});
