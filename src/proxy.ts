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

export const config = {
  matcher: ["/((?!api|login|nardy|_next|favicon.ico|robots.txt|sitemap.xml|.*\\.[\\w]+$).*)"],
};
