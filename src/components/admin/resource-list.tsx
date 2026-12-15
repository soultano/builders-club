import Link from "next/link";
import { Badge, buttonClass, cx, Table, Td } from "@/components/ui/primitives";
import { formatCell, listRows, relationOptions, type ListParams } from "@/modules/admin/crud";
import type { ResourceConfig } from "@/modules/admin/resources";

const inputCls = "rounded-card border border-line bg-bg px-2 py-1.5 text-sm";

/** Generic list: search, filters, date range, sorting, pagination, CSV export. */
export async function ResourceList({ r, params, canWrite }: { r: ResourceConfig; params: ListParams; canWrite: boolean }) {
  const [{ rows, total, page, pageSize, sortField, dir }, rel] = await Promise.all([listRows(r, params), relationOptions(r)]);
  const relMaps = Object.fromEntries(Object.entries(rel).map(([k, v]) => [k, new Map(v.map((o) => [o.value, o.label]))]));
  const cols = r.fields.filter((f) => f.list);
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const qs = (over: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...params, ...over })) if (v) u.set(k, v);
    return `?${u.toString()}`;
  };
  const exportQs = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <div className="space-y-4">
      <form className="flex flex-wrap items-end gap-2" method="get">
        {r.fields.some((f) => f.searchable) && <input name="q" defaultValue={params.q} placeholder="Search…" className={cx(inputCls, "w-56")} />}
        {r.fields.filter((f) => f.filterable).map((f) => (
          <select key={f.name} name={`f_${f.name}`} defaultValue={params[`f_${f.name}`] ?? ""} className={inputCls} aria-label={f.label}>
            <option value="">{f.label}: all</option>
            {f.type === "boolean"
              ? ["true", "false"].map((o) => <option key={o} value={o}>{o === "true" ? "yes" : "no"}</option>)
              : f.type === "relation"
                ? (rel[f.name] ?? []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)
                : (f.options ?? []).map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        ))}
        {r.dateField && (
          <>
            <input type="date" name="from" defaultValue={params.from} className={inputCls} aria-label="From" />
            <input type="date" name="to" defaultValue={params.to} className={inputCls} aria-label="To" />
          </>
        )}
        <button className={buttonClass("secondary")} type="submit">Apply</button>
        <Link href={`/admin/${r.key}`} className="px-2 text-sm underline">Reset</Link>
        <div className="ml-auto flex gap-2">
          <a href={`/api/admin/export/${r.key}?${exportQs}`} className={buttonClass("secondary")}>Export CSV</a>
          {canWrite && <Link href={`/admin/${r.key}/new`} className={buttonClass("primary")}>New {r.singular.toLowerCase()}</Link>}
        </div>
      </form>

      <Table head={cols.map((c) => {
        const active = sortField === c.name;
        return (
          <Link key={c.name} href={qs({ sort: c.name, dir: active && dir === "asc" ? "desc" : "asc", page: undefined })} className="hover:underline">
            {c.label}{active ? (dir === "asc" ? " ↑" : " ↓") : ""}
          </Link>
        );
      }).concat([<span key="_">&nbsp;</span>])}>
        {rows.length === 0 && (
          <tr><Td className="text-muted">No records match.</Td></tr>
        )}
        {rows.map((row) => (
          <tr key={String(row.id)} className={cx(row.isDemo === true && "demo-stripe")}>
            {cols.map((c, i) => {
              const v = formatCell(c, row[c.name], relMaps[c.name]);
              return (
                <Td key={c.name}>
                  {i === 0 ? <Link href={`/admin/${r.key}/${row.id}`} className="font-medium underline-offset-2 hover:underline">{v || "(empty)"}</Link> : c.type === "select" && v ? <Badge>{v}</Badge> : v}
                  {i === 0 && row.isDemo === true && <span className="ml-2"><Badge tone="outline">demo</Badge></span>}
                </Td>
              );
            })}
            <Td><Link href={`/admin/${r.key}/${row.id}`} className="text-xs underline">Open</Link></Td>
          </tr>
        ))}
      </Table>

      <div className="flex items-center justify-between text-sm text-muted">
        <span>{total} record{total === 1 ? "" : "s"} · page {page} / {pages}</span>
        <div className="flex gap-2">
          {page > 1 && <Link className={buttonClass("secondary")} href={qs({ page: String(page - 1) })}>← Prev</Link>}
          {page < pages && <Link className={buttonClass("secondary")} href={qs({ page: String(page + 1) })}>Next →</Link>}
        </div>
      </div>
    </div>
  );
}
