import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import type postgres from "postgres";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isConnectionFailure, retryingReads } from "@/db/retry";
import { planets } from "@/db/schema";

function failure(code: string) {
  return Object.assign(new Error(`write ${code} db:5432`), { code });
}

/**
 * Stands in for postgres.js: every call to `unsafe` takes the next outcome, an error to throw or the rows
 * to answer with, as objects or, after `values()`, as arrays.
 */
function fakeClient(outcomes: (Error | { objects: unknown[]; arrays: unknown[][] })[]) {
  const unsafe = vi.fn(() => {
    const outcome = outcomes.shift();
    const answer = (values: boolean) =>
      outcome instanceof Error ? Promise.reject(outcome) : Promise.resolve(values ? outcome!.arrays : outcome!.objects);
    return { values: () => answer(true), then: (ok: never, fail: never) => answer(false).then(ok, fail) };
  });
  const client = Object.assign(() => {}, { options: { parsers: {}, serializers: {} }, unsafe });
  return { unsafe, db: drizzle(retryingReads(client as unknown as postgres.Sql)) };
}

const rows = { objects: [{ one: 1 }], arrays: [["kepler-22-b"]] };

describe("retryingReads", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sends a query once more when its connection timed out", async () => {
    const { db, unsafe } = fakeClient([failure("CONNECT_TIMEOUT"), rows]);

    await expect(db.execute(sql`select 1 as one`)).resolves.toEqual([{ one: 1 }]);
    expect(unsafe).toHaveBeenCalledTimes(2);
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining("CONNECT_TIMEOUT"));
  });

  it("also does so for a select, whose rows Drizzle reads as arrays", async () => {
    const { db, unsafe } = fakeClient([failure("CONNECTION_CLOSED"), rows]);

    await expect(db.select({ slug: planets.slug }).from(planets)).resolves.toEqual([{ slug: "kepler-22-b" }]);
    expect(unsafe).toHaveBeenCalledTimes(2);
  });

  it("gives up after the second failure", async () => {
    const { db, unsafe } = fakeClient([failure("CONNECT_TIMEOUT"), failure("CONNECT_TIMEOUT"), rows]);

    await expect(db.execute(sql`select 1`)).rejects.toMatchObject({ cause: { code: "CONNECT_TIMEOUT" } });
    expect(unsafe).toHaveBeenCalledTimes(2);
  });

  it("does not repeat a query the database refused", async () => {
    const refused = Object.assign(new Error("canceling statement due to statement timeout"), { code: "57014" });
    const { db, unsafe } = fakeClient([refused, rows]);

    await expect(db.execute(sql`select 1`)).rejects.toMatchObject({ cause: { code: "57014" } });
    expect(unsafe).toHaveBeenCalledTimes(1);
  });

  it("runs a query only when it is awaited, as postgres.js does", async () => {
    const { db, unsafe } = fakeClient([rows]);
    const query = db.$client.unsafe("select 1 as one").values();

    expect(unsafe).not.toHaveBeenCalled();
    await expect(query).resolves.toEqual(rows.arrays);
    expect(unsafe).toHaveBeenCalledTimes(1);
  });
});

describe("isConnectionFailure", () => {
  it("tells a failed connection from an error of the database or the code", () => {
    expect(isConnectionFailure(failure("ECONNRESET"))).toBe(true);
    expect(isConnectionFailure(Object.assign(new Error("syntax error"), { code: "42601" }))).toBe(false);
    expect(isConnectionFailure(new Error("no code"))).toBe(false);
    expect(isConnectionFailure(undefined)).toBe(false);
  });
});
