import "server-only";
import { db } from "@/lib/database/client";
import { decryptSecret, encryptSecret } from "@/lib/security/crypto";
import type { Reading } from "./collectors";

/**
 * Threads API (its own OAuth on threads.com, separate from Instagram).
 * code → short-lived token (1 h) → long-lived token (60 days), refreshed by the daily collect.
 * Env (server-only): THREADS_APP_ID, THREADS_APP_SECRET ("Threads App ID/secret" in the Meta app settings).
 * The token is stored AES-GCM encrypted in integration_credentials.
 * views30d = sum of views of posts published in the last 30 days (the account-level "views"
 * metric counts profile visits, not post views).
 */
const GRAPH = "https://graph.threads.com";
const API = `${GRAPH}/v1.0`;
const DAY = 86_400_000;
const SCOPE = "threads_basic,threads_manage_insights";

function app() {
  const id = process.env.THREADS_APP_ID;
  const secret = process.env.THREADS_APP_SECRET;
  if (!id || !secret) throw new Error("THREADS_APP_ID / THREADS_APP_SECRET are not set");
  return { id, secret };
}

export const threadsConfigured = () => Boolean(process.env.THREADS_APP_ID && process.env.THREADS_APP_SECRET);

export function threadsAuthorizeUrl(redirectUri: string, state: string) {
  const { id } = app();
  const u = new URL("https://threads.com/oauth/authorize");
  u.searchParams.set("client_id", id);
  u.searchParams.set("redirect_uri", redirectUri);
  u.searchParams.set("response_type", "code");
  u.searchParams.set("scope", SCOPE);
  u.searchParams.set("state", state);
  return u.toString();
}

async function json<T>(res: Response): Promise<T> {
  const body = (await res.json().catch(() => ({}))) as T & { error?: { message?: string } };
  if (!res.ok || body.error) throw new Error(`Threads API ${res.status}: ${body.error?.message ?? "error"}`);
  return body;
}

type Tok = { access_token: string; expires_in?: number };

/** code → long-lived token → profile; saves one integration. Returns the username. */
export async function connectThreads(code: string, redirectUri: string) {
  const { id, secret } = app();
  const form = new URLSearchParams({ client_id: id, client_secret: secret, code, grant_type: "authorization_code", redirect_uri: redirectUri });
  const short = await json<Tok>(await fetch(`${GRAPH}/oauth/access_token`, { method: "POST", body: form }));
  const q = new URLSearchParams({ grant_type: "th_exchange_token", client_secret: secret, access_token: short.access_token });
  const long = await json<Tok>(await fetch(`${GRAPH}/access_token?${q}`));
  // user_id from the exchange is a JSON number that can lose precision, so ask /me for the string id
  const me = await json<{ id: string; username: string }>(await fetch(`${API}/me?fields=id,username&access_token=${encodeURIComponent(long.access_token)}`));
  await saveToken(me.username, me.id, long);
  return me.username;
}

async function saveToken(username: string, threadsUserId: string, tok: Tok) {
  const provider = "threads";
  const config = { username, threadsUserId };
  const existing = await db.integration.findFirst({ where: { provider, name: `@${username}` } });
  const integration =
    existing ??
    (await db.integration.create({ data: { provider, name: `@${username}`, type: "OFFICIAL_API", authMethod: "oauth2", config, syncFrequencyMinutes: 1440 } }));
  await db.integration.update({ where: { id: integration.id }, data: { status: "CONNECTED", lastError: null, config } });
  const enc = encryptSecret(tok.access_token);
  const expiresAt = new Date(Date.now() + (tok.expires_in ?? 60 * 86_400) * 1000);
  await db.integrationCredential.upsert({
    where: { integrationId_key: { integrationId: integration.id, key: "access_token" } },
    create: { integrationId: integration.id, key: "access_token", ...enc, expiresAt },
    update: { ...enc, expiresAt },
  });
  return integration.id;
}

/** Daily numbers for one connected account; null when it was never connected. */
export async function readThreads(handle: string): Promise<Reading | null> {
  const integration = await db.integration.findFirst({
    where: { provider: "threads", name: `@${handle}` },
    include: { credentials: { where: { key: "access_token" } } },
  });
  const cred = integration?.credentials[0];
  if (!integration || !cred) return null;
  let token = decryptSecret(cred);
  const uid = (integration.config as { threadsUserId?: string } | null)?.threadsUserId;

  try {
    if (!uid) throw new Error("no threadsUserId in integration config");
    // Long-lived tokens live 60 days; refresh once fewer than 50 remain (refresh needs the token to be ≥ 24 h old).
    if (cred.expiresAt && cred.expiresAt.getTime() - Date.now() < 50 * DAY) {
      const r = await fetch(`${GRAPH}/refresh_access_token?grant_type=th_refresh_token&access_token=${encodeURIComponent(token)}`);
      if (r.ok) {
        const tok = (await r.json()) as Tok;
        if (tok.access_token) {
          token = tok.access_token;
          await saveToken(handle, uid, tok);
        }
      }
    }
    const t = encodeURIComponent(token);
    const fol = await json<{ data: { name: string; total_value?: { value: number } }[] }>(
      await fetch(`${API}/${uid}/threads_insights?metric=followers_count&access_token=${t}`),
    );
    const cutoff = Date.now() - 30 * DAY;
    const since = Math.floor(cutoff / 1000);
    const posts: { id: string; timestamp: string }[] = [];
    let next: string | undefined = `${API}/${uid}/threads?fields=id,timestamp&since=${since}&limit=100&access_token=${t}`;
    while (next && posts.length < 500) {
      const page: { data: { id: string; timestamp: string }[]; paging?: { next?: string } } = await json(await fetch(next));
      posts.push(...page.data.filter((p) => Date.parse(p.timestamp) >= cutoff));
      next = page.data.length ? page.paging?.next : undefined;
    }
    let views = 0;
    for (let i = 0; i < posts.length; i += 8) {
      const vals = await Promise.all(
        posts.slice(i, i + 8).map(async (p) => {
          const r = await fetch(`${API}/${p.id}/insights?metric=views&access_token=${t}`);
          if (!r.ok) return 0; // reposts and some media types have no insights
          const b = (await r.json()) as { data?: { name: string; values?: { value: number }[]; total_value?: { value: number } }[] };
          const m = b.data?.find((d) => d.name === "views");
          return m?.total_value?.value ?? m?.values?.reduce((s, v) => s + v.value, 0) ?? 0;
        }),
      );
      views += vals.reduce((s, v) => s + v, 0);
    }
    await db.integration.update({ where: { id: integration.id }, data: { lastSyncAt: new Date(), lastSuccessAt: new Date(), lastError: null, consecutiveFailures: 0, status: "CONNECTED" } });
    return {
      followers: fol.data.find((d) => d.name === "followers_count")?.total_value?.value ?? null,
      totalViews: null,
      views30d: views,
      posts30d: posts.length,
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message.slice(0, 300) : String(e);
    await db.integration.update({ where: { id: integration.id }, data: { lastSyncAt: new Date(), lastError: msg, consecutiveFailures: { increment: 1 }, status: "ERROR" } });
    throw e;
  }
}
