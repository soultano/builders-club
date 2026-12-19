import Link from "next/link";
import { Menu } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/get-dictionary";
import { ButtonLink, Container } from "@/components/ui/primitives";
import { LanguageSwitcher } from "./language-switcher";

export function mainNav(t: Dictionary) {
  return [
    { path: "#how", label: t.landing.ctaSecondary },
    { path: "#prices", label: t.nav.services },
    { path: "#cases", label: t.nav.cases },
    { path: "/articles", label: t.nav.articles },
    { path: "/about", label: t.nav.about },
  ];
}

export function SiteHeader({ locale, t }: { locale: Locale; t: Dictionary }) {
  const nav = mainNav(t);
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/80 backdrop-blur-md">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Link href={`/${locale}`} className="flex items-center gap-2 font-bold tracking-widest" aria-label="BUILDERS CLUB home">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-sm font-black text-accent-fg" aria-hidden>B</span>
          <span className="font-display text-sm">BUILDERS CLUB</span>
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-6 text-sm lg:flex">
          {nav.map((n) => (
            <Link key={n.path} href={`/${locale}${n.path}`} className="text-muted hover:text-fg">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-3 lg:flex">
          <LanguageSwitcher current={locale} />
          <ButtonLink href={`/${locale}#contact`} className="rounded-full px-5">{t.landing.ctaPrimary}</ButtonLink>
        </div>
        <details className="relative lg:hidden">
          <summary className="flex cursor-pointer list-none items-center gap-1 rounded-card border border-line px-3 py-2 text-sm">
            <Menu size={16} aria-hidden /> {t.nav.menu}
          </summary>
          <div className="absolute right-0 mt-2 w-64 rounded-card border border-line bg-bg p-4 shadow-lg">
            <nav aria-label="Mobile" className="flex flex-col gap-3 text-sm">
              {nav.map((n) => (
                <Link key={n.path} href={`/${locale}${n.path}`}>
                  {n.label}
                </Link>
              ))}
              <Link href={`/${locale}#contact`} className="font-medium text-accent">
                {t.landing.ctaPrimary}
              </Link>
            </nav>
            <div className="mt-4 border-t border-line pt-3">
              <LanguageSwitcher current={locale} />
            </div>
          </div>
        </details>
      </Container>
    </header>
  );
}
