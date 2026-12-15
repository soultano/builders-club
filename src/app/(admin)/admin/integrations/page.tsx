import Link from "next/link";
import { AdminPageTitle } from "@/components/admin/page-title";
import { Badge, Table, Td } from "@/components/ui/primitives";
import { requirePageUser } from "@/lib/auth/guard";
import { db } from "@/lib/database/client";
import { getProvider } from "@/modules/integrations/registry";

function freshness(d: Date | null, freqMin: number | null) {
  if (!d) return "never";
  const ageMin = (Date.now() - d.getTime()) / 60000;
  const label = ageMin < 60 ? `${Math.round(ageMin)}m ago` : ageMin < 2880 ? `${Math.round(ageMin / 60)}h ago` : `${Math.round(ageMin / 1440)}d ago`;
  return freqMin && ageMin > freqMin * 2 ? `${label} (stale)` : label;
}

export default async function IntegrationsPage() {
  await requirePageUser("integrations.read");
  const rows = await db.integration.findMany({ orderBy: [{ status: "asc" }, { name: "asc" }], include: { project: { select: { name: true } }, channel: { select: { name: true } } } });
  return (
    <>
      <AdminPageTitle
        title="Integrations"
        description="Capability registry. Status reflects reality: NOT_CONNECTED until a connection test succeeds. Money events from integrations become proposals — never ledger rows."
      />
      <Table head={["Integration", "Type", "Auth", "Implementation", "Capabilities", "Status", "Last success", "Last error", "Linked to"]}>
        {rows.map((i) => {
          const p = getProvider(i.provider);
          return (
            <tr key={i.id}>
              <Td><Link href={`/admin/integrations/${i.id}`} className="font-medium underline-offset-2 hover:underline">{i.name}</Link><div className="text-xs text-muted">{i.provider}</div></Td>
              <Td>{i.type}</Td>
              <Td>{i.authMethod}</Td>
              <Td><Badge tone="outline">{p?.implementation ?? "UNKNOWN"}</Badge></Td>
              <Td className="text-xs">{p?.capabilities.join(", ")}</Td>
              <Td><Badge tone={i.status === "CONNECTED" ? "solid" : "default"}>{i.status}</Badge></Td>
              <Td className="whitespace-nowrap text-xs">{freshness(i.lastSuccessAt, i.syncFrequencyMinutes)}</Td>
              <Td className="max-w-xs truncate text-xs text-muted">{i.lastError}</Td>
              <Td className="text-xs">{i.project?.name ?? i.channel?.name ?? "—"}</Td>
            </tr>
          );
        })}
      </Table>
    </>
  );
}
