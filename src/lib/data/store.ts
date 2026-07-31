import { createClient } from "@/lib/supabase/server";
import type {
  Attachment,
  AttachmentType,
  Organization,
  Process,
  ProcessWithSteps,
  Step,
  StepEdge,
  User,
} from "./types";

// PoC de un solo tenant (sección 5 de CLAUDE.md): se hardcodea la única
// organización en vez de resolver multi-tenant real.
const ORG_ID = "00000000-0000-0000-0000-000000000001";
const ORG: Organization = { id: ORG_ID, name: "Mi Empresa" };

function mapUser(row: {
  id: string;
  org_id: string;
  name: string;
  email: string;
}): User {
  return { id: row.id, orgId: row.org_id, name: row.name, email: row.email };
}

function mapProcess(row: {
  id: string;
  org_id: string;
  name: string;
  description: string;
  objective: string;
  owner: string;
  observations: string;
  position: number;
}): Process {
  return {
    id: row.id,
    orgId: row.org_id,
    name: row.name,
    description: row.description,
    objective: row.objective,
    owner: row.owner,
    observations: row.observations,
    position: row.position,
  };
}

function mapStep(row: {
  id: string;
  process_id: string;
  text: string;
  is_done: boolean;
  position_x: number;
  position_y: number;
}): Step {
  return {
    id: row.id,
    processId: row.process_id,
    text: row.text,
    isDone: row.is_done,
    positionX: row.position_x,
    positionY: row.position_y,
  };
}

function mapEdge(row: {
  id: string;
  process_id: string;
  source_step_id: string;
  target_step_id: string;
  label: string;
}): StepEdge {
  return {
    id: row.id,
    processId: row.process_id,
    sourceStepId: row.source_step_id,
    targetStepId: row.target_step_id,
    label: row.label,
  };
}

function mapAttachment(row: {
  id: string;
  process_id: string;
  type: AttachmentType;
  url: string;
  name: string;
}): Attachment {
  return {
    id: row.id,
    processId: row.process_id,
    type: row.type,
    url: row.url,
    name: row.name,
  };
}

export function getOrganization(): Organization {
  return ORG;
}

export async function findUserById(userId: string): Promise<User | undefined> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("users")
    .select()
    .eq("id", userId)
    .maybeSingle();
  return data ? mapUser(data) : undefined;
}

export async function findUserByEmail(
  email: string,
): Promise<User | undefined> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("users")
    .select()
    .ilike("email", email)
    .maybeSingle();
  return data ? mapUser(data) : undefined;
}

export async function loginOrCreateUser(
  name: string,
  email: string,
): Promise<User> {
  const existing = await findUserByEmail(email);
  if (existing) return existing;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("users")
    .insert({ org_id: ORG_ID, name, email })
    .select()
    .single();

  if (error) throw error;
  return mapUser(data);
}

export async function listProcesses(query?: string): Promise<Process[]> {
  const supabase = await createClient();
  let request = supabase
    .from("processes")
    .select()
    .eq("org_id", ORG_ID)
    .order("position", { ascending: true });

  const q = query?.trim();
  if (q) {
    const pattern = `%${q}%`;
    request = request.or(
      `name.ilike.${pattern},description.ilike.${pattern},objective.ilike.${pattern},owner.ilike.${pattern}`,
    );
  }

  const { data, error } = await request;
  if (error) throw error;
  return (data ?? []).map(mapProcess);
}

export async function hasAnyProcess(): Promise<boolean> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("processes")
    .select("id", { count: "exact", head: true })
    .eq("org_id", ORG_ID);
  if (error) throw error;
  return (count ?? 0) > 0;
}

export async function getProcess(
  processId: string,
): Promise<ProcessWithSteps | undefined> {
  const supabase = await createClient();
  const [{ data: process }, { data: steps }, { data: edges }, { data: attachments }] =
    await Promise.all([
      supabase.from("processes").select().eq("id", processId).maybeSingle(),
      supabase.from("steps").select().eq("process_id", processId),
      supabase.from("step_edges").select().eq("process_id", processId),
      supabase.from("attachments").select().eq("process_id", processId),
    ]);

  if (!process) return undefined;

  return {
    ...mapProcess(process),
    steps: (steps ?? []).map(mapStep),
    edges: (edges ?? []).map(mapEdge),
    attachments: (attachments ?? []).map(mapAttachment),
  };
}

export async function createProcess(input: {
  name: string;
  description: string;
  objective: string;
  owner: string;
  observations: string;
  stepTexts: string[];
}): Promise<Process> {
  const supabase = await createClient();

  const { count } = await supabase
    .from("processes")
    .select("id", { count: "exact", head: true })
    .eq("org_id", ORG_ID);
  const position = count ?? 0;

  const { data: process, error } = await supabase
    .from("processes")
    .insert({
      org_id: ORG_ID,
      name: input.name,
      description: input.description,
      objective: input.objective,
      owner: input.owner,
      observations: input.observations,
      position,
    })
    .select()
    .single();

  if (error) throw error;

  const stepRows = input.stepTexts
    .map((t) => t.trim())
    .filter(Boolean)
    .map((text, index) => ({
      process_id: process.id,
      text,
      position_x: 0,
      position_y: index * 120,
    }));

  if (stepRows.length > 0) {
    const { error: stepsError } = await supabase.from("steps").insert(stepRows);
    if (stepsError) throw stepsError;
  }

  return mapProcess(process);
}

export async function updateProcess(
  processId: string,
  input: {
    name: string;
    description: string;
    objective: string;
    owner: string;
    observations: string;
  },
): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("processes")
    .update(input)
    .eq("id", processId);
  if (error) throw error;
}

export async function deleteProcess(processId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("processes").delete().eq("id", processId);
  if (error) throw error;
}

export async function toggleStep(stepId: string): Promise<void> {
  const supabase = await createClient();
  const { data: step } = await supabase
    .from("steps")
    .select("is_done")
    .eq("id", stepId)
    .maybeSingle();
  if (!step) return;

  const { error } = await supabase
    .from("steps")
    .update({ is_done: !step.is_done })
    .eq("id", stepId);
  if (error) throw error;
}

export async function addStep(
  processId: string,
  text: string,
  x: number,
  y: number,
): Promise<Step | undefined> {
  const trimmed = text.trim();
  if (!trimmed) return undefined;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("steps")
    .insert({ process_id: processId, text: trimmed, position_x: x, position_y: y })
    .select()
    .single();
  if (error) throw error;
  return mapStep(data);
}

export async function updateStepPosition(
  stepId: string,
  x: number,
  y: number,
): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("steps")
    .update({ position_x: x, position_y: y })
    .eq("id", stepId);
  if (error) throw error;
}

export async function removeStep(stepId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("steps").delete().eq("id", stepId);
  if (error) throw error;
}

export async function addEdge(
  processId: string,
  sourceStepId: string,
  targetStepId: string,
  label: string,
): Promise<StepEdge> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("step_edges")
    .insert({
      process_id: processId,
      source_step_id: sourceStepId,
      target_step_id: targetStepId,
      label: label.trim(),
    })
    .select()
    .single();
  if (error) throw error;
  return mapEdge(data);
}

export async function updateEdgeLabel(
  edgeId: string,
  label: string,
): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("step_edges")
    .update({ label: label.trim() })
    .eq("id", edgeId);
  if (error) throw error;
}

export async function removeEdge(edgeId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("step_edges")
    .delete()
    .eq("id", edgeId);
  if (error) throw error;
}

export async function addAttachment(
  processId: string,
  input: { type: AttachmentType; url: string; name: string },
): Promise<void> {
  if (!input.url.trim() || !input.name.trim()) return;

  const supabase = await createClient();
  const { error } = await supabase.from("attachments").insert({
    process_id: processId,
    type: input.type,
    url: input.url,
    name: input.name,
  });
  if (error) throw error;
}

export async function removeAttachment(attachmentId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("attachments")
    .delete()
    .eq("id", attachmentId);
  if (error) throw error;
}
