import Link from "next/link";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/get-dictionary";
import { Container } from "@/components/ui/primitives";

export function SiteFooter({ locale, t }: { locale: Locale; t: Dictionary }) {
  const l = (p: string) => `/${locale}${p}`;
  const cols = [
    {
      title: t.nav.projects,
      links: [
        [t.nav.articles, "/articles"], [t.nav.projects, "/projects"], [t.nav.businesses, "/businesses"], [t.nav.products, "/products"],
        [t.nav.education, "/education"], [t.nav.media, "/media"], [t.nav.buildInPublic, "/build-in-public"],
      ],
    },
    {
      title: t.nav.services,
      links: [
        [t.nav.services, "/services"], [t.nav.advertising, "/advertising"], [t.nav.partnership, "/partnership"],
        [t.nav.financials, "/financials"], [t.nav.goals, "/goals"], [t.nav.support, "/support"],
      ],
    },
    { title: t.footer.legal, links: [[t.nav.about, "/about"], [t.nav.contact, "/contact"], [t.nav.privacy, "/privacy"], [t.nav.terms, "/terms"]] },
  ];
  return (
    <footer className="mt-auto border-t border-line bg-surface">
      <Container className="grid gap-10 py-12 md:grid-cols-5">
        <div className="md:col-span-2">
          <p className="font-display font-bold">BUILDERS CLUB</p>
          <p className="mt-2 max-w-sm text-sm text-muted">{t.meta.description}</p>
          <p className="mt-6 text-xs uppercase tracking-wide text-muted">{t.footer.social}</p>
          <ul className="mt-2 flex flex-wrap gap-2 text-xs">
            {["Telegram", "YouTube", "Instagram", "TikTok", "GitHub"].map((s) => (
              <li key={s} className="rounded border border-dashed border-line px-2 py-1 text-muted" title="Link to be configured">
                {s}
              </li>
            ))}
          </ul>
          <p className="mt-6 text-xs uppercase tracking-wide text-muted">{t.footer.business}</p>
          <p className="mt-2 text-sm text-muted">hello@builders.club · +998 __ ___ __ __ · Tashkent</p>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <p className="text-xs uppercase tracking-wide text-muted">{c.title}</p>
            <ul className="mt-3 space-y-2 text-sm">
              {c.links.map(([label, path]) => (
                <li key={path}>
                  <Link href={l(path)} className="hover:underline">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Container>
      <Container className="border-t border-line py-4 text-xs text-muted">
        © {new Date().getFullYear()} BUILDERS CLUB — Takhir & Kebl. {t.footer.rights}
      </Container>
    </footer>
  );
}
