import type {
  Attachment,
  AttachmentType,
  Organization,
  Process,
  ProcessWithSteps,
  Step,
  User,
} from "./types";

// Almacén en memoria del proceso Node: sirve para el PoC y se reinicia junto
// con el servidor de desarrollo. Se reemplaza por Supabase sin tocar las
// páginas, que solo conocen estas funciones.

const organization: Organization = { id: "org-1", name: "Mi Empresa" };

const users: User[] = [];
const processes: Process[] = [];
const steps: Step[] = [];
const attachments: Attachment[] = [];

let nextId = 1;
function id(prefix: string) {
  return `${prefix}-${nextId++}`;
}

export function getOrganization(): Organization {
  return organization;
}

export function findUserById(userId: string): User | undefined {
  return users.find((u) => u.id === userId);
}

export function findUserByEmail(email: string): User | undefined {
  return users.find((u) => u.email.toLowerCase() === email.toLowerCase());
}

export function loginOrCreateUser(name: string, email: string): User {
  const existing = findUserByEmail(email);
  if (existing) return existing;

  const user: User = { id: id("user"), orgId: organization.id, name, email };
  users.push(user);
  return user;
}

export function listProcesses(query?: string): Process[] {
  const sorted = [...processes].sort((a, b) => a.position - b.position);
  if (!query?.trim()) return sorted;

  const q = query.trim().toLowerCase();
  return sorted.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.objective.toLowerCase().includes(q) ||
      p.owner.toLowerCase().includes(q),
  );
}

export function getProcess(processId: string): ProcessWithSteps | undefined {
  const process = processes.find((p) => p.id === processId);
  if (!process) return undefined;

  return {
    ...process,
    steps: steps
      .filter((s) => s.processId === processId)
      .sort((a, b) => a.position - b.position),
    attachments: attachments.filter((a) => a.processId === processId),
  };
}

export function createProcess(input: {
  name: string;
  description: string;
  objective: string;
  owner: string;
  observations: string;
  stepTexts: string[];
}): Process {
  const process: Process = {
    id: id("process"),
    orgId: organization.id,
    name: input.name,
    description: input.description,
    objective: input.objective,
    owner: input.owner,
    observations: input.observations,
    position: processes.length,
  };
  processes.push(process);

  input.stepTexts
    .map((t) => t.trim())
    .filter(Boolean)
    .forEach((text, index) => {
      steps.push({
        id: id("step"),
        processId: process.id,
        text,
        isDone: false,
        position: index,
      });
    });

  return process;
}

export function updateProcess(
  processId: string,
  input: {
    name: string;
    description: string;
    objective: string;
    owner: string;
    observations: string;
  },
): void {
  const process = processes.find((p) => p.id === processId);
  if (!process) return;
  Object.assign(process, input);
}

export function deleteProcess(processId: string): void {
  const index = processes.findIndex((p) => p.id === processId);
  if (index !== -1) processes.splice(index, 1);

  for (let i = steps.length - 1; i >= 0; i--) {
    if (steps[i].processId === processId) steps.splice(i, 1);
  }
  for (let i = attachments.length - 1; i >= 0; i--) {
    if (attachments[i].processId === processId) attachments.splice(i, 1);
  }
}

export function toggleStep(stepId: string): void {
  const step = steps.find((s) => s.id === stepId);
  if (step) step.isDone = !step.isDone;
}

export function addStep(processId: string, text: string): void {
  const trimmed = text.trim();
  if (!trimmed) return;
  const position = steps.filter((s) => s.processId === processId).length;
  steps.push({ id: id("step"), processId, text: trimmed, isDone: false, position });
}

export function removeStep(stepId: string): void {
  const index = steps.findIndex((s) => s.id === stepId);
  if (index !== -1) steps.splice(index, 1);
}

export function moveStep(stepId: string, direction: "up" | "down"): void {
  const step = steps.find((s) => s.id === stepId);
  if (!step) return;

  const siblings = steps
    .filter((s) => s.processId === step.processId)
    .sort((a, b) => a.position - b.position);

  const index = siblings.findIndex((s) => s.id === stepId);
  const swapIndex = direction === "up" ? index - 1 : index + 1;
  if (swapIndex < 0 || swapIndex >= siblings.length) return;

  const other = siblings[swapIndex];
  const tmp = step.position;
  step.position = other.position;
  other.position = tmp;
}

export function addAttachment(
  processId: string,
  input: { type: AttachmentType; url: string; name: string },
): void {
  if (!input.url.trim() || !input.name.trim()) return;
  attachments.push({ id: id("attachment"), processId, ...input });
}

export function removeAttachment(attachmentId: string): void {
  const index = attachments.findIndex((a) => a.id === attachmentId);
  if (index !== -1) attachments.splice(index, 1);
}
