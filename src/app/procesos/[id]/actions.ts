"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { AttachmentType } from "@/lib/data/types";
import {
  addAttachment,
  addEdge,
  addStep,
  deleteProcess,
  removeAttachment,
  removeEdge,
  removeStep,
  toggleStep,
  updateEdgeLabel,
  updateProcess,
  updateStepPosition,
} from "@/lib/data/store";

export async function toggleStepAction(processId: string, stepId: string) {
  await toggleStep(stepId);
  revalidatePath(`/procesos/${processId}`);
}

export async function addStepAction(
  processId: string,
  text: string,
  x: number,
  y: number,
) {
  const step = await addStep(processId, text, x, y);
  revalidatePath(`/procesos/${processId}`);
  return step;
}

export async function removeStepAction(processId: string, stepId: string) {
  await removeStep(stepId);
  revalidatePath(`/procesos/${processId}`);
}

export async function updateStepPositionAction(
  processId: string,
  stepId: string,
  x: number,
  y: number,
) {
  await updateStepPosition(stepId, x, y);
  revalidatePath(`/procesos/${processId}`);
}

export async function addEdgeAction(
  processId: string,
  sourceStepId: string,
  targetStepId: string,
  label: string,
) {
  const edge = await addEdge(processId, sourceStepId, targetStepId, label);
  revalidatePath(`/procesos/${processId}`);
  return edge;
}

export async function updateEdgeLabelAction(
  processId: string,
  edgeId: string,
  label: string,
) {
  await updateEdgeLabel(edgeId, label);
  revalidatePath(`/procesos/${processId}`);
}

export async function removeEdgeAction(processId: string, edgeId: string) {
  await removeEdge(edgeId);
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
