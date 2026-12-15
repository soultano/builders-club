import { notFound } from "next/navigation";
import { AdminPageTitle } from "@/components/admin/page-title";
import { ResourceList } from "@/components/admin/resource-list";
import { requirePageUser } from "@/lib/auth/guard";
import { getResource } from "@/modules/admin/resources";

export default async function ResourceIndex({ params, searchParams }: { params: Promise<{ resource: string }>; searchParams: Promise<Record<string, string>> }) {
  const { resource } = await params;
  const r = getResource(resource);
  if (!r) notFound();
  const user = await requirePageUser(r.read);
  const sp = await searchParams;
  return (
    <>
      <AdminPageTitle title={r.title} description={r.description} />
      {sp.deleted && <p className="mb-4 rounded-card border border-line bg-surface p-3 text-sm">Deleted.</p>}
      <ResourceList r={r} params={sp} canWrite={user.permissions.includes(r.write)} />
    </>
  );
}
