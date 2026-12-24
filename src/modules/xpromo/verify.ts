import "server-only";
import { createPublicKey, verify as edVerify } from "node:crypto";
import { verifyInitData, type InitUser } from "@/modules/nardy/auth";
import { botIds, type XpromoGame } from "./games";

/** Telegram's Ed25519 key for third-party validation of Mini App initData (production). */
const TELEGRAM_PUBLIC_KEY_HEX = "e7bf03a2fa4602af4580703d88dda5bb59f32ed8b02a56c187fe7d34caed242d";
const MAX_AGE_SECONDS = 24 * 3600;

const spki = (hex: string) =>
  createPublicKey({ key: Buffer.concat([Buffer.from("302a300506032b6570032100", "hex"), Buffer.from(hex, "hex")]), format: "der", type: "spki" });
let tgKey: ReturnType<typeof createPublicKey> | null = null;

/**
 * Check initData of another bot's Mini App with the `signature` field (no bot token needed):
 * https://core.telegram.org/bots/webapps#validating-data-for-third-party-use
 */
export function verifyThirdParty(initData: string, botId: string, now = Date.now(), keyHex = TELEGRAM_PUBLIC_KEY_HEX): InitUser | null {
  const params = new URLSearchParams(initData);
  const sig = params.get("signature");
  if (!sig || !/^[A-Za-z0-9_-]{80,90}={0,2}$/.test(sig)) return null;
  const lines: string[] = [];
  for (const [k, v] of params) if (k !== "hash" && k !== "signature") lines.push(`${k}=${v}`);
  lines.sort();
  const data = Buffer.from(`${botId}:WebAppData\n${lines.join("\n")}`);
  const key = keyHex === TELEGRAM_PUBLIC_KEY_HEX ? (tgKey ??= spki(keyHex)) : spki(keyHex);
  let ok = false;
  try {
    ok = edVerify(null, data, key, Buffer.from(sig, "base64url"));
  } catch {
    return null;
  }
  if (!ok) return null;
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

/** Local end-to-end tests sign initData with their own key; never in production. */
const testKey = () => (process.env.NODE_ENV !== "production" && process.env.XPROMO_TEST_PUBKEY) || null;

/** Which of our games signed this initData, and for whom. */
export function identify(initData: string | null | undefined, hint?: XpromoGame): { game: XpromoGame; user: InitUser } | null {
  if (!initData || initData.length > 4096) return null;
  const nardy = verifyInitData(initData);
  if (nardy) return { game: "nardy", user: nardy };
  const ids = botIds();
  const order = (Object.keys(ids) as XpromoGame[]).sort((a, b) => (a === hint ? -1 : b === hint ? 1 : 0));
  for (const game of order) {
    const user = verifyThirdParty(initData, ids[game]!, Date.now(), testKey() ?? TELEGRAM_PUBLIC_KEY_HEX);
    if (user) return { game, user };
  }
  return null;
}
