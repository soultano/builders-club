import Link from "next/link";
import { Badge, cx, Table, Td } from "@/components/ui/primitives";
import { formatMoney } from "@/lib/currency/convert";
import type { listLedger } from "@/modules/finance/queries";

type Rows = Awaited<ReturnType<typeof listLedger>>["rows"];

export function LedgerTable({ rows }: { rows: Rows }) {
  return (
    <Table head={["Date", "Type", "Project", "Amount", "Base", "Payment", "Verification", "Notes"]}>
      {rows.length === 0 && <tr><Td className="text-muted">No transactions.</Td></tr>}
      {rows.map((t) => (
        <tr key={t.id} className={cx(t.isDemo && "demo-stripe", t.reversedBy && "opacity-60")}>
          <Td><Link className="underline-offset-2 hover:underline" href={`/admin/financials/${t.id}`}>{t.occurredAt.toISOString().slice(0, 10)}</Link></Td>
          <Td><Badge>{t.type}</Badge>{t.reversesId && <span className="ml-1"><Badge tone="solid">reversal</Badge></span>}</Td>
          <Td>{t.project?.name ?? <span className="text-muted">ecosystem</span>}</Td>
          <Td className="whitespace-nowrap tabular-nums">{t.reversesId ? "−" : ""}{formatMoney(t.amount.toString(), t.currency, "en")}</Td>
          <Td className="whitespace-nowrap tabular-nums text-muted">{formatMoney(t.amountBase.toString(), t.baseCurrency, "en")}</Td>
          <Td>{t.paymentStatus}{!t.settledAt && <span className="text-muted"> · unsettled</span>}</Td>
          <Td>{t.verificationStatus}</Td>
          <Td className="max-w-xs truncate text-muted">{t.reversedBy ? "reversed · " : ""}{t.isDemo ? "DEMO · " : ""}{t.description ?? ""}</Td>
        </tr>
      ))}
    </Table>
  );
}
