import "server-only";
import { db } from "@/lib/database/client";
import type { Prisma } from "@/generated/prisma/client";
import { toJsonSafe } from "@/lib/utils/json";

type Tx = Prisma.TransactionClient | typeof db;

/** Append-only audit trail. Call inside the same DB transaction as the change. */
export async function audit(
  tx: Tx,
  entry: {
    actorId?: string | null;
    actorType?: "USER" | "SYSTEM" | "INTEGRATION" | "AI_AGENT";
    action: string;
    entityType: string;
    entityId?: string | null;
    before?: unknown;
    after?: unknown;
  },
) {
  await tx.auditLog.create({
    data: {
      actorId: entry.actorId ?? null,
      actorType: entry.actorType ?? "USER",
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId ?? null,
      before: entry.before === undefined ? undefined : toJsonSafe<Prisma.InputJsonValue>(entry.before),
      after: entry.after === undefined ? undefined : toJsonSafe<Prisma.InputJsonValue>(entry.after),
    },
  });
}
