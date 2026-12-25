import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import Script from "next/script";
import "./nardy.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL || "https://claudebro.uz"),
  title: "Нарды — длинные нарды в Telegram",
  description: "Классические длинные нарды: бот и живые соперники, лиги, рейтинг городов и стран.",
  robots: { index: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#0e1b15",
};

export default function NardyLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <body className="nardy">
        <Script src="https://telegram.org/js/telegram-web-app.js" strategy="beforeInteractive" />
        {children}
      </body>
    </html>
  );
}
