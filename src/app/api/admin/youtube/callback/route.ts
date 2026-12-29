import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { AuthError, requireUser } from "@/lib/auth/guard";
import { safeEqual } from "@/lib/security/crypto";
import { audit } from "@/lib/audit";
import { db } from "@/lib/database/client";
import { connectYouTube } from "@/modules/social/youtube-analytics";
import { collectSocial } from "@/modules/social/service";
import { revalidatePath } from "next/cache";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Google sends the user back here with ?code&state. Saves the encrypted token and refreshes the dashboard. */
export async function GET(req: NextRequest) {
  const back = (q: string) => NextResponse.redirect(new URL(`/admin/integrations?youtube=${q}`, req.url));
  let user;
  try {
    user = await requireUser("integrations.write");
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.redirect(new URL("/login?next=/admin/integrations", req.url));
    throw e;
  }
  const jar = await cookies();
  const expected = jar.get("yt_oauth_state")?.value;
  jar.delete({ name: "yt_oauth_state", path: "/api/admin/youtube" });
  const state = req.nextUrl.searchParams.get("state") ?? "";
  const code = req.nextUrl.searchParams.get("code");
  if (!expected || !safeEqual(expected, state)) return back("bad_state");
  if (!code) return back(encodeURIComponent(req.nextUrl.searchParams.get("error") ?? "denied"));
  try {
    const username = await connectYouTube(code, new URL("/api/admin/youtube/callback", req.url).toString());
    await audit(db, { actorId: user.id, action: "integration.youtube.connect", entityType: "integration", entityId: username }).catch(() => null);
    await collectSocial().catch(() => null);
    revalidatePath("/", "layout");
    return back(`ok_${encodeURIComponent(username.slice(1))}`);
  } catch (e) {
    return back(encodeURIComponent((e instanceof Error ? e.message : "error").slice(0, 120)));
  }
}
