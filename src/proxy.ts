import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, LOCALES } from "@/lib/i18n/config";

/**
 * 1) Public site: every path is locale-prefixed (/uz, /ru, /en). Bare paths
 *    redirect to the preferred locale (cookie → Accept-Language → uz).
 * 2) /admin: optimistic check for a session cookie (real authorization happens
 *    server-side in every admin page/action/route — never rely on this alone).
 */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (process.env.NARDY_STANDALONE === "1") return nardyOnly(req);
  if (SITE_SKIP.test(pathname)) return NextResponse.next();

  if (pathname.startsWith("/admin")) {
    if (!req.cookies.get("bc_session")) {
      const url = req.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  const hasLocale = LOCALES.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));
  if (hasLocale) return NextResponse.next();

  const url = req.nextUrl.clone();
  url.pathname = `/${preferredLocale(req)}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

function preferredLocale(req: NextRequest): string {
  const cookie = req.cookies.get("bc_locale")?.value;
  if (cookie && (LOCALES as readonly string[]).includes(cookie)) return cookie;
  const accept = req.headers.get("accept-language") ?? "";
  for (const part of accept.split(",")) {
    const code = part.split(";")[0]?.trim().slice(0, 2).toLowerCase();
    if (code && (LOCALES as readonly string[]).includes(code)) return code;
  }
  return DEFAULT_LOCALE;
}

/** Paths the public site leaves alone (API, login, the game, files). */
const SITE_SKIP = /^\/(api|login|nardy|_next)(\/|$)|^\/(favicon\.ico|robots\.txt|sitemap\.xml)$|\.[\w]+$/;

/**
 * 3) Standalone game project (NARDY_STANDALONE=1, its own *.vercel.app):
 *    only the Nardy Mini App and its APIs are served, the game sits at "/".
 */
const NARDY_ALLOWED = /^\/(nardy|_next|api\/nardy|api\/xpromo|api\/leaderboard|api\/health)(\/|$)|\.[\w]+$/;

function nardyOnly(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/") {
    const url = req.nextUrl.clone();
    url.pathname = "/nardy";
    return NextResponse.rewrite(url);
  }
  if (NARDY_ALLOWED.test(pathname)) return NextResponse.next();
  return new NextResponse("Not found", { status: 404 });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
