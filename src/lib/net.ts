/**
 * Server actions run over fetch. When the phone loses signal (or the connection times out) the call
 * throws a TypeError, which would otherwise crash the whole page with "Application error".
 * `safely` turns that into a normal { error } result so the form just says "try again".
 */
export const OFFLINE_MSG = "Couldn't reach the server. Check your connection and try again. Nothing was saved.";

export function isNetworkError(e: unknown): boolean {
  return e instanceof TypeError && /fetch|load failed|network/i.test(e.message);
}

export async function safely<T>(fn: () => Promise<T>): Promise<T | { ok?: undefined; undo?: undefined; error: string }> {
  try {
    return await fn();
  } catch (e) {
    if (isNetworkError(e)) return { error: OFFLINE_MSG };
    throw e; // redirects and real bugs keep their normal handling
  }
}
