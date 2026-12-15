"use client";
import { useActionState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { buttonClass } from "@/components/ui/primitives";

export type FormState = { ok?: boolean; errors?: string[]; message?: string } | null;

/** Wraps a server action, shows validation errors + success message. */
export function ActionForm({ action, children, submitLabel = "Save", className, confirmText }: { action: (prev: FormState, fd: FormData) => Promise<FormState>; children: ReactNode; submitLabel?: string; className?: string; confirmText?: string }) {
  const [state, formAction] = useActionState(action, null);
  return (
    <form
      action={formAction}
      className={className ?? "space-y-4"}
      onSubmit={(e) => {
        if (confirmText && !window.confirm(confirmText)) e.preventDefault();
      }}
    >
      {state?.errors && state.errors.length > 0 && (
        <div role="alert" className="rounded-card border border-fg bg-surface p-3 text-sm">
          <ul className="list-inside list-disc">{state.errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
        </div>
      )}
      {state?.message && <div role="status" className="rounded-card border border-line bg-surface p-3 text-sm">{state.message}</div>}
      {children}
      <Submit label={submitLabel} />
    </form>
  );
}

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={buttonClass("primary")}>
      {pending ? "…" : label}
    </button>
  );
}

/** A single-button form for destructive / important actions with confirmation. */
export function ConfirmButton({ action, label, confirmText, variant = "danger", hidden }: { action: (fd: FormData) => Promise<void>; label: string; confirmText: string; variant?: "danger" | "secondary" | "primary"; hidden?: Record<string, string> }) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm(confirmText)) e.preventDefault();
      }}
    >
      {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <button type="submit" className={buttonClass(variant)}>{label}</button>
    </form>
  );
}
