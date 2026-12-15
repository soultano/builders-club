/** Deletes every row flagged is_demo = true (and dependent rows). Real data is untouched. */
import "dotenv/config";
import { db } from "@/lib/database/client";
import { recomputeFinancialSummaries } from "@/modules/analytics/service";

async function main() {
  const demoTx = await db.financialTransaction.findMany({ where: { isDemo: true }, select: { id: true } });
  const ids = demoTx.map((t) => t.id);
  await db.goalContribution.deleteMany({ where: { OR: [{ isDemo: true }, { transactionId: { in: ids } }] } });
  await db.financialAllocation.deleteMany({ where: { transactionId: { in: ids } } });
  await db.financialTransaction.updateMany({ where: { id: { in: ids } }, data: { reversesId: null } });
  await db.financialTransaction.deleteMany({ where: { isDemo: true } });
  await db.financialTransactionProposal.deleteMany({ where: { proposedBy: { endsWith: "-demo" } } });
  await db.article.deleteMany({ where: { isDemo: true } });
  await db.donationCampaign.deleteMany({ where: { isDemo: true } });
  await db.serviceOrder.deleteMany({ where: { isDemo: true } });
  await db.client.deleteMany({ where: { isDemo: true } });
  await db.lead.deleteMany({ where: { name: { startsWith: "[DEMO]" } } });
  await db.service.deleteMany({ where: { isDemo: true } });
  await db.mediaChannel.deleteMany({ where: { isDemo: true } });
  await db.goalMilestone.deleteMany({ where: { goal: { slug: "ai-workstation" }, title: { in: ["25%", "50%", "100%"] } } });
  await db.goalProgressHistory.deleteMany({});
  await db.project.deleteMany({ where: { isDemo: true } });
  await recomputeFinancialSummaries();
  console.log("Demo data removed.");
}
main().finally(() => db.$disconnect());
