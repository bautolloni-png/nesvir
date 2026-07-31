export type AttachmentType = "file" | "link" | "video" | "template";

export type StepKind =
  | "action"
  | "owner"
  | "condition"
  | "goto"
  | "tag"
  | "note"
  | "delay"
  | "notification"
  | "attachment"
  | "end";

export type StepConfig = Record<string, string | number>;

export interface Organization {
  id: string;
  name: string;
}

export interface User {
  id: string;
  orgId: string;
  name: string;
  email: string;
}

export interface Step {
  id: string;
  processId: string;
  kind: StepKind;
  text: string;
  isDone: boolean;
  config: StepConfig;
}

export interface StepEdge {
  id: string;
  processId: string;
  sourceStepId: string;
  targetStepId: string;
  label: string;
}

export interface Attachment {
  id: string;
  processId: string;
  type: AttachmentType;
  url: string;
  name: string;
}

export interface Process {
  id: string;
  orgId: string;
  name: string;
  description: string;
  objective: string;
  owner: string;
  observations: string;
  position: number;
}

export interface ProcessWithSteps extends Process {
  steps: Step[];
  edges: StepEdge[];
  attachments: Attachment[];
}
