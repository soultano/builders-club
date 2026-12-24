import { generateKeyPairSync, sign } from "node:crypto";
import { describe, expect, it } from "vitest";
import { botIds, playLink } from "@/modules/xpromo/games";
import { verifyThirdParty } from "@/modules/xpromo/verify";

const { publicKey, privateKey } = generateKeyPairSync("ed25519");
const pubHex = (publicKey.export({ format: "der", type: "spki" }) as Buffer).subarray(12).toString("hex");

function signed(botId: string, user: object, authDate = Math.floor(Date.now() / 1000), extra: Record<string, string> = {}) {
  const fields: Record<string, string> = { auth_date: String(authDate), user: JSON.stringify(user), query_id: "q", ...extra };
  const dcs = `${botId}:WebAppData\n` + Object.keys(fields).sort().map((k) => `${k}=${fields[k]}`).join("\n");
  const p = new URLSearchParams(fields);
  p.set("signature", sign(null, Buffer.from(dcs), privateKey).toString("base64url"));
  p.set("hash", "0".repeat(64));
  return p.toString();
}

describe("xpromo initData third-party check", () => {
  it("accepts a valid signature for the right bot and returns start_param", () => {
    const u = verifyThirdParty(signed("12345", { id: 7, first_name: "A" }, undefined, { start_param: "xp_nardy" }), "12345", Date.now(), pubHex);
    expect(u?.id).toBe(7);
    expect(u?.start_param).toBe("xp_nardy");
  });
  it("rejects another bot id, tampering and stale data", () => {
    const d = signed("12345", { id: 7 });
    expect(verifyThirdParty(d, "999", Date.now(), pubHex)).toBeNull();
    expect(verifyThirdParty(d.replace("%22id%22%3A7", "%22id%22%3A8"), "12345", Date.now(), pubHex)).toBeNull();
    expect(verifyThirdParty(signed("12345", { id: 7 }, 1000), "12345", Date.now(), pubHex)).toBeNull();
  });
  it("parses bot ids and builds links", () => {
    expect(botIds("shirin:111111, mahjong:222222,bad:1,garden:x")).toEqual({ shirin: "111111", mahjong: "222222" });
    expect(playLink("nardy", "shirin")).toBe("https://t.me/Narrdibot?start=xp_shirin");
    expect(playLink("garden", "nardy")).toBe("https://t.me/gardenwarfare_bot?startapp=xp_nardy");
  });
});
