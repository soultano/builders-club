import Link from "next/link";
import { AdminPageTitle } from "@/components/admin/page-title";
import { buttonClass, Table, Td } from "@/components/ui/primitives";
import { requirePageUser } from "@/lib/auth/guard";
import { db } from "@/lib/database/client";

export default async function AuditLogs({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  await requirePageUser("audit.read");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? 1) || 1);
  const where = {
    ...(sp.action ? { action: { contains: sp.action } } : {}),
    ...(sp.entityType ? { entityType: sp.entityType } : {}),
    ...(sp.from || sp.to ? { createdAt: { ...(sp.from ? { gte: new Date(sp.from) } : {}), ...(sp.to ? { lte: new Date(`${sp.to}T23:59:59Z`) } : {}) } } : {}),
  };
  const [rows, total, types] = await Promise.all([
    db.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * 50, take: 50, include: { actor: { select: { name: true } } } }),
    db.auditLog.count({ where }),
    db.auditLog.findMany({ distinct: ["entityType"], select: { entityType: true } }),
  ]);
  const qs = new URLSearchParams(Object.entries(sp).filter(([k, v]) => v && k !== "page") as [string, string][]).toString();
  const sel = "rounded-card border border-line px-2 py-1.5 text-sm";
  return (
    <>
      <AdminPageTitle title="Audit logs" description="Append-only. Every create/update/delete, reversal, verification, login, export and permission change is recorded." />
      <form className="mb-3 flex flex-wrap gap-2">
        <input name="action" defaultValue={sp.action} placeholder="action contains…" className={sel} />
        <select name="entityType" defaultValue={sp.entityType ?? ""} className={sel}><option value="">entity: all</option>{types.map((t) => <option key={t.entityType}>{t.entityType}</option>)}</select>
        <input type="date" name="from" defaultValue={sp.from} className={sel} /><input type="date" name="to" defaultValue={sp.to} className={sel} />
        <button className={buttonClass("secondary")}>Apply</button>
        <a href={`/api/admin/audit/export?${qs}`} className={buttonClass("secondary")}>Export CSV</a>
      </form>
      <Table head={["When", "Actor", "Action", "Entity", "Details"]}>
        {rows.map((r) => (
          <tr key={r.id}>
            <Td className="whitespace-nowrap">{r.createdAt.toISOString().slice(0, 19).replace("T", " ")}</Td>
            <Td>{r.actor?.name ?? r.actorType}</Td>
            <Td>{r.action}</Td>
            <Td className="text-xs">{r.entityType}<div className="text-muted">{r.entityId}</div></Td>
            <Td><details><summary className="cursor-pointer text-xs underline">diff</summary><pre className="max-w-xl overflow-x-auto text-[11px]">{JSON.stringify({ before: r.before, after: r.after }, null, 1)}</pre></details></Td>
          </tr>
        ))}
      </Table>
      <div className="mt-3 flex justify-between text-sm text-muted"><span>{total} entries · page {page}</span><div className="flex gap-2">{page > 1 && <Link className={buttonClass("secondary")} href={`?${qs}&page=${page - 1}`}>← Prev</Link>}{page * 50 < total && <Link className={buttonClass("secondary")} href={`?${qs}&page=${page + 1}`}>Next →</Link>}</div></div>
    </>
  );
}
