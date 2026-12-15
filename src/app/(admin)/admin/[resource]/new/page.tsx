import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminPageTitle } from "@/components/admin/page-title";
import { ResourceForm } from "@/components/admin/resource-form";
import { requirePageUser } from "@/lib/auth/guard";
import { relationOptions } from "@/modules/admin/crud";
import { getResource } from "@/modules/admin/resources";
import { saveResourceAction } from "../actions";

export default async function NewResource({ params }: { params: Promise<{ resource: string }> }) {
  const { resource } = await params;
  const r = getResource(resource);
  if (!r) notFound();
  await requirePageUser(r.write);
  const options = await relationOptions(r);
  return (
    <>
      <AdminPageTitle title={`New ${r.singular.toLowerCase()}`} description={r.description} actions={<Link href={`/admin/${r.key}`} className="text-sm underline">← Back to list</Link>} />
      <ResourceForm r={r} options={options} action={saveResourceAction.bind(null, r.key, null)} />
    </>
  );
}
