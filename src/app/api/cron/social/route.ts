import { revalidatePath } from "next/cache";
import { assertCronSecret, handleError, ok } from "@/lib/http/api";
import { collectSocial } from "@/modules/social/service";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Daily: reads public channel pages and stores today's numbers. Bearer CRON_SECRET required. */
export async function GET(req: Request) {
  try {
    assertCronSecret(req);
    const results = await collectSocial();
    revalidatePath("/", "layout");
    return ok({ results });
  } catch (e) {
    return handleError(e);
  }
}
