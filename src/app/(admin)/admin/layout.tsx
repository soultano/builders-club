import Link from "next/link";
import { requirePageUser } from "@/lib/auth/guard";
import { PRIMARY_NAV, SECONDARY_NAV } from "@/modules/admin/nav";
import { logoutAction } from "../login/actions";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePageUser("dashboard.view");
  const can = (p: string) => user.permissions.includes(p as never);
  const sections = [...new Set(SECONDARY_NAV.map((n) => n.section))];
  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-60 shrink-0 border-r border-line bg-surface lg:block">
        <div className="sticky top-0 max-h-screen overflow-y-auto p-4">
          <Link href="/admin" className="block text-xs font-bold tracking-[0.3em]">BUILDERS CLUB</Link>
          <div className="mt-1 text-[11px] uppercase tracking-wide text-muted">Admin</div>
          <nav className="mt-6 space-y-0.5 text-sm">
            {PRIMARY_NAV.filter((n) => can(n.perm)).map((n) => (
              <Link key={n.href} href={n.href} className="block rounded px-2 py-1.5 hover:bg-surface-2">{n.label}</Link>
            ))}
          </nav>
          <details className="mt-6 text-sm">
            <summary className="cursor-pointer px-2 text-xs uppercase tracking-wide text-muted">More entities</summary>
            {sections.map((s) => (
              <div key={s} className="mt-3">
                <div className="px-2 text-[11px] uppercase text-muted">{s}</div>
                {SECONDARY_NAV.filter((n) => n.section === s && can(n.perm)).map((n) => (
                  <Link key={n.href} href={n.href} className="block rounded px-2 py-1 hover:bg-surface-2">{n.label}</Link>
                ))}
              </div>
            ))}
          </details>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-line px-4 py-3 sm:px-6">
          <details className="lg:hidden">
            <summary className="cursor-pointer text-sm font-medium">Menu</summary>
            <nav className="absolute z-10 mt-2 grid w-64 gap-0.5 rounded-card border border-line bg-bg p-2 text-sm shadow">
              {PRIMARY_NAV.filter((n) => can(n.perm)).map((n) => <Link key={n.href} href={n.href} className="rounded px-2 py-1 hover:bg-surface">{n.label}</Link>)}
            </nav>
          </details>
          <div className="hidden text-sm text-muted lg:block"><Link href="/" className="underline">View public site</Link></div>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-muted">{user.name} · {user.roles.join(", ")}</span>
            <form action={logoutAction}><button className="underline" type="submit">Sign out</button></form>
          </div>
        </header>
        <main className="min-w-0 flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
