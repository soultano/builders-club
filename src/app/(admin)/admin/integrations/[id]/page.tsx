import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/admin/action-form";
import { AdminPageTitle } from "@/components/admin/page-title";
import { Badge, Card, Table, Td } from "@/components/ui/primitives";
import { requirePageUser } from "@/lib/auth/guard";
import { db } from "@/lib/database/client";
import { getProvider } from "@/modules/integrations/registry";
import { saveConfigAction, syncAction, testAction } from "../actions";

const input = "w-full rounded-card border border-line bg-bg px-3 py-2 text-sm";

export default async function IntegrationDetail({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePageUser("integrations.read");
  const { id } = await params;
  const i = await db.integration.findUnique({ where: { id }, include: { credentials: { select: { key: true, updatedAt: true } } } });
  if (!i) notFound();
  const p = getProvider(i.provider);
  const [logs, metrics, projects, channels] = await Promise.all([
    db.integrationSyncLog.findMany({ where: { integrationId: id }, orderBy: { startedAt: "desc" }, take: 20 }),
    db.integrationMetric.findMany({ where: { integrationId: id }, orderBy: { date: "desc" }, take: 30 }),
    db.project.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    db.mediaChannel.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  const cfg = (i.config as Record<string, unknown>) ?? {};
  const can = (x: string) => user.permissions.includes(x as never);
  const credSet = new Set(i.credentials.map((c) => c.key));

  return (
    <>
      <AdminPageTitle title={i.name} description={<>Provider <code>{i.provider}</code> · {i.type} · auth {i.authMethod} · <Badge>{i.status}</Badge></>} actions={<Link href="/admin/integrations" className="text-sm underline">← Integrations</Link>} />
      {p && (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card><h2 className="text-sm font-semibold">Available data</h2><ul className="mt-2 list-inside list-disc text-sm">{p.availableData.map((x) => <li key={x}>{x}</li>)}</ul></Card>
          <Card><h2 className="text-sm font-semibold">Required permissions</h2><ul className="mt-2 list-inside list-disc text-sm">{p.permissions.map((x) => <li key={x}>{x}</li>)}</ul></Card>
          <Card><h2 className="text-sm font-semibold">Limitations</h2><ul className="mt-2 list-inside list-disc text-sm">{p.limitations.map((x) => <li key={x}>{x}</li>)}</ul><a className="mt-2 block text-xs underline" href={p.docsUrl} target="_blank" rel="noreferrer">Official docs</a></Card>
        </div>
      )}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-semibold">Configuration</h2>
          {can("integrations.write") ? (
            <ActionForm action={saveConfigAction.bind(null, id)}>
              {p?.configFields?.map((f) => (
                <div key={f.key} className="space-y-1"><label className="text-sm font-medium" htmlFor={`cfg_${f.key}`}>{f.label}{f.required ? " *" : ""}</label><input id={`cfg_${f.key}`} name={`cfg_${f.key}`} defaultValue={String(cfg[f.key] ?? "")} placeholder={f.placeholder} className={input} /></div>
              ))}
              {p?.credentials.map((c) => (
                <div key={c.key} className="space-y-1">
                  <label className="text-sm font-medium" htmlFor={`cred_${c.key}`}>{c.label}</label>
                  <input id={`cred_${c.key}`} name={`cred_${c.key}`} type="password" autoComplete="off" placeholder={credSet.has(c.key) ? "•••• stored (encrypted) — leave empty to keep" : c.envVar ? `not stored — falls back to env ${c.envVar}${process.env[c.envVar] ? " (set)" : " (not set)"}` : "not set"} className={input} />
                </div>
              ))}
              <div className="space-y-1"><label className="text-sm font-medium" htmlFor="syncFrequencyMinutes">Sync every (minutes, empty = manual only)</label><input id="syncFrequencyMinutes" name="syncFrequencyMinutes" defaultValue={i.syncFrequencyMinutes ?? ""} className={input} /></div>
              <div className="space-y-1"><label className="text-sm font-medium" htmlFor="projectId">Linked project</label><select id="projectId" name="projectId" defaultValue={i.projectId ?? ""} className={input}><option value="">—</option>{projects.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
              <div className="space-y-1"><label className="text-sm font-medium" htmlFor="channelId">Linked media channel (metrics snapshot target)</label><select id="channelId" name="channelId" defaultValue={i.channelId ?? ""} className={input}><option value="">—</option>{channels.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
              <div className="flex items-center gap-2"><input id="isEnabled" name="isEnabled" type="checkbox" defaultChecked={i.isEnabled} /><label htmlFor="isEnabled" className="text-sm">Enabled</label></div>
            </ActionForm>
          ) : <pre className="text-xs">{JSON.stringify(cfg, null, 2)}</pre>}
        </Card>
        <Card>
          <h2 className="mb-3 font-semibold">Connection & sync</h2>
          <dl className="mb-4 grid grid-cols-2 gap-1 text-sm">
            <dt className="text-muted">Last sync</dt><dd>{i.lastSyncAt?.toISOString().slice(0, 16).replace("T", " ") ?? "never"}</dd>
            <dt className="text-muted">Last success</dt><dd>{i.lastSuccessAt?.toISOString().slice(0, 16).replace("T", " ") ?? "never"}</dd>
            <dt className="text-muted">Next scheduled</dt><dd>{i.nextSyncAt?.toISOString().slice(0, 16).replace("T", " ") ?? "—"}</dd>
            <dt className="text-muted">Consecutive failures</dt><dd>{i.consecutiveFailures}</dd>
            <dt className="text-muted">Last error</dt><dd className="break-words text-xs">{i.lastError ?? "—"}</dd>
          </dl>
          {can("integrations.sync") && (
            <div className="flex flex-wrap gap-4">
              {p?.testConnection ? <ActionForm action={testAction.bind(null, id)} submitLabel="Test connection"><span /></ActionForm> : <p className="text-sm text-muted">No automated connection test for this provider.</p>}
              {p?.syncData && <ActionForm action={syncAction.bind(null, id)} submitLabel="Sync now"><span /></ActionForm>}
            </div>
          )}
        </Card>
      </div>
      <h2 className="mb-2 mt-8 text-lg font-semibold">Sync logs</h2>
      <Table head={["Started", "Trigger", "Status", "Fetched", "Written", "Attempt", "Error"]}>
        {logs.length === 0 && <tr><Td className="text-muted">No syncs yet.</Td></tr>}
        {logs.map((l) => <tr key={l.id}><Td>{l.startedAt.toISOString().slice(0, 19).replace("T", " ")}</Td><Td>{l.trigger}</Td><Td><Badge>{l.status}</Badge></Td><Td>{l.recordsFetched}</Td><Td>{l.recordsWritten}</Td><Td>{l.attempt}</Td><Td className="max-w-md truncate text-xs text-muted">{l.error}</Td></tr>)}
      </Table>
      <h2 className="mb-2 mt-8 text-lg font-semibold">Latest collected metrics</h2>
      <Table head={["Date", "Metric", "Dimension", "Value"]}>
        {metrics.length === 0 && <tr><Td className="text-muted">No metrics collected.</Td></tr>}
        {metrics.map((m) => <tr key={m.id}><Td>{m.date.toISOString().slice(0, 10)}</Td><Td>{m.metricKey}</Td><Td className="text-xs">{m.dimension || "—"}</Td><Td className="tabular-nums">{m.value.toString()}</Td></tr>)}
      </Table>
    </>
  );
}
