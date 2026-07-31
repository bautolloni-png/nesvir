export type AttachmentType = "file" | "link" | "video" | "template";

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
  text: string;
  isDone: boolean;
  positionX: number;
  positionY: number;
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
