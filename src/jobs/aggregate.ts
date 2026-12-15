/** CLI: rebuild financial summaries.  npm run jobs:aggregate */
import "dotenv/config";
import { db } from "@/lib/database/client";
import { recomputeFinancialSummaries } from "@/modules/analytics/service";

recomputeFinancialSummaries()
  .then((r) => console.log("aggregated", r))
  .finally(() => db.$disconnect());
