import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { AuthError, requireUser } from "@/lib/auth/guard";
import { randomToken } from "@/lib/security/crypto";
import { authorizeUrl } from "@/modules/social/instagram";

export const dynamic = "force-dynamic";

/** Admin only: starts the official Instagram login for one of our accounts. */
export async function GET(req: NextRequest) {
  try {
    await requireUser("integrations.write");
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.redirect(new URL("/login?next=/admin/integrations", req.url));
    throw e;
  }
  const state = randomToken(24);
  (await cookies()).set("ig_oauth_state", state, { httpOnly: true, secure: true, sameSite: "lax", path: "/api/admin/instagram", maxAge: 600 });
  return NextResponse.redirect(authorizeUrl(new URL("/api/admin/instagram/callback", req.url).toString(), state));
}
