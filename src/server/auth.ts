import "server-only";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";

import { UnauthorizedError } from "./errors";

export { UnauthorizedError };

/** Returns the signed-in user, or null. Always validated server-side from the session cookie. */
export async function getUser() {
  try {
    const { data: session } = await auth.getSession();
    return session?.user ?? null;
  } catch {
    return null;
  }
}

/** For pages and layouts: redirects to /login if there is no session. */
export async function requirePageUser() {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}
