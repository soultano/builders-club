import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { Manrope } from "next/font/google";
import { SITE_PARAMS, T, langPath, parseLang, parseRoute } from "@/content/dashboard-i18n";
import { GT } from "@/content/games";
import { Snow } from "@/components/ui/snow";
import "@/app/globals.css";

const body = Manrope({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--font-body", display: "swap" });

export const dynamicParams = false;
export function generateStaticParams() {
  return SITE_PARAMS;
}

export async function generateMetadata({ params }: { params: Promise<{ lang?: string[] }> }): Promise<Metadata> {
  const { lang: l, page } = parseRoute((await params).lang) ?? { lang: "ru" as const, page: "ads" as const };
  const games = page === "games";
  return {
    metadataBase: new URL(process.env.APP_URL || "https://claudebro.uz"),
    title: games ? GT[l].metaTitle : T[l].metaTitle,
    description: games ? GT[l].metaDesc : T[l].metaDesc,
    alternates: { canonical: langPath(l, page), languages: { ru: langPath("ru", page), uz: langPath("uz", page), en: langPath("en", page) } },
  };
}

export default async function SiteLayout({ children, params }: { children: ReactNode; params: Promise<{ lang?: string[] }> }) {
  const l = parseLang((await params).lang);
  if (!l) notFound();
  return (
    <html lang={T[l].htmlLang} className={`theme-dash h-full antialiased ${body.variable}`}>
      <body className="min-h-full">
        {children}
        <Snow />
      </body>
    </html>
  );
}
