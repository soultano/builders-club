import { requireUser } from "@/lib/auth/guard";
import { fail, handleError } from "@/lib/http/api";
import { listRows, relationOptions, toCsv } from "@/modules/admin/crud";
import { getResource } from "@/modules/admin/resources";
import { db } from "@/lib/database/client";
import { audit } from "@/lib/audit";

export async function GET(req: Request, { params }: { params: Promise<{ resource: string }> }) {
  try {
    const { resource } = await params;
    const r = getResource(resource);
    if (!r) return fail(404, "not_found", "Unknown resource");
    const user = await requireUser(r.read);
    const sp = Object.fromEntries(new URL(req.url).searchParams.entries());
    const [{ rows }, rel] = await Promise.all([listRows(r, sp, { all: true }), relationOptions(r)]);
    await audit(db, { actorId: user.id, action: `${r.key}.export`, entityType: r.model, after: { rows: rows.length, filters: sp } });
    return new Response(toCsv(r, rows, rel), {
      headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${r.key}-${new Date().toISOString().slice(0, 10)}.csv"`, "cache-control": "no-store" },
    });
  } catch (e) {
    return handleError(e);
  }
}
