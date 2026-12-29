import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { AuthError, requireUser } from "@/lib/auth/guard";
import { safeEqual } from "@/lib/security/crypto";
import { audit } from "@/lib/audit";
import { db } from "@/lib/database/client";
import { connectInstagram } from "@/modules/social/instagram";
import { collectSocial } from "@/modules/social/service";
import { revalidatePath } from "next/cache";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Instagram sends the user back here with ?code&state. Saves the encrypted token and refreshes the dashboard. */
export async function GET(req: NextRequest) {
  const back = (q: string) => NextResponse.redirect(new URL(`/admin/integrations?instagram=${q}`, req.url));
  let user;
  try {
    user = await requireUser("integrations.write");
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.redirect(new URL("/login?next=/admin/integrations", req.url));
    throw e;
  }
  const jar = await cookies();
  const expected = jar.get("ig_oauth_state")?.value;
  jar.delete({ name: "ig_oauth_state", path: "/api/admin/instagram" });
  const state = req.nextUrl.searchParams.get("state") ?? "";
  const code = req.nextUrl.searchParams.get("code");
  if (!expected || !safeEqual(expected, state)) return back("bad_state");
  if (!code) return back(encodeURIComponent(req.nextUrl.searchParams.get("error_reason") ?? "denied"));
  try {
    const usernames = await connectInstagram(code.replace(/#_$/, ""), new URL("/api/admin/instagram/callback", req.url).toString());
    await audit(db, { actorId: user.id, action: "integration.instagram.connect", entityType: "integration", entityId: usernames.map((u) => `@${u}`).join(",") }).catch(() => null);
    await collectSocial().catch(() => null);
    revalidatePath("/", "layout");
    return back(`ok_${encodeURIComponent(usernames.join(", @"))}`);
  } catch (e) {
    return back(encodeURIComponent((e instanceof Error ? e.message : "error").slice(0, 120)));
  }
}
