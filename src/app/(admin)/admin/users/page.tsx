import { ActionForm, ConfirmButton } from "@/components/admin/action-form";
import { AdminPageTitle } from "@/components/admin/page-title";
import { Badge, Card, Table, Td } from "@/components/ui/primitives";
import { requirePageUser } from "@/lib/auth/guard";
import { db } from "@/lib/database/client";
import { ROLE_PERMISSIONS, ROLES } from "@/lib/permissions";
import { createUserAction, setRolesAction, toggleActiveAction } from "./actions";

const input = "w-full rounded-card border border-line px-3 py-2 text-sm";

export default async function UsersPage() {
  const actor = await requirePageUser("users.read");
  const users = await db.user.findMany({ orderBy: { createdAt: "asc" }, include: { roles: { include: { role: true } } } });
  const canWrite = actor.permissions.includes("users.write");
  return (
    <>
      <AdminPageTitle title="Users & Permissions" description="Role-based access control. Permissions are checked server-side on every page, action and API route. Only SUPER_ADMIN can grant SUPER_ADMIN / ADMIN." />
      <Table head={["User", "Roles", "Status", "Last login", ""]}>
        {users.map((u) => {
          const codes = u.roles.map((r) => r.role.code);
          return (
            <tr key={u.id}>
              <Td><div className="font-medium">{u.name}</div><div className="text-xs text-muted">{u.email}</div></Td>
              <Td>
                {canWrite ? (
                  <ActionForm action={setRolesAction.bind(null, u.id)} submitLabel="Update roles" className="space-y-2">
                    <div className="flex flex-wrap gap-x-3 gap-y-1">
                      {ROLES.map((r) => <label key={r} className="flex items-center gap-1 text-xs"><input type="checkbox" name={`role_${r}`} defaultChecked={codes.includes(r)} />{r}</label>)}
                    </div>
                  </ActionForm>
                ) : codes.map((c) => <Badge key={c}>{c}</Badge>)}
              </Td>
              <Td>{u.isActive ? "active" : <Badge>inactive</Badge>}</Td>
              <Td className="text-xs">{u.lastLoginAt?.toISOString().slice(0, 16).replace("T", " ") ?? "never"}</Td>
              <Td>{canWrite && u.id !== actor.id && <ConfirmButton action={toggleActiveAction.bind(null, u.id)} label={u.isActive ? "Deactivate" : "Activate"} confirmText={`${u.isActive ? "Deactivate" : "Activate"} ${u.email}? Deactivation ends all their sessions.`} variant="secondary" />}</Td>
            </tr>
          );
        })}
      </Table>
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {canWrite && (
          <Card>
            <h2 className="mb-3 font-semibold">Invite user</h2>
            <ActionForm action={createUserAction} submitLabel="Create user">
              <input name="name" placeholder="Name" required className={input} />
              <input name="email" type="email" placeholder="Email" required className={input} />
              <input name="password" type="password" placeholder="Initial password (≥12 chars)" required minLength={12} className={input} autoComplete="new-password" />
              <select name="role" className={input} defaultValue="VIEWER">{ROLES.map((r) => <option key={r}>{r}</option>)}</select>
            </ActionForm>
          </Card>
        )}
        <Card>
          <h2 className="mb-3 font-semibold">Role → permission matrix</h2>
          <div className="space-y-2 text-xs">
            {ROLES.map((r) => <div key={r}><span className="font-semibold">{r}</span>: <span className="text-muted">{ROLE_PERMISSIONS[r].join(", ")}</span></div>)}
          </div>
        </Card>
      </div>
    </>
  );
}
