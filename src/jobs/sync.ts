/** CLI: run due integration syncs.  npm run jobs:sync  (production uses /api/cron/sync) */
import "dotenv/config";
import { db } from "@/lib/database/client";
import { runDueSyncs } from "@/modules/integrations/sync";

runDueSyncs()
  .then((r) => console.log(JSON.stringify(r, null, 2)))
  .finally(() => db.$disconnect());
