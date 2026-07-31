"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { AttachmentType, StepConfig, StepKind } from "@/lib/data/types";
import {
  addAttachment,
  addEdge,
  addStep,
  deleteProcess,
  duplicateStep,
  getProcess,
  insertStepOnEdge,
  moveStep,
  removeAttachment,
  removeEdge,
  removeStep,
  toggleStep,
  updateEdgeLabel,
  updateProcess,
  updateStep,
} from "@/lib/data/store";

export async function getProcessFlowAction(processId: string) {
  const process = await getProcess(processId);
  return { steps: process?.steps ?? [], edges: process?.edges ?? [] };
}

export async function toggleStepAction(processId: string, stepId: string) {
  await toggleStep(stepId);
  revalidatePath(`/procesos/${processId}`);
}

export async function addStepAction(
  processId: string,
  kind: StepKind,
  text: string,
  config?: StepConfig,
) {
  const step = await addStep(processId, kind, text, config);
  revalidatePath(`/procesos/${processId}`);
  return step;
}

export async function updateStepAction(
  processId: string,
  stepId: string,
  text: string,
  config?: StepConfig,
) {
  await updateStep(stepId, { text, config });
  revalidatePath(`/procesos/${processId}`);
}

export async function duplicateStepAction(processId: string, stepId: string) {
  const step = await duplicateStep(stepId);
  revalidatePath(`/procesos/${processId}`);
  return step;
}

export async function insertStepOnEdgeAction(
  processId: string,
  edgeId: string,
  kind: StepKind,
  text: string,
  config?: StepConfig,
) {
  const step = await insertStepOnEdge(edgeId, kind, text, config);
  revalidatePath(`/procesos/${processId}`);
  return step;
}

export async function removeStepAction(processId: string, stepId: string) {
  await removeStep(stepId);
  revalidatePath(`/procesos/${processId}`);
}

export async function moveStepAction(
  processId: string,
  stepId: string,
  targetEdgeId: string,
) {
  await moveStep(stepId, targetEdgeId);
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
