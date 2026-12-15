import type { FieldConfig } from "@/modules/admin/resources";

const inputCls = "w-full rounded-card border border-line bg-bg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-fg/20";

function toInputValue(f: FieldConfig, v: unknown): string {
  if (v === null || v === undefined) return f.defaultValue !== undefined && typeof f.defaultValue !== "boolean" ? String(f.defaultValue) : "";
  if (v instanceof Date) return f.type === "datetime" ? v.toISOString().slice(0, 16) : v.toISOString().slice(0, 10);
  if (typeof v === "object") return JSON.stringify(v, (_k, x) => (typeof x === "bigint" ? x.toString() : x), 2);
  return String(v);
}

/** Renders a form control for a resource field. Server component (no JS). */
export function FieldInput({ f, value, options }: { f: FieldConfig; value?: unknown; options?: { value: string; label: string }[] }) {
  const id = `f_${f.name}`;
  const v = toInputValue(f, value);
  const disabled = f.readOnly;
  let control;
  switch (f.type) {
    case "textarea":
    case "json":
      control = <textarea id={id} name={f.name} defaultValue={v} rows={f.type === "json" ? 4 : 5} className={inputCls} disabled={disabled} />;
      break;
    case "boolean":
      control = <input id={id} name={f.name} type="checkbox" defaultChecked={value === undefined || value === null ? f.defaultValue === true : Boolean(value)} className="h-4 w-4" disabled={disabled} />;
      break;
    case "select":
      control = (
        <select id={id} name={f.name} defaultValue={v} className={inputCls} disabled={disabled} required={f.required}>
          {!f.required && <option value="">—</option>}
          {f.options!.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      );
      break;
    case "relation":
      control = (
        <select id={id} name={f.name} defaultValue={v} className={inputCls} disabled={disabled} required={f.required}>
          <option value="">—</option>
          {(options ?? []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      );
      break;
    default:
      control = (
        <input
          id={id}
          name={f.name}
          defaultValue={v}
          disabled={disabled}
          required={f.required}
          className={inputCls}
          inputMode={f.type === "money" || f.type === "number" ? "decimal" : undefined}
          type={f.type === "date" ? "date" : f.type === "datetime" ? "datetime-local" : f.type === "email" ? "email" : f.type === "url" ? "url" : "text"}
        />
      );
  }
  return (
    <div className={f.type === "boolean" ? "flex items-center gap-2" : "space-y-1"}>
      {f.type === "boolean" ? control : null}
      <label htmlFor={id} className="text-sm font-medium">
        {f.label}
        {f.required && <span aria-hidden> *</span>}
      </label>
      {f.type === "boolean" ? null : control}
      {f.help && <p className="text-xs text-muted">{f.help}</p>}
    </div>
  );
}
