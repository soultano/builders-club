import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { AuthError, requireUser } from "@/lib/auth/guard";
import { randomToken } from "@/lib/security/crypto";
import { threadsAuthorizeUrl } from "@/modules/social/threads";

export const dynamic = "force-dynamic";

/** Admin only: starts the official Threads login for one of our accounts. */
export async function GET(req: NextRequest) {
  try {
    await requireUser("integrations.write");
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.redirect(new URL("/login?next=/admin/integrations", req.url));
    throw e;
  }
  const state = randomToken(24);
  (await cookies()).set("th_oauth_state", state, { httpOnly: true, secure: true, sameSite: "lax", path: "/api/admin/threads", maxAge: 600 });
  return NextResponse.redirect(threadsAuthorizeUrl(new URL("/api/admin/threads/callback", req.url).toString(), state));
}
