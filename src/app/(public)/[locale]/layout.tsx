import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Manrope, Unbounded } from "next/font/google";
import "@/app/globals.css";
import { LOCALES } from "@/lib/i18n/config";
import { resolveLocale } from "@/lib/i18n/page";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";

const body = Manrope({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--font-body", display: "swap" });
const display = Unbounded({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--font-display", display: "swap" });

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { t } = await resolveLocale(params);
  return { metadataBase: new URL(process.env.APP_URL || "https://claudebro.uz"), title: { default: t.meta.title, template: `%s — ${t.meta.title}` }, description: t.meta.description };
}

export default async function PublicRootLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale, t } = await resolveLocale(params);
  return (
    <html lang={locale} className={`theme-brand h-full scroll-smooth antialiased ${body.variable} ${display.variable}`}>
      <body className="flex min-h-full flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:p-2">Skip to content</a>
        <SiteHeader locale={locale} t={t} />
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter locale={locale} t={t} />
      </body>
    </html>
  );
}
