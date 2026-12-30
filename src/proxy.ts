import { NextResponse, type NextRequest } from "next/server";

/**
 * 1) Public site: the channel dashboard at "/" (ru), "/uz" and "/en"; the games tab at "/games", "/uz/games", "/en/games". Old deeper locale links redirect to their language root.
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

  // Old locale-prefixed pages (/ru/..., /uz/services, /en/...) are gone: send them to the dashboard in that language.
  const old = /^\/(uz|ru|en)(\/.*)?$/.exec(pathname);
  if (old && (old[1] === "ru" || (old[2] && old[2] !== "/" && old[2] !== "/games"))) {
    const url = req.nextUrl.clone();
    url.pathname = old[1] === "ru" ? (old[2] === "/games" ? "/games" : "/") : `/${old[1]}`;
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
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
