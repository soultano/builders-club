import { AuthError } from "@/lib/auth/guard";
import { fail, handleError, ok } from "@/lib/http/api";
import { rateLimit } from "@/lib/auth/rate-limit";
import { safeEqual } from "@/lib/security/crypto";
import { proposeTransaction } from "@/modules/finance/service";

/**
 * Endpoint for AI agents (e.g. an MCP-connected reconciler). Agents can ONLY
 * propose — a human with finance.approve must approve in Admin → Financials → Proposals.
 * Auth: Bearer AGENT_API_TOKEN. Body: { agent: string, reason?: string, transaction: TransactionInput }.
 */
export async function POST(req: Request) {
  try {
    const token = process.env.AGENT_API_TOKEN;
    const got = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
    if (!token || !safeEqual(token, got)) throw new AuthError(401, "Invalid agent token");
    if (!(await rateLimit("agent:proposals", 100, 3600)).ok) return fail(429, "rate_limited", "Too many proposals");
    const body = (await req.json()) as { agent?: string; reason?: string; transaction?: unknown };
    const agent = String(body.agent ?? "unknown").replace(/[^a-z0-9_-]/gi, "").slice(0, 50);
    const p = await proposeTransaction(`ai:${agent}`, body.transaction, body.reason);
    return ok({ id: p.id, status: p.status }, { status: 201 });
  } catch (e) {
    return handleError(e);
  }
}
