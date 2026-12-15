import type { Dictionary } from "@/lib/i18n/get-dictionary";
import type { FormLabels } from "./forms";

export function formLabels(t: Dictionary): FormLabels {
  return {
    name: t.common.name, email: t.common.email, phone: t.common.phone, telegram: t.common.telegram, message: t.common.message,
    company: t.forms.company, topic: t.forms.topic, submit: t.common.submit, sending: t.common.sending, sent: t.common.sent,
    error: t.common.error, rateLimited: t.forms.rateLimited, invalid: t.forms.invalid, contactRequired: t.forms.contactRequired,
    budget: t.forms.budget, currency: t.forms.currency, desiredDate: t.forms.desiredDate, quantity: t.forms.quantity,
    placement: t.forms.placement, selectPlacement: t.forms.selectPlacement, trackingCode: t.pages.advertising.trackingCode,
    orderNote: t.pages.advertising.orderNote,
  };
}
