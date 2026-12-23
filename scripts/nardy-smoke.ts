/**
 * End-to-end smoke test of the nardy API: two fake Telegram users play a bot game
 * and a PvP invite game to the end. Usage:
 *   NARDY_BOT_TOKEN=... BASE=http://localhost:3123 npx tsx scripts/nardy-smoke.ts
 */
import { createHmac } from "node:crypto";
import { chooseTurn } from "../src/modules/nardy/bot";
import type { NardyState } from "../src/modules/nardy/engine";

const BASE = process.env.BASE || "http://localhost:3123";
const TOKEN = process.env.NARDY_BOT_TOKEN!;

function initData(id: number, name: string) {
  const fields: Record<string, string> = {
    auth_date: String(Math.floor(Date.now() / 1000)),
    query_id: "smoke",
    user: JSON.stringify({ id, first_name: name, language_code: "ru" }),
  };
  const dcs = Object.keys(fields).sort().map((k) => `${k}=${fields[k]}`).join("\n");
  const secret = createHmac("sha256", "WebAppData").update(TOKEN).digest();
  const p = new URLSearchParams(fields);
  p.set("hash", createHmac("sha256", secret).update(dcs).digest("hex"));
  return p.toString();
}

type G = { id: string; version: number; status: string; myColor: 0 | 1; state: NardyState & { timeouts: number[] }; winnerColor: number | null; ratingDelta: number[] | null; code: string | null };

async function call<T>(who: string, action: string, body?: unknown, query?: Record<string, string>): Promise<T> {
  const q = query ? `?${new URLSearchParams(query)}` : "";
  const res = await fetch(`${BASE}/api/nardy/${action}${q}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { "content-type": "application/json", "x-telegram-init-data": who },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const j = (await res.json()) as { data?: T; error?: string };
  if (!res.ok) throw new Error(`${action} ${res.status} ${j.error}`);
  return j.data as T;
}

async function playToEnd(players: string[], id: string) {
  for (let i = 0; i < 2000; i++) {
    let moved = false;
    for (const who of players) {
      const g = await call<G>(who, "game", undefined, { id });
      if (g.status === "finished") return g;
      if (g.status === "active" && g.state.turn === g.myColor && g.state.dice) {
        const steps = chooseTurn(g.state, 2);
        await call<G>(who, "move", { id, version: g.version, steps });
        moved = true;
      }
    }
    if (!moved) await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error("game did not finish");
}

async function main() {
  const a = initData(900000001, "Smoke A");
  const b = initData(900000002, "Smoke B");
  const bad = await fetch(`${BASE}/api/nardy/me`, { headers: { "x-telegram-init-data": a.replace(/hash=[0-9a-f]{4}/, "hash=0000") } });
  console.log("forged initData ->", bad.status);
  console.log("me", (await call<{ me: { name: string } }>(a, "me")).me.name);
  await call(a, "location", { country: "UZ", city: "tashkent" });
  await call(b, "location", { country: "UZ", city: "Самарканд" });

  const bot = await call<{ id: string }>(a, "bot", { level: 2 });
  const g1 = await playToEnd([a], bot.id);
  console.log("bot game:", g1.status, "winner", g1.winnerColor, "me", g1.myColor, "delta", g1.ratingDelta);

  const inv = await call<{ id: string; code: string }>(a, "invite", {});
  const joined = await call<{ id: string }>(b, "join", { code: inv.code });
  console.log("invite", inv.code, "joined same game:", joined.id === inv.id);
  const g2 = await playToEnd([a, b], inv.id);
  console.log("pvp game:", g2.status, "winner", g2.winnerColor, "delta", g2.ratingDelta);

  const m1 = await call<{ id: string }>(a, "match", {});
  const m2 = await call<{ id: string }>(b, "match", {});
  console.log("matchmaking paired:", m1.id === m2.id);
  const r = await call<G>(a, "resign", { id: m1.id });
  console.log("resign:", r.status, "winner", r.winnerColor);

  const lb = await call<{ rows: { name: string; rating: number; city: string }[] }>(a, "leaderboard", undefined, { scope: "world" });
  console.log("leaderboard:", lb.rows.map((x) => `${x.name}:${x.rating}:${x.city}`).join(", "));
  const p = await call<{ ranks: unknown }>(a, "me");
  console.log("ranks", JSON.stringify(p.ranks));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
