import "server-only";
import { redirect } from "next/navigation";
import { getCurrentUser, type SessionUser } from "./session";
import type { Permission } from "@/lib/permissions";

export class AuthError extends Error {
  constructor(public status: 401 | 403, message: string) {
    super(message);
  }
}

/** For pages: redirect to login when signed out, 403 page when forbidden. */
export async function requirePageUser(permission?: Permission): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (permission && !user.permissions.includes(permission)) redirect("/admin/forbidden");
  return user;
}

/** For server actions & route handlers: throws AuthError. */
export async function requireUser(permission?: Permission): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new AuthError(401, "Not authenticated");
  if (permission && !user.permissions.includes(permission)) throw new AuthError(403, `Missing permission: ${permission}`);
  return user;
}
