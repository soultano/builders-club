import type { IntegrationProvider } from "../types";

type CbuRow = { Ccy: string; Rate: string; Nominal: string; Date: string };

/** Central Bank of Uzbekistan official exchange rates. Public JSON, no auth. */
export const cbuRates: IntegrationProvider = {
  key: "cbu_rates",
  name: "CBU exchange rates (cbu.uz)",
  category: "finance",
  type: "OFFICIAL_API",
  authMethod: "none",
  implementation: "IMPLEMENTED",
  capabilities: ["exchange_rates"],
  credentials: [],
  availableData: ["Daily official UZS rates for USD, EUR, RUB and ~75 other currencies"],
  permissions: ["None (public endpoint)"],
  limitations: ["Rates published once per business day", "No USDT rate — USDT is mapped 1:1 to USD (configurable)"],
  docsUrl: "https://cbu.uz/en/arkhiv-kursov-valyut/",
  defaultSyncMinutes: 360,
  getCapabilities() {
    return this.capabilities;
  },
  async testConnection(ctx) {
    const rows = await ctx.http<CbuRow[]>("https://cbu.uz/uz/arkhiv-kursov-valyut/json/USD/");
    return { ok: rows.length > 0, message: rows[0] ? `USD = ${rows[0].Rate} UZS on ${rows[0].Date}` : "Empty response" };
  },
  async syncData(ctx) {
    const wanted = ((ctx.config.currencies as string[] | undefined) ?? ["USD", "EUR", "RUB"]).map((c) => c.toUpperCase());
    const rows = await ctx.http<CbuRow[]>("https://cbu.uz/uz/arkhiv-kursov-valyut/json/");
    const picked = rows.filter((r) => wanted.includes(r.Ccy));
    const exchangeRates = picked.map((r) => {
      const [d, m, y] = r.Date.split(".").map(Number);
      return { base: r.Ccy, quote: "UZS", rate: (Number(r.Rate) / Number(r.Nominal || 1)).toString(), date: new Date(Date.UTC(y, m - 1, d)), source: "cbu.uz" };
    });
    const usd = exchangeRates.find((r) => r.base === "USD");
    if (usd && wanted.includes("USD")) exchangeRates.push({ ...usd, base: "USDT", source: "cbu.uz (USDT≈USD)" });
    return {
      recordsFetched: rows.length,
      exchangeRates,
      metrics: exchangeRates.map((r) => ({ metricKey: `fx.${r.base}_UZS`, value: Number(r.rate), date: r.date, unit: "UZS" })),
    };
  },
};
