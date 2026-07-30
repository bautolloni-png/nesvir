"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createProcess } from "@/lib/data/store";
import { clearSession } from "@/lib/session";

export async function logout() {
  await clearSession();
  redirect("/login");
}

export async function createProcessAction(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const objective = String(formData.get("objective") ?? "").trim();
  const owner = String(formData.get("owner") ?? "").trim();
  const observations = String(formData.get("observations") ?? "").trim();
  const stepTexts = String(formData.get("steps") ?? "").split("\n");

  if (!name) return;

  const process = await createProcess({
    name,
    description,
    objective,
    owner,
    observations,
    stepTexts,
  });

  revalidatePath("/procesos");
  redirect(`/procesos/${process.id}`);
}
