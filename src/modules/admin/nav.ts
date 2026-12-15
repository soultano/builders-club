import type { Permission } from "@/lib/permissions";
import { RESOURCES } from "./resources";

export type NavItem = { href: string; label: string; perm: Permission };

/** Sidebar: the 19 required sections first, then every registered resource. */
export const PRIMARY_NAV: NavItem[] = [
  { href: "/admin", label: "Overview", perm: "dashboard.view" },
  { href: "/admin/projects", label: "Projects", perm: "projects.read" },
  { href: "/admin/financials", label: "Financials", perm: "finance.read" },
  { href: "/admin/revenue", label: "Revenue", perm: "finance.read" },
  { href: "/admin/expenses", label: "Expenses", perm: "finance.read" },
  { href: "/admin/goals", label: "Goals", perm: "goals.read" },
  { href: "/admin/media", label: "Media Channels", perm: "media.read" },
  { href: "/admin/advertising", label: "Advertising", perm: "advertising.read" },
  { href: "/admin/services", label: "Services", perm: "services.read" },
  { href: "/admin/clients", label: "Clients", perm: "services.read" },
  { href: "/admin/orders", label: "Orders", perm: "services.read" },
  { href: "/admin/donations", label: "Donations", perm: "donations.read" },
  { href: "/admin/integrations", label: "Integrations", perm: "integrations.read" },
  { href: "/admin/analytics", label: "Analytics", perm: "analytics.read" },
  { href: "/admin/reports", label: "Reports", perm: "reports.read" },
  { href: "/admin/content", label: "Content", perm: "content.read" },
  { href: "/admin/users", label: "Users & Permissions", perm: "users.read" },
  { href: "/admin/settings", label: "Settings", perm: "settings.write" },
  { href: "/admin/audit-logs", label: "Audit Logs", perm: "audit.read" },
];

const primaryHrefs = new Set(PRIMARY_NAV.map((n) => n.href));
export const SECONDARY_NAV: (NavItem & { section: string })[] = RESOURCES.filter((r) => !primaryHrefs.has(`/admin/${r.key}`)).map((r) => ({
  href: `/admin/${r.key}`,
  label: r.title,
  perm: r.read,
  section: r.section,
}));
