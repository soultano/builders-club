import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export type InitUser = {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  photo_url?: string;
  /** startapp payload of a direct Mini App link (signed with the rest of initData) */
  start_param?: string;
};

export function nardyBotToken(): string | undefined {
  return process.env.NARDY_BOT_TOKEN || undefined;
}

const MAX_AGE_SECONDS = 24 * 3600;

/**
 * Verify Telegram Mini App initData (HMAC-SHA256 with key HMAC("WebAppData", botToken)).
 * Returns the Telegram user or null.
 */
export function verifyInitData(initData: string | null, token = nardyBotToken(), now = Date.now()): InitUser | null {
  if (!initData || !token) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash || !/^[0-9a-f]{64}$/.test(hash)) return null;
  const lines: string[] = [];
  for (const [k, v] of params) if (k !== "hash") lines.push(`${k}=${v}`);
  lines.sort();
  const secret = createHmac("sha256", "WebAppData").update(token).digest();
  const calc = createHmac("sha256", secret).update(lines.join("\n")).digest();
  const got = Buffer.from(hash, "hex");
  if (got.length !== calc.length || !timingSafeEqual(got, calc)) return null;
  const authDate = Number(params.get("auth_date"));
  if (!Number.isFinite(authDate) || now / 1000 - authDate > MAX_AGE_SECONDS) return null;
  try {
    const user = JSON.parse(params.get("user") ?? "null") as InitUser | null;
    if (!user || typeof user.id !== "number") return null;
    const sp = params.get("start_param");
    return sp ? { ...user, start_param: sp } : user;
  } catch {
    return null;
  }
}

/** Build signed initData (tests and smoke checks only). */
export function signInitData(user: InitUser, token: string, authDate = Math.floor(Date.now() / 1000)): string {
  const fields: Record<string, string> = { auth_date: String(authDate), user: JSON.stringify(user), query_id: "test" };
  const lines = Object.keys(fields)
    .sort()
    .map((k) => `${k}=${fields[k]}`);
  const secret = createHmac("sha256", "WebAppData").update(token).digest();
  const hash = createHmac("sha256", secret).update(lines.join("\n")).digest("hex");
  const p = new URLSearchParams(fields);
  p.set("hash", hash);
  return p.toString();
}
