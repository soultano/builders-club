import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@/app/globals.css";
import { LOCALES } from "@/lib/i18n/config";
import { resolveLocale } from "@/lib/i18n/page";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { t } = await resolveLocale(params);
  return { title: { default: t.meta.title, template: `%s — ${t.meta.title}` }, description: t.meta.description };
}

export default async function PublicRootLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale, t } = await resolveLocale(params);
  return (
    <html lang={locale} className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:p-2">Skip to content</a>
        <SiteHeader locale={locale} t={t} />
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter locale={locale} t={t} />
      </body>
    </html>
  );
}
