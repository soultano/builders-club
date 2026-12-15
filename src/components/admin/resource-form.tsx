import { ActionForm, type FormState } from "@/components/admin/action-form";
import { FieldInput } from "@/components/admin/fields";
import type { ResourceConfig } from "@/modules/admin/resources";

export function ResourceForm({ r, row, options, action }: { r: ResourceConfig; row?: Record<string, unknown> | null; options: Record<string, { value: string; label: string }[]>; action: (prev: FormState, fd: FormData) => Promise<FormState> }) {
  return (
    <ActionForm action={action} className="grid max-w-3xl gap-4 sm:grid-cols-2">
      {r.fields.filter((f) => !f.hideInForm && !(f.readOnly && !row)).map((f) => (
        <div key={f.name} className={f.type === "textarea" || f.type === "json" ? "sm:col-span-2" : undefined}>
          <FieldInput f={f} value={row?.[f.name]} options={options[f.name]} />
        </div>
      ))}
    </ActionForm>
  );
}
