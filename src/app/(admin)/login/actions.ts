"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/database/client";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession, destroySession } from "@/lib/auth/session";
import { rateLimit } from "@/lib/auth/rate-limit";
import { audit } from "@/lib/audit";
import type { FormState } from "@/components/admin/action-form";

let dummy: Promise<string> | null = null;
const dummyHash = () => (dummy ??= hashPassword(`dummy-${Date.now()}-${Math.random()}`));

const schema = z.object({ email: z.string().email().max(320), password: z.string().min(1).max(200), next: z.string().optional() });

export async function loginAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const parsed = schema.safeParse({ email: fd.get("email"), password: fd.get("password"), next: fd.get("next") ?? undefined });
  if (!parsed.success) return { errors: ["Invalid email or password"] };
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const email = parsed.data.email.toLowerCase();
  const [byIp, byEmail] = await Promise.all([rateLimit(`login:ip:${ip}`, 20, 900), rateLimit(`login:email:${email}`, 5, 900)]);
  if (!byIp.ok || !byEmail.ok) return { errors: ["Too many attempts. Try again in 15 minutes."] };

  const user = await db.user.findUnique({ where: { email } });
  // Always run a full bcrypt compare (real dummy hash) so timing does not reveal whether the email exists.
  const ok = await verifyPassword(parsed.data.password, user?.passwordHash ?? (await dummyHash()));
  if (!user || !ok || !user.isActive) {
    await audit(db, { actorType: "SYSTEM", action: "auth.login.failed", entityType: "user", entityId: user?.id ?? null, after: { email, ip } });
    return { errors: ["Invalid email or password"] };
  }
  await createSession(user.id);
  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await audit(db, { actorId: user.id, action: "auth.login", entityType: "user", entityId: user.id, after: { ip } });
  const next = parsed.data.next && parsed.data.next.startsWith("/admin") ? parsed.data.next : "/admin";
  redirect(next);
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}
