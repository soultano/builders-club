import { requireUser } from "@/lib/auth/guard";
import { handleError } from "@/lib/http/api";
import { db } from "@/lib/database/client";

const esc = (v: unknown) => {
  const s = v === null || v === undefined ? "" : typeof v === "object" && !(v instanceof Date) ? JSON.stringify(v) : v instanceof Date ? v.toISOString() : String(v);
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export async function GET(req: Request) {
  try {
    await requireUser("audit.read");
    const sp = new URL(req.url).searchParams;
    const rows = await db.auditLog.findMany({
      where: { ...(sp.get("action") ? { action: { contains: sp.get("action")! } } : {}), ...(sp.get("entityType") ? { entityType: sp.get("entityType")! } : {}) },
      orderBy: { createdAt: "desc" },
      take: 50_000,
    });
    const lines = ["created_at,actor_id,actor_type,action,entity_type,entity_id,before,after", ...rows.map((r) => [r.createdAt, r.actorId, r.actorType, r.action, r.entityType, r.entityId, r.before, r.after].map(esc).join(","))];
    return new Response(lines.join("\n"), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="audit-${new Date().toISOString().slice(0, 10)}.csv"` } });
  } catch (e) {
    return handleError(e);
  }
}
