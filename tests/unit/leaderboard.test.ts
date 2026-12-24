import { describe, expect, it } from "vitest";
import { displayName, hasBoard } from "@/modules/leaderboard/boards";

describe("leaderboard boards", () => {
  it("knows Mahjong's boards only", () => {
    expect(hasBoard("mahjong", "pyramid")).toBe(true);
    expect(hasBoard("mahjong", "nope")).toBe(false);
    expect(hasBoard("nardy", "pyramid")).toBe(false);
  });
  it("builds a short clean display name", () => {
    expect(displayName({ first_name: "Anna", last_name: "Karimova" })).toBe("Anna K.");
    expect(displayName({ first_name: " Bek‮ " })).toBe("Bek");
    expect(displayName({ username: "u1" })).toBe("u1");
    expect(displayName({})).toBe("Player");
    expect(Array.from(displayName({ first_name: "x".repeat(40) })).length).toBe(24);
  });
});
