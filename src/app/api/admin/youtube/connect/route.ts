import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { AuthError, requireUser } from "@/lib/auth/guard";
import { randomToken } from "@/lib/security/crypto";
import { youtubeAuthorizeUrl } from "@/modules/social/youtube-analytics";

export const dynamic = "force-dynamic";

/** Admin only: starts the Google login (YouTube Analytics) for one of our channels. */
export async function GET(req: NextRequest) {
  try {
    await requireUser("integrations.write");
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.redirect(new URL("/login?next=/admin/integrations", req.url));
    throw e;
  }
  const state = randomToken(24);
  (await cookies()).set("yt_oauth_state", state, { httpOnly: true, secure: true, sameSite: "lax", path: "/api/admin/youtube", maxAge: 600 });
  return NextResponse.redirect(youtubeAuthorizeUrl(new URL("/api/admin/youtube/callback", req.url).toString(), state));
}
