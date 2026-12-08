/** The account the last transaction was recorded on, so the next one starts there. Per device only. */
const KEY = "haven-last-account";

export function lastAccount(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function rememberAccount(id: unknown) {
  if (typeof id !== "string" || !id) return;
  try {
    localStorage.setItem(KEY, id);
  } catch {
    /* private mode: just don't remember */
  }
}
