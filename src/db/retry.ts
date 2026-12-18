import type postgres from "postgres";

/**
 * Codes of postgres.js and Node.js for a connection that failed, not for a query the database refused.
 *
 * On Vercel the main cause is `CONNECT_TIMEOUT` well before its 30 seconds: an instance frozen between two
 * requests while a connection was still opening wakes up with that timer long overdue, and postgres.js then
 * rejects the queries waiting for a connection, including those of the new request. A second attempt opens
 * a fresh connection and succeeds.
 */
const CONNECTION_FAILURES = new Set(["CONNECT_TIMEOUT", "CONNECTION_CLOSED", "ECONNRESET", "EPIPE", "ETIMEDOUT"]);

export function isConnectionFailure(error: unknown): boolean {
  const code = typeof error === "object" && error !== null ? (error as { code?: unknown }).code : undefined;
  return typeof code === "string" && CONNECTION_FAILURES.has(code);
}

/** Runs `run`, and once more if the connection failed. A second failure is thrown. */
export async function retryOnConnectionFailure<T>(run: () => PromiseLike<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (!isConnectionFailure(error)) throw error;
    console.warn(`Database connection failed (${(error as { code: string }).code}), trying once more.`);
    return await run();
  }
}

/**
 * Returns the client with `unsafe`, through which Drizzle sends every query outside a transaction, tried
 * once more after a connection failure. Only for a client that reads: a connection lost while a write was
 * running may have committed it, and the second attempt would write again.
 */
export function retryingReads(sql: postgres.Sql): postgres.Sql {
  return new Proxy(sql, {
    get(target, property, receiver) {
      if (property !== "unsafe") return Reflect.get(target, property, receiver);
      return (...args: Parameters<postgres.Sql["unsafe"]>) =>
        pending((values) => {
          // A query of postgres.js runs only once, so each attempt makes a new one.
          const query = target.unsafe(...args);
          return values ? query.values() : query;
        }, false);
    },
  });
}

/**
 * Stands in for the query postgres.js returns, as far as Drizzle uses it: `values()` before it runs, then
 * awaiting it. Like the original, it runs only when awaited.
 */
function pending(run: (values: boolean) => PromiseLike<unknown>, values: boolean): PromiseLike<unknown> & {
  values(): PromiseLike<unknown>;
} {
  let result: Promise<unknown> | undefined;
  const settle = () => (result ??= retryOnConnectionFailure(() => run(values)));
  return {
    values: () => pending(run, true),
    then: (onFulfilled, onRejected) => settle().then(onFulfilled, onRejected),
  };
}
