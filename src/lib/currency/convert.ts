import { Decimal, dec, type DecimalLike } from "@/lib/money/decimal";

export type RatePoint = { base: string; quote: string; rate: DecimalLike; date: Date | string };

/**
 * Pure currency conversion. Finds a direct rate, else the inverse, else a cross
 * rate through a pivot (UZS, USD). Uses the latest rate on or before `on`.
 * Returns the rate actually used so callers can persist it next to the
 * original amount (we never lose the original amount).
 */
export function findRate(rates: RatePoint[], from: string, to: string, on: Date = new Date(), allowPivot = true): Decimal | null {
  if (from === to) return new Decimal(1);
  const t = on.getTime();
  const pick = (b: string, q: string) =>
    rates
      .filter((r) => r.base === b && r.quote === q && new Date(r.date).getTime() <= t)
      .sort((a, b2) => new Date(b2.date).getTime() - new Date(a.date).getTime())[0];

  const direct = pick(from, to);
  if (direct) return dec(direct.rate);
  const inverse = pick(to, from);
  if (inverse && !dec(inverse.rate).isZero()) return new Decimal(1).div(dec(inverse.rate));

  if (!allowPivot) return null;
  for (const pivot of ["UZS", "USD"]) {
    if (pivot === from || pivot === to) continue;
    const a = findRate(rates, from, pivot, on, false);
    const b = findRate(rates, pivot, to, on, false);
    if (a && b) return a.mul(b);
  }
  return null;
}

export function convert(amount: DecimalLike, rate: DecimalLike): Decimal {
  return dec(amount).mul(dec(rate));
}

export const SUPPORTED_CURRENCIES = ["UZS", "USD", "EUR", "RUB", "USDT"] as const;

export function formatMoney(amount: DecimalLike, currency: string, locale = "uz"): string {
  const n = dec(amount).toNumber();
  const intlLocale = locale === "uz" ? "uz-UZ" : locale === "ru" ? "ru-RU" : "en-US";
  const fractionDigits = currency === "UZS" ? 0 : 2;
  try {
    return new Intl.NumberFormat(intlLocale, {
      style: "currency",
      currency: currency === "USDT" ? "USD" : currency,
      maximumFractionDigits: fractionDigits,
      minimumFractionDigits: fractionDigits,
    }).format(n);
  } catch {
    return `${n.toLocaleString(intlLocale, { maximumFractionDigits: fractionDigits })} ${currency}`;
  }
}

export function formatCompact(amount: DecimalLike, locale = "uz"): string {
  const intlLocale = locale === "uz" ? "uz-UZ" : locale === "ru" ? "ru-RU" : "en-US";
  return new Intl.NumberFormat(intlLocale, { notation: "compact", maximumFractionDigits: 1 }).format(dec(amount).toNumber());
}
