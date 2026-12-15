import "server-only";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AuthError } from "@/lib/auth/guard";
import { FinanceError } from "@/modules/finance/service";
import { toJsonSafe } from "@/lib/utils/json";

/** Consistent JSON envelope for every API route: { data } | { error: { code, message } } */
export function ok(data: unknown, init?: ResponseInit) {
  return NextResponse.json({ data: toJsonSafe(data) }, init);
}

export function fail(status: number, code: string, message: string, details?: unknown) {
  return NextResponse.json({ error: { code, message, details } }, { status });
}

export function handleError(e: unknown) {
  if (e instanceof AuthError) return fail(e.status, e.status === 401 ? "unauthenticated" : "forbidden", e.message);
  if (e instanceof ZodError) return fail(422, "validation_error", "Invalid input", e.issues);
  if (e instanceof FinanceError) return fail(422, "finance_rule", e.message);
  console.error(e);
  return fail(500, "internal_error", "Internal error");
}

/** CSRF defence for cookie-authenticated mutation endpoints: same-origin only. */
export function assertSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (!origin || !host || new URL(origin).host !== host) throw new AuthError(403, "Cross-origin request rejected");
}

/** Bearer check for cron / machine endpoints. */
export function assertCronSecret(req: Request) {
  const secret = process.env.CRON_SECRET;
  const got = req.headers.get("authorization");
  if (!secret || got !== `Bearer ${secret}`) throw new AuthError(401, "Invalid cron secret");
}
