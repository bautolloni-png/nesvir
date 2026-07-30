"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { AttachmentType } from "@/lib/data/types";
import {
  addAttachment,
  addStep,
  deleteProcess,
  moveStep,
  removeAttachment,
  removeStep,
  toggleStep,
  updateProcess,
} from "@/lib/data/store";

export async function toggleStepAction(processId: string, stepId: string) {
  await toggleStep(stepId);
  revalidatePath(`/procesos/${processId}`);
}

export async function addStepAction(processId: string, formData: FormData) {
  const text = String(formData.get("text") ?? "");
  await addStep(processId, text);
  revalidatePath(`/procesos/${processId}`);
}

export async function removeStepAction(processId: string, stepId: string) {
  await removeStep(stepId);
  revalidatePath(`/procesos/${processId}`);
}

export async function moveStepAction(
  processId: string,
  stepId: string,
  direction: "up" | "down",
) {
  await moveStep(stepId, direction);
  revalidatePath(`/procesos/${processId}`);
}

export async function addAttachmentAction(
  processId: string,
  formData: FormData,
) {
  const type = String(formData.get("type") ?? "link") as AttachmentType;
  const name = String(formData.get("name") ?? "");
  const url = String(formData.get("url") ?? "");
  await addAttachment(processId, { type, name, url });
  revalidatePath(`/procesos/${processId}`);
}

export async function removeAttachmentAction(
  processId: string,
  attachmentId: string,
) {
  await removeAttachment(attachmentId);
  revalidatePath(`/procesos/${processId}`);
}

export async function updateProcessAction(
  processId: string,
  formData: FormData,
) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return;

  await updateProcess(processId, {
    name,
    description: String(formData.get("description") ?? "").trim(),
    objective: String(formData.get("objective") ?? "").trim(),
    owner: String(formData.get("owner") ?? "").trim(),
    observations: String(formData.get("observations") ?? "").trim(),
  });

  revalidatePath(`/procesos/${processId}`);
  redirect(`/procesos/${processId}`);
}

export async function deleteProcessAction(processId: string) {
  await deleteProcess(processId);
  revalidatePath("/procesos");
  redirect("/procesos");
}
