import { redirect } from "next/navigation";
import { ActionForm } from "@/components/admin/action-form";
import { getCurrentUser } from "@/lib/auth/session";
import { loginAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await getCurrentUser()) redirect("/admin");
  const { next } = await searchParams;
  const input = "w-full rounded-card border border-line px-3 py-2 text-sm";
  return (
    <main className="flex min-h-screen items-center justify-center bg-surface p-4">
      <div className="w-full max-w-sm rounded-card border border-line bg-bg p-6">
        <div className="mb-6">
          <div className="text-xs font-bold tracking-[0.3em]">BUILDERS CLUB</div>
          <h1 className="mt-2 text-xl font-semibold">Admin sign in</h1>
        </div>
        <ActionForm action={loginAction} submitLabel="Sign in">
          <input type="hidden" name="next" value={next ?? ""} />
          <div className="space-y-1">
            <label htmlFor="email" className="text-sm font-medium">Email</label>
            <input id="email" name="email" type="email" autoComplete="username" required className={input} />
          </div>
          <div className="space-y-1">
            <label htmlFor="password" className="text-sm font-medium">Password</label>
            <input id="password" name="password" type="password" autoComplete="current-password" required className={input} />
          </div>
        </ActionForm>
      </div>
    </main>
  );
}
