import { createClient } from "@/lib/supabase/server";
import type {
  Attachment,
  AttachmentType,
  Organization,
  Process,
  ProcessWithSteps,
  Step,
  StepConfig,
  StepEdge,
  StepKind,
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
  kind: StepKind;
  text: string;
  is_done: boolean;
  config: StepConfig;
}): Step {
  return {
    id: row.id,
    processId: row.process_id,
    kind: row.kind,
    text: row.text,
    isDone: row.is_done,
    config: row.config ?? {},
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

  const stepTexts = input.stepTexts.map((t) => t.trim()).filter(Boolean);

  if (stepTexts.length > 0) {
    const { data: insertedSteps, error: stepsError } = await supabase
      .from("steps")
      .insert(stepTexts.map((text) => ({ process_id: process.id, text })))
      .select();
    if (stepsError) throw stepsError;

    // Encadena los pasos creados desde el textarea en orden lineal, para
    // que el flujo arranque conectado en vez de como nodos sueltos.
    const edgeRows = insertedSteps
      .slice(0, -1)
      .map((step, index) => ({
        process_id: process.id,
        source_step_id: step.id,
        target_step_id: insertedSteps[index + 1].id,
        label: "",
      }));
    if (edgeRows.length > 0) {
      const { error: edgesError } = await supabase
        .from("step_edges")
        .insert(edgeRows);
      if (edgesError) throw edgesError;
    }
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
  kind: StepKind,
  text: string,
  config: StepConfig = {},
): Promise<Step | undefined> {
  const trimmed = text.trim();
  if (!trimmed) return undefined;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("steps")
    .insert({ process_id: processId, kind, text: trimmed, config })
    .select()
    .single();
  if (error) throw error;
  return mapStep(data);
}

export async function updateStep(
  stepId: string,
  input: { text: string; config?: StepConfig },
): Promise<void> {
  const supabase = await createClient();
  const update: { text: string; config?: StepConfig } = { text: input.text.trim() };
  if (input.config) update.config = input.config;
  const { error } = await supabase.from("steps").update(update).eq("id", stepId);
  if (error) throw error;
}

export async function duplicateStep(stepId: string): Promise<Step | undefined> {
  const supabase = await createClient();
  const { data: original } = await supabase
    .from("steps")
    .select()
    .eq("id", stepId)
    .maybeSingle();
  if (!original) return undefined;

  const { data, error } = await supabase
    .from("steps")
    .insert({
      process_id: original.process_id,
      kind: original.kind,
      text: original.text,
      config: original.config,
    })
    .select()
    .single();
  if (error) throw error;
  return mapStep(data);
}

export async function insertStepOnEdge(
  edgeId: string,
  kind: StepKind,
  text: string,
  config: StepConfig = {},
): Promise<Step | undefined> {
  const trimmed = text.trim();
  if (!trimmed) return undefined;

  const supabase = await createClient();
  const { data: edge } = await supabase
    .from("step_edges")
    .select()
    .eq("id", edgeId)
    .maybeSingle();
  if (!edge) return undefined;

  const { data: step, error: stepError } = await supabase
    .from("steps")
    .insert({ process_id: edge.process_id, kind, text: trimmed, config })
    .select()
    .single();
  if (stepError) throw stepError;

  const { error: deleteError } = await supabase
    .from("step_edges")
    .delete()
    .eq("id", edgeId);
  if (deleteError) throw deleteError;

  const { error: insertError } = await supabase.from("step_edges").insert([
    {
      process_id: edge.process_id,
      source_step_id: edge.source_step_id,
      target_step_id: step.id,
      label: edge.label,
    },
    {
      process_id: edge.process_id,
      source_step_id: step.id,
      target_step_id: edge.target_step_id,
      label: "",
    },
  ]);
  if (insertError) throw insertError;

  return mapStep(step);
}

export async function removeStep(stepId: string): Promise<void> {
  const supabase = await createClient();

  const [{ data: incoming }, { data: outgoing }] = await Promise.all([
    supabase.from("step_edges").select().eq("target_step_id", stepId),
    supabase.from("step_edges").select().eq("source_step_id", stepId),
  ]);

  // Si el paso es lineal (una entrada, una salida), reconecta el
  // predecesor con el sucesor para no cortar la cadena. Si tiene varias
  // salidas (condición) o ninguna (nodo final), no hay una reconexión
  // obvia — se borra sin más.
  if (incoming?.length === 1 && outgoing?.length === 1) {
    const { error } = await supabase.from("step_edges").insert({
      process_id: incoming[0].process_id,
      source_step_id: incoming[0].source_step_id,
      target_step_id: outgoing[0].target_step_id,
      label: incoming[0].label,
    });
    if (error) throw error;
  }

  const { error } = await supabase.from("steps").delete().eq("id", stepId);
  if (error) throw error;
}

export async function moveStep(stepId: string, targetEdgeId: string): Promise<void> {
  const supabase = await createClient();

  const [{ data: incoming }, { data: outgoing }, { data: targetEdge }] =
    await Promise.all([
      supabase.from("step_edges").select().eq("target_step_id", stepId),
      supabase.from("step_edges").select().eq("source_step_id", stepId),
      supabase.from("step_edges").select().eq("id", targetEdgeId).maybeSingle(),
    ]);
  if (!targetEdge) return;
  if (targetEdge.source_step_id === stepId || targetEdge.target_step_id === stepId) {
    return;
  }

  // Reconecta el predecesor/sucesor actual del paso antes de sacarlo de ahí,
  // igual que removeStep, para no cortar la cadena de la que se lo mueve.
  if (incoming?.length === 1 && outgoing?.length === 1) {
    const { error } = await supabase.from("step_edges").insert({
      process_id: incoming[0].process_id,
      source_step_id: incoming[0].source_step_id,
      target_step_id: outgoing[0].target_step_id,
      label: incoming[0].label,
    });
    if (error) throw error;
  }

  const oldEdgeIds = [...(incoming ?? []), ...(outgoing ?? [])].map((e) => e.id);
  if (oldEdgeIds.length > 0) {
    const { error } = await supabase.from("step_edges").delete().in("id", oldEdgeIds);
    if (error) throw error;
  }

  // Empalma el paso en la posición del edge destino (mismo patrón que insertStepOnEdge).
  const { error: deleteError } = await supabase
    .from("step_edges")
    .delete()
    .eq("id", targetEdgeId);
  if (deleteError) throw deleteError;

  const { error: insertError } = await supabase.from("step_edges").insert([
    {
      process_id: targetEdge.process_id,
      source_step_id: targetEdge.source_step_id,
      target_step_id: stepId,
      label: targetEdge.label,
    },
    {
      process_id: targetEdge.process_id,
      source_step_id: stepId,
      target_step_id: targetEdge.target_step_id,
      label: "",
    },
  ]);
  if (insertError) throw insertError;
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
