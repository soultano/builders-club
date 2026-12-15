import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmButton } from "@/components/admin/action-form";
import { AdminPageTitle } from "@/components/admin/page-title";
import { ResourceForm } from "@/components/admin/resource-form";
import { requirePageUser } from "@/lib/auth/guard";
import { db } from "@/lib/database/client";
import { delegate, relationOptions } from "@/modules/admin/crud";
import { getResource } from "@/modules/admin/resources";
import { deleteResourceAction, saveResourceAction } from "../actions";

export default async function EditResource({ params, searchParams }: { params: Promise<{ resource: string; id: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  const { resource, id } = await params;
  const r = getResource(resource);
  if (!r) notFound();
  const user = await requirePageUser(r.read);
  const row = await delegate(r.model).findUnique({ where: { id } });
  if (!row) notFound();
  const [options, history, sp] = await Promise.all([
    relationOptions(r),
    db.auditLog.findMany({ where: { entityType: r.model, entityId: id }, orderBy: { createdAt: "desc" }, take: 10, include: { actor: { select: { name: true } } } }),
    searchParams,
  ]);
  const canWrite = user.permissions.includes(r.write);
  const canDelete = r.remove && user.permissions.includes(r.remove);
  const label = String(row[r.labelField] ?? id);
  return (
    <>
      <AdminPageTitle
        title={`${r.singular}: ${label}`}
        description={r.description}
        actions={
          <>
            <Link href={`/admin/${r.key}`} className="self-center text-sm underline">← Back to list</Link>
            {canDelete && <ConfirmButton action={deleteResourceAction.bind(null, r.key, id)} label="Delete" confirmText={`Delete this ${r.singular.toLowerCase()} permanently? This is recorded in the audit log.`} />}
          </>
        }
      />
      {sp.saved && <p className="mb-4 rounded-card border border-line bg-surface p-3 text-sm">Saved.</p>}
      {sp.error && <p role="alert" className="mb-4 rounded-card border border-fg p-3 text-sm">{sp.error}</p>}
      {canWrite ? <ResourceForm r={r} row={row} options={options} action={saveResourceAction.bind(null, r.key, id)} /> : <p className="text-sm text-muted">Read-only: you do not have {r.write}.</p>}
      <section className="mt-10 max-w-3xl">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Change history</h2>
        <ul className="mt-2 divide-y divide-line text-sm">
          {history.map((h) => <li key={h.id} className="py-2">{h.createdAt.toISOString().slice(0, 16).replace("T", " ")} · {h.action} · {h.actor?.name ?? h.actorType}</li>)}
          {history.length === 0 && <li className="py-2 text-muted">No changes recorded.</li>}
        </ul>
      </section>
    </>
  );
}
