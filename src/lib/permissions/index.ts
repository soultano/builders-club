/**
 * Role-based access control. Pure module (no DB) so it is unit-testable and
 * usable from both server actions and API routes. The DB holds the same
 * mapping (seeded from here) so roles can later be edited at runtime.
 */
export const PERMISSIONS = [
  "dashboard.view",
  "projects.read", "projects.write", "projects.delete",
  "finance.read", "finance.write", "finance.verify", "finance.approve",
  "goals.read", "goals.write",
  "media.read", "media.write",
  "advertising.read", "advertising.write",
  "services.read", "services.write",
  "donations.read", "donations.write",
  "integrations.read", "integrations.write", "integrations.sync",
  "analytics.read",
  "reports.read", "reports.publish",
  "content.read", "content.write", "content.publish",
  "users.read", "users.write",
  "settings.write",
  "audit.read",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export const ROLES = [
  "SUPER_ADMIN",
  "ADMIN",
  "FINANCE_MANAGER",
  "PROJECT_MANAGER",
  "EDITOR",
  "ANALYST",
  "VIEWER",
] as const;

export type RoleCode = (typeof ROLES)[number];

const READ_ALL = PERMISSIONS.filter((p) => p.endsWith(".read") || p === "dashboard.view");

export const ROLE_PERMISSIONS: Record<RoleCode, readonly Permission[]> = {
  SUPER_ADMIN: PERMISSIONS,
  ADMIN: PERMISSIONS,
  FINANCE_MANAGER: [
    "dashboard.view", "analytics.read",
    "finance.read", "finance.write", "finance.verify", "finance.approve",
    "goals.read", "goals.write",
    "donations.read", "donations.write",
    "reports.read", "reports.publish",
    "projects.read", "services.read", "advertising.read", "integrations.read",
  ],
  PROJECT_MANAGER: [
    "dashboard.view", "analytics.read",
    "projects.read", "projects.write",
    "media.read", "media.write",
    "advertising.read", "advertising.write",
    "services.read", "services.write",
    "integrations.read", "integrations.sync",
    "goals.read", "content.read", "content.write",
  ],
  EDITOR: ["dashboard.view", "content.read", "content.write", "content.publish", "projects.read", "media.read", "goals.read"],
  ANALYST: [...READ_ALL],
  VIEWER: ["dashboard.view", "projects.read", "goals.read", "media.read"],
};

/** Only these roles can grant/revoke SUPER_ADMIN or ADMIN. */
export const PRIVILEGED_ROLES: RoleCode[] = ["SUPER_ADMIN"];

export function permissionsFor(roles: readonly string[]): Set<Permission> {
  const set = new Set<Permission>();
  for (const r of roles) for (const p of ROLE_PERMISSIONS[r as RoleCode] ?? []) set.add(p);
  return set;
}

export function can(roles: readonly string[], permission: Permission): boolean {
  return permissionsFor(roles).has(permission);
}

export function canAssignRole(actorRoles: readonly string[], target: RoleCode): boolean {
  if (target === "SUPER_ADMIN" || target === "ADMIN") return actorRoles.includes("SUPER_ADMIN");
  return can(actorRoles, "users.write");
}
