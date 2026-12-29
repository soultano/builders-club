import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Manrope } from "next/font/google";
import "@/app/globals.css";

const body = Manrope({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL || "https://claudebro.uz"),
  title: "Builders Club — просмотры по каналам",
  description: "Сколько просмотров в месяц собирает каждый наш канал: Telegram, YouTube, Instagram и другие. Цифры обновляются автоматически.",
};

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru" className={`h-full antialiased ${body.variable}`}>
      <body className="min-h-full bg-[#0b0d10] text-[#e8e6e1] [font-family:var(--font-body)]">{children}</body>
    </html>
  );
}
