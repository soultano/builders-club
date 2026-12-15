import { z } from "zod";

export const TRANSACTION_TYPES = [
  "REVENUE", "EXPENSE", "DONATION", "FOUNDER_CONTRIBUTION", "INVESTMENT", "TRANSFER", "SAVINGS_ALLOCATION",
] as const;

const money = z
  .union([z.string(), z.number()])
  .transform((v) => String(v).replace(/\s/g, "").replace(",", "."))
  .refine((v) => /^\d+(\.\d{1,4})?$/.test(v) && Number(v) > 0, "Amount must be a positive number (max 4 decimals)");

const optionalId = z.preprocess((v) => (v === "" || v === null ? undefined : v), z.string().min(1).optional());
const optionalText = z.preprocess((v) => (v === "" || v === null ? undefined : v), z.string().max(2000).optional());
const optionalDate = z.preprocess((v) => (v === "" || v === null ? undefined : v), z.coerce.date().optional());

export const transactionInputSchema = z
  .object({
    projectId: optionalId,
    type: z.enum(TRANSACTION_TYPES),
    amount: money,
    currency: z.string().length(3).or(z.literal("USDT")).transform((v) => v.toUpperCase()),
    occurredAt: z.coerce.date(),
    settledAt: optionalDate,
    revenueSourceId: optionalId,
    expenseCategoryId: optionalId,
    financialCategoryId: optionalId,
    source: optionalText,
    description: optionalText,
    publicDescription: optionalText,
    paymentStatus: z.enum(["PENDING", "PAID", "FAILED", "REFUNDED", "CANCELLED"]).default("PAID"),
    externalProvider: optionalText,
    externalReference: optionalText,
    isRecurring: z.coerce.boolean().default(false),
    recurrenceRule: optionalText,
    counterpartyProjectId: optionalId,
    /** Optional manual rate override (currency → base). Otherwise looked up. */
    exchangeRate: z.preprocess((v) => (v === "" || v === null ? undefined : v), z.coerce.number().positive().optional()),
  })
  .superRefine((v, ctx) => {
    if (v.type === "TRANSFER") {
      if (!v.projectId || !v.counterpartyProjectId)
        ctx.addIssue({ code: "custom", path: ["counterpartyProjectId"], message: "Transfers need source and destination projects" });
      else if (v.projectId === v.counterpartyProjectId)
        ctx.addIssue({ code: "custom", path: ["counterpartyProjectId"], message: "Source and destination must differ" });
    }
    if (v.type !== "EXPENSE" && v.expenseCategoryId)
      ctx.addIssue({ code: "custom", path: ["expenseCategoryId"], message: "Expense category only applies to expenses" });
    if (v.type !== "REVENUE" && v.revenueSourceId)
      ctx.addIssue({ code: "custom", path: ["revenueSourceId"], message: "Revenue source only applies to revenue" });
    if (v.paymentStatus === "PAID" && !v.settledAt) v.settledAt = v.occurredAt;
  });

export type TransactionInput = z.infer<typeof transactionInputSchema>;
