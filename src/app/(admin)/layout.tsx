import type { Metadata } from "next";
import "@/app/globals.css";

export const metadata: Metadata = { title: "BUILDERS CLUB — Admin", robots: { index: false, follow: false } };

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-bg text-fg antialiased">{children}</body>
    </html>
  );
}
