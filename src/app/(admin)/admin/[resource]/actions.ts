"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/guard";
import { deleteRow, friendlyDbError, saveRow } from "@/modules/admin/crud";
import { getResource } from "@/modules/admin/resources";
import type { FormState } from "@/components/admin/action-form";

export async function saveResourceAction(resourceKey: string, id: string | null, _prev: FormState, fd: FormData): Promise<FormState> {
  const r = getResource(resourceKey);
  if (!r) return { errors: ["Unknown resource"] };
  const user = await requireUser(r.write);
  const res = await saveRow(r, id, fd, user.id);
  if (!res.ok) return { errors: res.errors };
  revalidatePath(`/admin/${r.key}`);
  redirect(`/admin/${r.key}/${res.id}?saved=1`);
}

export async function deleteResourceAction(resourceKey: string, id: string) {
  const r = getResource(resourceKey);
  if (!r || !r.remove) throw new Error("Delete not allowed for this resource");
  const user = await requireUser(r.remove);
  try {
    await deleteRow(r, id, user.id);
  } catch (e) {
    redirect(`/admin/${r.key}/${id}?error=${encodeURIComponent(friendlyDbError(e))}`);
  }
  revalidatePath(`/admin/${r.key}`);
  redirect(`/admin/${r.key}?deleted=1`);
}
