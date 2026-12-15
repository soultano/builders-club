"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/guard";
import { hashPassword } from "@/lib/auth/password";
import { db } from "@/lib/database/client";
import { audit } from "@/lib/audit";
import { canAssignRole, ROLES, type RoleCode } from "@/lib/permissions";
import type { FormState } from "@/components/admin/action-form";

const createSchema = z.object({ name: z.string().min(1).max(100), email: z.string().email(), password: z.string().min(12, "Password must be at least 12 characters"), role: z.enum(ROLES) });

export async function createUserAction(_p: FormState, fd: FormData): Promise<FormState> {
  const actor = await requireUser("users.write");
  const parsed = createSchema.safeParse(Object.fromEntries(fd.entries()));
  if (!parsed.success) return { errors: parsed.error.issues.map((i) => i.message) };
  if (!canAssignRole(actor.roles, parsed.data.role)) return { errors: [`Only SUPER_ADMIN can grant ${parsed.data.role}`] };
  const role = await db.role.findUniqueOrThrow({ where: { code: parsed.data.role } });
  try {
    const u = await db.user.create({ data: { name: parsed.data.name, email: parsed.data.email.toLowerCase(), passwordHash: await hashPassword(parsed.data.password), roles: { create: { roleId: role.id } } } });
    await audit(db, { actorId: actor.id, action: "user.create", entityType: "user", entityId: u.id, after: { email: u.email, role: parsed.data.role } });
  } catch {
    return { errors: ["A user with this email already exists"] };
  }
  revalidatePath("/admin/users");
  return { message: "User created." };
}

export async function setRolesAction(userId: string, _p: FormState, fd: FormData): Promise<FormState> {
  const actor = await requireUser("users.write");
  const wanted = ROLES.filter((r) => fd.get(`role_${r}`) === "on");
  const current = (await db.userRole.findMany({ where: { userId }, include: { role: true } })).map((r) => r.role.code as RoleCode);
  const changed = ROLES.filter((r) => wanted.includes(r) !== current.includes(r));
  for (const r of changed) if (!canAssignRole(actor.roles, r)) return { errors: [`Only SUPER_ADMIN can change ${r}`] };
  if (userId === actor.id && current.includes("SUPER_ADMIN") && !wanted.includes("SUPER_ADMIN")) return { errors: ["You cannot remove your own SUPER_ADMIN role"] };
  const roles = await db.role.findMany({ where: { code: { in: wanted } } });
  await db.$transaction([db.userRole.deleteMany({ where: { userId } }), db.userRole.createMany({ data: roles.map((r) => ({ userId, roleId: r.id })) })]);
  await audit(db, { actorId: actor.id, action: "user.roles.update", entityType: "user", entityId: userId, before: current, after: wanted });
  revalidatePath("/admin/users");
  return { message: "Roles updated." };
}

export async function toggleActiveAction(userId: string) {
  const actor = await requireUser("users.write");
  if (userId === actor.id) throw new Error("You cannot deactivate yourself");
  const u = await db.user.findUniqueOrThrow({ where: { id: userId }, include: { roles: { include: { role: true } } } });
  if (u.roles.some((r) => r.role.code === "SUPER_ADMIN") && !actor.roles.includes("SUPER_ADMIN")) throw new Error("Only SUPER_ADMIN can deactivate a SUPER_ADMIN");
  await db.user.update({ where: { id: userId }, data: { isActive: !u.isActive } });
  if (u.isActive) await db.session.deleteMany({ where: { userId } });
  await audit(db, { actorId: actor.id, action: u.isActive ? "user.deactivate" : "user.activate", entityType: "user", entityId: userId });
  revalidatePath("/admin/users");
}
