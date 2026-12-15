"use client";
import { useActionState } from "react";
import { submitAdvertisingInquiry, submitContact, submitPartnership, type FormState } from "@/modules/public-forms/actions";
import { Button, Card } from "@/components/ui/primitives";

export type FormLabels = {
  name: string; email: string; phone: string; telegram: string; message: string; company: string; topic: string;
  submit: string; sending: string; sent: string; error: string; rateLimited: string; invalid: string; contactRequired: string;
  budget: string; currency: string; desiredDate: string; quantity: string; placement: string; selectPlacement: string;
  trackingCode: string; orderNote: string;
};

const initial: FormState = { status: "idle" };
const inputCls = "w-full rounded-card border border-line bg-bg px-3 py-2 text-sm focus:border-fg focus:outline-none";

function Field({ name, label, error, type = "text", required, textarea, children }: { name: string; label: string; error?: string; type?: string; required?: boolean; textarea?: boolean; children?: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-muted">
        {label}
        {required && " *"}
      </span>
      {children ?? (textarea ? <textarea name={name} required={required} rows={5} className={inputCls} /> : <input name={name} type={type} required={required} className={inputCls} />)}
      {error && <span className="text-xs text-negative">{error}</span>}
    </label>
  );
}

function Status({ state, l }: { state: FormState; l: FormLabels }) {
  if (state.status === "ok")
    return (
      <p role="status" className="rounded-card border border-line bg-surface p-3 text-sm">
        {l.sent}
        {state.trackingCode && (
          <>
            {" "}
            {l.trackingCode}: <strong className="font-mono">{state.trackingCode}</strong>
          </>
        )}
      </p>
    );
  if (state.status === "error")
    return (
      <p role="alert" className="rounded-card border border-fg p-3 text-sm">
        {state.code === "rate_limited" ? l.rateLimited : state.code === "invalid" ? l.invalid : state.code === "contact_required" ? l.contactRequired : l.error}
      </p>
    );
  return null;
}

const Honeypot = () => (
  <div aria-hidden className="absolute -left-[9999px]">
    <label>
      Website <input name="website" tabIndex={-1} autoComplete="off" />
    </label>
  </div>
);

export function LeadForm({ kind, labels: l, locale }: { kind: "contact" | "partnership"; labels: FormLabels; locale: string }) {
  const [state, action, pending] = useActionState(kind === "contact" ? submitContact : submitPartnership, initial);
  const e = state.fieldErrors ?? {};
  return (
    <Card>
      <form action={action} className="relative grid gap-4 sm:grid-cols-2">
        <Honeypot />
        <input type="hidden" name="locale" value={locale} />
        <Field name="name" label={l.name} required error={e.name} />
        <Field name="company" label={l.company} error={e.company} />
        <Field name="email" label={l.email} type="email" error={e.email} />
        <Field name="phone" label={l.phone} type="tel" error={e.phone} />
        <Field name="telegram" label={l.telegram} error={e.telegram} />
        <Field name="topic" label={l.topic} error={e.topic} />
        <div className="sm:col-span-2">
          <Field name="message" label={l.message} textarea required error={e.message} />
        </div>
        <div className="flex flex-col gap-3 sm:col-span-2">
          <Status state={state} l={l} />
          <Button type="submit" disabled={pending} className="self-start">
            {pending ? l.sending : l.submit}
          </Button>
        </div>
      </form>
    </Card>
  );
}

export function AdInquiryForm({ labels: l, options, locale }: { labels: FormLabels; options: { id: string; label: string }[]; locale: string }) {
  const [state, action, pending] = useActionState(submitAdvertisingInquiry, initial);
  const e = state.fieldErrors ?? {};
  return (
    <Card>
      <form action={action} className="relative grid gap-4 sm:grid-cols-2">
        <Honeypot />
        <input type="hidden" name="locale" value={locale} />
        <div className="sm:col-span-2">
          <Field name="inventoryId" label={l.placement} error={e.inventoryId}>
            <select name="inventoryId" className={inputCls} defaultValue="">
              <option value="">{l.selectPlacement}</option>
              {options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field name="name" label={l.name} required error={e.name} />
        <Field name="company" label={l.company} error={e.company} />
        <Field name="email" label={l.email} type="email" error={e.email} />
        <Field name="telegram" label={l.telegram} error={e.telegram} />
        <Field name="phone" label={l.phone} type="tel" error={e.phone} />
        <Field name="desiredDate" label={l.desiredDate} type="date" error={e.desiredDate} />
        <Field name="quantity" label={l.quantity} error={e.quantity}>
          <input name="quantity" type="number" min={1} max={100} defaultValue={1} className={inputCls} />
        </Field>
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <Field name="budget" label={l.budget} type="number" error={e.budget} />
          <Field name="currency" label={l.currency}>
            <select name="currency" className={inputCls} defaultValue="USD">
              <option>USD</option>
              <option>UZS</option>
            </select>
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field name="message" label={l.message} textarea error={e.message} />
        </div>
        <div className="flex flex-col gap-3 sm:col-span-2">
          <p className="text-xs text-muted">{l.orderNote}</p>
          <Status state={state} l={l} />
          <Button type="submit" disabled={pending} className="self-start">
            {pending ? l.sending : l.submit}
          </Button>
        </div>
      </form>
    </Card>
  );
}
