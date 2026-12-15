import { cbuRates } from "./providers/cbu-rates";
import { github } from "./providers/github";
import { instagram } from "./providers/instagram";
import { mcpVercel, mcpVidiq, mcpWindsor } from "./providers/mcp";
import { click, crypto, manual, payme, stripe } from "./providers/payments";
import { telegram } from "./providers/telegram";
import { vercel } from "./providers/vercel";
import { ga4, searchConsole, yandexMetrica } from "./providers/web-analytics";
import { youtube } from "./providers/youtube";
import type { IntegrationProvider } from "./types";

/** Capability registry. Add a provider: implement IntegrationProvider and list it here. */
export const PROVIDERS: IntegrationProvider[] = [
  cbuRates, github, vercel, telegram, youtube, instagram, ga4, searchConsole, yandexMetrica,
  stripe, payme, click, crypto, manual, mcpVercel, mcpWindsor, mcpVidiq,
];

const byKey = new Map(PROVIDERS.map((p) => [p.key, p]));
export const getProvider = (key: string) => byKey.get(key) ?? null;
