"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LOCALES, type Locale } from "@/lib/i18n/config";

/** Keeps the current path, swaps the locale segment and remembers the choice in a cookie. */
export function LanguageSwitcher({ current }: { current: Locale }) {
  const pathname = usePathname() ?? `/${current}`;
  const rest = pathname.split("/").slice(2).join("/");
  return (
    <nav aria-label="Language" className="flex items-center gap-1 text-xs">
      {LOCALES.map((l) => (
        <Link
          key={l}
          href={`/${l}${rest ? `/${rest}` : ""}`}
          onClick={() => {
            document.cookie = `bc_locale=${l}; path=/; max-age=31536000; samesite=lax`;
          }}
          aria-current={l === current ? "true" : undefined}
          className={`rounded px-1.5 py-1 uppercase ${l === current ? "bg-accent text-accent-fg" : "text-muted hover:text-fg"}`}
        >
          {l}
        </Link>
      ))}
    </nav>
  );
}
