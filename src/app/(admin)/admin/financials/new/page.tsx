import Link from "next/link";
import { ActionForm } from "@/components/admin/action-form";
import { AdminPageTitle } from "@/components/admin/page-title";
import { TransactionFields } from "@/components/financials/transaction-fields";
import { requirePageUser } from "@/lib/auth/guard";
import { ledgerFormOptions } from "@/modules/finance/queries";
import { createTransactionAction } from "../actions";

export default async function NewTransaction() {
  await requirePageUser("finance.write");
  const options = await ledgerFormOptions();
  return (
    <>
      <AdminPageTitle title="Record transaction" description="Creates an UNVERIFIED ledger row. The original amount, currency and the exchange rate used are stored permanently." actions={<Link href="/admin/financials" className="text-sm underline">← Ledger</Link>} />
      <ActionForm action={createTransactionAction} submitLabel="Record">
        <TransactionFields options={options} />
      </ActionForm>
    </>
  );
}
