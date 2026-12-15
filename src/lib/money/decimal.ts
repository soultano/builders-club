import Decimal from "decimal.js";

Decimal.set({ precision: 40, rounding: Decimal.ROUND_HALF_UP });

export { Decimal };
export type DecimalLike = Decimal | string | number | { toString(): string };

/** Convert Prisma Decimal / string / number into decimal.js without float drift. */
export function dec(v: DecimalLike | null | undefined): Decimal {
  if (v === null || v === undefined) return new Decimal(0);
  if (v instanceof Decimal) return v;
  return new Decimal(typeof v === "number" ? v : v.toString());
}

export function sum(values: DecimalLike[]): Decimal {
  return values.reduce<Decimal>((acc, v) => acc.plus(dec(v)), new Decimal(0));
}

/** Serialise for JSON / API: string with fixed scale (never float). */
export function toMoneyString(v: DecimalLike, scale = 2): string {
  return dec(v).toFixed(scale);
}

export function toNumber(v: DecimalLike): number {
  return dec(v).toNumber();
}
