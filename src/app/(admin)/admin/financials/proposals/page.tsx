import Link from "next/link";
import { ConfirmButton } from "@/components/admin/action-form";
import { AdminPageTitle } from "@/components/admin/page-title";
import { Badge, Table, Td } from "@/components/ui/primitives";
import { requirePageUser } from "@/lib/auth/guard";
import { db } from "@/lib/database/client";
import { approveProposalAction, rejectProposalAction } from "../actions";

export default async function Proposals({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await requirePageUser("finance.read");
  const { error } = await searchParams;
  const rows = await db.financialTransactionProposal.findMany({ orderBy: [{ status: "asc" }, { createdAt: "desc" }], take: 200, include: { reviewer: { select: { name: true } } } });
  const canApprove = user.permissions.includes("finance.approve");
  return (
    <>
      <AdminPageTitle title="Transaction proposals" description="Integrations and AI agents can only SUGGEST ledger rows. Nothing reaches the ledger until a person with finance.approve approves it." actions={<Link href="/admin/financials" className="text-sm underline">← Ledger</Link>} />
      {error && <p role="alert" className="mb-4 rounded-card border border-fg p-3 text-sm">{error}</p>}
      <Table head={["Created", "Proposed by", "Payload", "Reason", "Status", ""]}>
        {rows.length === 0 && <tr><Td className="text-muted">No proposals.</Td></tr>}
        {rows.map((p) => (
          <tr key={p.id}>
            <Td>{p.createdAt.toISOString().slice(0, 16).replace("T", " ")}</Td>
            <Td>{p.proposedBy}</Td>
            <Td><pre className="max-w-md overflow-x-auto whitespace-pre-wrap text-xs">{JSON.stringify(p.payload, null, 1)}</pre></Td>
            <Td className="max-w-xs">{p.reason}</Td>
            <Td><Badge>{p.status}</Badge>{p.reviewer && <div className="text-xs text-muted">by {p.reviewer.name}</div>}{p.resultTxId && <Link className="block text-xs underline" href={`/admin/financials/${p.resultTxId}`}>ledger row</Link>}</Td>
            <Td>
              {canApprove && p.status === "PENDING" && (
                <div className="flex gap-2">
                  <ConfirmButton action={approveProposalAction.bind(null, p.id)} label="Approve" variant="primary" confirmText="Post this proposal to the ledger as an UNVERIFIED transaction?" />
                  <ConfirmButton action={rejectProposalAction.bind(null, p.id)} label="Reject" confirmText="Reject this proposal?" />
                </div>
              )}
            </Td>
          </tr>
        ))}
      </Table>
    </>
  );
}
