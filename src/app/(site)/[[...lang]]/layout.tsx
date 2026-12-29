import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { Manrope } from "next/font/google";
import { T, parseLang } from "@/content/dashboard-i18n";
import { Snow } from "@/components/ui/snow";
import "@/app/globals.css";

const body = Manrope({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--font-body", display: "swap" });

export const dynamicParams = false;
export function generateStaticParams() {
  return [{ lang: [] }, { lang: ["uz"] }, { lang: ["en"] }];
}

export async function generateMetadata({ params }: { params: Promise<{ lang?: string[] }> }): Promise<Metadata> {
  const l = parseLang((await params).lang) ?? "ru";
  return {
    metadataBase: new URL(process.env.APP_URL || "https://claudebro.uz"),
    title: T[l].metaTitle,
    description: T[l].metaDesc,
    alternates: { canonical: l === "ru" ? "/" : `/${l}`, languages: { ru: "/", uz: "/uz", en: "/en" } },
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
