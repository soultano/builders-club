/* Thin typed access to window.Telegram.WebApp and the API. */

type WebApp = {
  initData: string;
  initDataUnsafe: { user?: { id: number; first_name?: string; language_code?: string }; start_param?: string };
  ready(): void;
  expand(): void;
  setHeaderColor?(c: string): void;
  setBackgroundColor?(c: string): void;
  disableVerticalSwipes?(): void;
  openTelegramLink(url: string): void;
  showConfirm?(msg: string, cb: (ok: boolean) => void): void;
  showAlert?(msg: string, cb?: () => void): void;
  HapticFeedback?: { impactOccurred(s: "light" | "medium" | "heavy"): void; notificationOccurred(s: "success" | "error" | "warning"): void };
  BackButton?: { show(): void; hide(): void; onClick(cb: () => void): void; offClick(cb: () => void): void };
  version?: string;
  isVersionAtLeast?(v: string): boolean;
};

declare global {
  interface Window {
    Telegram?: { WebApp?: WebApp };
    Adsgram?: { init(o: { blockId: string; debug?: boolean }): { show(): Promise<{ done: boolean }> } };
  }
}

export const webApp = (): WebApp | undefined => (typeof window === "undefined" ? undefined : window.Telegram?.WebApp);

export function haptic(kind: "light" | "medium" | "success" | "error") {
  const h = webApp()?.HapticFeedback;
  if (!h) return;
  try {
    if (kind === "success" || kind === "error") h.notificationOccurred(kind);
    else h.impactOccurred(kind);
  } catch {}
}

export class ApiError extends Error {}

export async function api<T>(action: string, opts: { body?: unknown; query?: Record<string, string> } = {}): Promise<T> {
  const q = opts.query ? `?${new URLSearchParams(opts.query)}` : "";
  const res = await fetch(`/api/nardy/${action}${q}`, {
    method: opts.body === undefined ? "GET" : "POST",
    headers: { "content-type": "application/json", "x-telegram-init-data": webApp()?.initData ?? "" },
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    cache: "no-store",
  });
  const json = (await res.json().catch(() => ({}))) as { data?: T; error?: string };
  if (!res.ok || json.data === undefined) throw new ApiError(json.error ?? `http_${res.status}`);
  return json.data;
}

export function shareLink(link: string, text: string) {
  const url = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`;
  const w = webApp();
  if (w) w.openTelegramLink(url);
  else window.open(url, "_blank");
}

const ADS_BLOCK = process.env.NEXT_PUBLIC_ADSGRAM_BLOCK_ID || "";
export const adsEnabled = () => !!ADS_BLOCK;

let adsLoading: Promise<void> | null = null;
function loadAds(): Promise<void> {
  if (window.Adsgram) return Promise.resolve();
  adsLoading ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://sad.adsgram.ai/js/sad.min.js";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("ads"));
    document.head.appendChild(s);
  });
  return adsLoading;
}

/** Show an Adsgram ad. Resolves true if it was watched to the end. */
export async function showAd(): Promise<boolean> {
  if (!ADS_BLOCK) return false;
  try {
    await loadAds();
    const res = await window.Adsgram!.init({ blockId: ADS_BLOCK }).show();
    return !!res?.done;
  } catch {
    return false;
  }
}
