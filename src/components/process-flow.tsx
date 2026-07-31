"use client";

import { useCallback, useMemo, useState, useTransition } from "react";
import dagre from "@dagrejs/dagre";
import {
  Background,
  BaseEdge,
  Controls,
  EdgeLabelRenderer,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  ReactFlowProvider,
  getBezierPath,
  type Connection,
  type Edge,
  type EdgeProps,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/base.css";
import {
  Bell,
  Clock,
  Copy,
  CornerDownRight,
  Flag,
  GitBranch,
  MoreHorizontal,
  Paperclip,
  Pencil,
  Plus,
  SquareCheck,
  StickyNote,
  Tag,
  Trash2,
  User as UserIcon,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Step, StepConfig, StepEdge, StepKind } from "@/lib/data/types";
import {
  addEdgeAction,
  addStepAction,
  duplicateStepAction,
  getProcessFlowAction,
  insertStepOnEdgeAction,
  removeEdgeAction,
  removeStepAction,
  toggleStepAction,
  updateEdgeLabelAction,
  updateStepAction,
} from "@/app/procesos/[id]/actions";

const STEP_KINDS: StepKind[] = [
  "action",
  "owner",
  "condition",
  "goto",
  "tag",
  "note",
  "delay",
  "notification",
  "attachment",
  "end",
];

const KIND_META: Record<
  StepKind,
  { label: string; icon: LucideIcon; accent: keyof typeof ACCENT_CLASSES }
> = {
  action: { label: "Acción", icon: SquareCheck, accent: "primary" },
  owner: { label: "Responsable", icon: UserIcon, accent: "info" },
  condition: { label: "Condición", icon: GitBranch, accent: "warning" },
  goto: { label: "Ir a paso", icon: CornerDownRight, accent: "info" },
  tag: { label: "Etiqueta", icon: Tag, accent: "primary" },
  note: { label: "Notas", icon: StickyNote, accent: "muted" },
  delay: { label: "Espera", icon: Clock, accent: "warning" },
  notification: { label: "Notificación", icon: Bell, accent: "info" },
  attachment: { label: "Adjunto", icon: Paperclip, accent: "primary" },
  end: { label: "Fin", icon: Flag, accent: "success" },
};

const ACCENT_CLASSES = {
  primary: "bg-primary/15 text-primary",
  info: "bg-info/15 text-info",
  warning: "bg-warning/15 text-warning",
  success: "bg-success/15 text-success",
  muted: "bg-muted text-muted-foreground",
} as const;

function KindPickerContent({ onPick }: { onPick: (kind: StepKind) => void }) {
  return (
    <DropdownMenuContent align="center" className="w-56">
      <DropdownMenuGroup>
        <DropdownMenuLabel>Elegí un tipo de paso</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {STEP_KINDS.map((kind) => {
          const meta = KIND_META[kind];
          const Icon = meta.icon;
          return (
            <DropdownMenuItem key={kind} onClick={() => onPick(kind)}>
              <span
                className={cn(
                  "flex size-5 items-center justify-center rounded",
                  ACCENT_CLASSES[meta.accent],
                )}
              >
                <Icon className="size-3" />
              </span>
              {meta.label}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuGroup>
    </DropdownMenuContent>
  );
}

interface StepNodeData extends Record<string, unknown> {
  step: Step;
  onToggle: (id: string) => void;
  onEdit: (id: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}
type StepNodeType = Node<StepNodeData, "stepNode">;

function StepNodeView({ id, data }: NodeProps<StepNodeType>) {
  const meta = KIND_META[data.step.kind];
  const Icon = meta.icon;
  return (
    <div className="flex w-[260px] items-start gap-2 rounded-2xl border border-border bg-card px-3 py-2.5 shadow-premium">
      <Handle type="target" position={Position.Top} />
      <span
        className={cn(
          "flex size-7 shrink-0 items-center justify-center rounded-lg",
          ACCENT_CLASSES[meta.accent],
        )}
      >
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
          {meta.label}
        </p>
        <p
          className={cn(
            "truncate text-sm",
            data.step.isDone && "text-muted-foreground line-through",
          )}
        >
          {data.step.text}
        </p>
      </div>
      <Checkbox
        checked={data.step.isDone}
        onCheckedChange={() => data.onToggle(id)}
        className="nodrag mt-0.5"
      />
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="ghost" size="icon-sm" className="nodrag" />}
        >
          <MoreHorizontal className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => data.onEdit(id)}>
            <Pencil className="size-4" /> Editar
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => data.onDuplicate(id)}>
            <Copy className="size-4" /> Duplicar
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => data.onDelete(id)}>
            <Trash2 className="size-4" /> Eliminar
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

function GhostNodeView() {
  return (
    <div style={{ width: 1, height: 1 }}>
      <Handle type="target" position={Position.Top} style={{ opacity: 0 }} />
    </div>
  );
}

const nodeTypes = { stepNode: StepNodeView, ghost: GhostNodeView };

interface InsertEdgeData extends Record<string, unknown> {
  label?: string;
  isVirtual?: boolean;
  onPick: (kind: StepKind) => void;
  onLabelChange?: (label: string) => void;
  onLabelCommit?: (label: string) => void;
  onRemove?: () => void;
}
type InsertEdgeType = Edge<InsertEdgeData, "insertEdge">;

function InsertEdgeView({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  markerEnd,
  data,
}: EdgeProps<InsertEdgeType>) {
  const [path, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
  });
  if (!data) return <BaseEdge id={id} path={path} />;

  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        markerEnd={data.isVirtual ? undefined : markerEnd}
        style={data.isVirtual ? { strokeDasharray: 4, opacity: 0.35 } : undefined}
      />
      <EdgeLabelRenderer>
        <div
          style={{
            position: "absolute",
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
          }}
          className="nodrag nopan flex items-center gap-1"
        >
          {!data.isVirtual && (
            <input
              defaultValue={data.label ?? ""}
              placeholder="Etiqueta"
              onChange={(e) => data.onLabelChange?.(e.target.value)}
              onBlur={(e) => data.onLabelCommit?.(e.target.value)}
              className="h-6 w-16 rounded-md border border-border bg-input px-1.5 text-[11px] text-foreground outline-none focus:border-ring"
            />
          )}
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button size="icon-sm" className="size-6 rounded-full" />
              }
            >
              <Plus className="size-3.5" />
            </DropdownMenuTrigger>
            <KindPickerContent onPick={data.onPick} />
          </DropdownMenu>
          {!data.isVirtual && data.onRemove && (
            <button
              type="button"
              onClick={data.onRemove}
              className="text-muted-foreground hover:text-destructive"
              aria-label="Borrar conexión"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
      </EdgeLabelRenderer>
    </>
  );
}

const edgeTypes = { insertEdge: InsertEdgeView };

const NODE_WIDTH = 260;
const NODE_HEIGHT = 68;
const GHOST_SIZE = 1;

function layoutFlow(steps: Step[], edgesData: StepEdge[]) {
  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: "TB", nodesep: 56, ranksep: 56 });
  g.setDefaultEdgeLabel(() => ({}));

  steps.forEach((s) => g.setNode(s.id, { width: NODE_WIDTH, height: NODE_HEIGHT }));

  const hasOutgoing = new Set(edgesData.map((e) => e.sourceStepId));
  const leaves = steps.filter((s) => !hasOutgoing.has(s.id));
  leaves.forEach((leaf) =>
    g.setNode(`ghost-${leaf.id}`, { width: GHOST_SIZE, height: GHOST_SIZE }),
  );

  edgesData.forEach((e) => g.setEdge(e.sourceStepId, e.targetStepId));
  leaves.forEach((leaf) => g.setEdge(leaf.id, `ghost-${leaf.id}`));

  dagre.layout(g);

  const positions: Record<string, { x: number; y: number }> = {};
  steps.forEach((s) => {
    const p = g.node(s.id);
    positions[s.id] = { x: p.x - NODE_WIDTH / 2, y: p.y - NODE_HEIGHT / 2 };
  });
  leaves.forEach((leaf) => {
    const p = g.node(`ghost-${leaf.id}`);
    positions[`ghost-${leaf.id}`] = {
      x: p.x - GHOST_SIZE / 2,
      y: p.y - GHOST_SIZE / 2,
    };
  });

  return { positions, leaves };
}

type DialogTarget =
  | { mode: "insert"; edgeId: string; kind: StepKind }
  | { mode: "append"; stepId: string; kind: StepKind }
  | { mode: "add"; kind: StepKind }
  | { mode: "edit"; stepId: string; kind: StepKind }
  | null;

function ProcessFlowInner({
  processId,
  steps: initialSteps,
  edges: initialEdges,
}: {
  processId: string;
  steps: Step[];
  edges: StepEdge[];
}) {
  const [, startTransition] = useTransition();
  const [steps, setSteps] = useState<Step[]>(initialSteps);
  const [edgesData, setEdgesData] = useState<StepEdge[]>(initialEdges);
  const [dialogTarget, setDialogTarget] = useState<DialogTarget>(null);
  const [formText, setFormText] = useState("");
  const [formConfig, setFormConfig] = useState<StepConfig>({});

  const refreshFlow = useCallback(async () => {
    const fresh = await getProcessFlowAction(processId);
    setSteps(fresh.steps);
    setEdgesData(fresh.edges);
  }, [processId]);

  const handleToggle = useCallback(
    (stepId: string) => {
      setSteps((prev) =>
        prev.map((s) => (s.id === stepId ? { ...s, isDone: !s.isDone } : s)),
      );
      startTransition(() => {
        toggleStepAction(processId, stepId);
      });
    },
    [processId],
  );

  const handleDuplicate = useCallback(
    (stepId: string) => {
      startTransition(async () => {
        await duplicateStepAction(processId, stepId);
        await refreshFlow();
      });
    },
    [processId, refreshFlow],
  );

  const handleDelete = useCallback(
    (stepId: string) => {
      startTransition(async () => {
        await removeStepAction(processId, stepId);
        await refreshFlow();
      });
    },
    [processId, refreshFlow],
  );

  const handleEdgeLabelChange = useCallback((edgeId: string, label: string) => {
    setEdgesData((prev) =>
      prev.map((e) => (e.id === edgeId ? { ...e, label } : e)),
    );
  }, []);

  const handleEdgeLabelCommit = useCallback(
    (edgeId: string, label: string) => {
      startTransition(() => {
        updateEdgeLabelAction(processId, edgeId, label);
      });
    },
    [processId],
  );

  const handleRemoveEdge = useCallback(
    (edgeId: string) => {
      startTransition(async () => {
        await removeEdgeAction(processId, edgeId);
        await refreshFlow();
      });
    },
    [processId, refreshFlow],
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target) return;
      startTransition(async () => {
        await addEdgeAction(processId, connection.source!, connection.target!, "");
        await refreshFlow();
      });
    },
    [processId, refreshFlow],
  );

  const openEditDialog = useCallback(
    (stepId: string) => {
      const step = steps.find((s) => s.id === stepId);
      if (!step) return;
      setDialogTarget({ mode: "edit", stepId, kind: step.kind });
      setFormText(step.text);
      setFormConfig(step.config);
    },
    [steps],
  );

  const openCreateDialog = useCallback(
    (
      target: { mode: "insert"; edgeId: string } | { mode: "append"; stepId: string },
      kind: StepKind,
    ) => {
      setDialogTarget({ ...target, kind });
      setFormText("");
      setFormConfig({});
    },
    [],
  );

  const openAddFirstDialog = useCallback((kind: StepKind) => {
    setDialogTarget({ mode: "add", kind });
    setFormText("");
    setFormConfig({});
  }, []);

  const handleDialogSubmit = useCallback(() => {
    if (!dialogTarget) return;
    const text = formText.trim() || KIND_META[dialogTarget.kind].label;
    const config = formConfig;
    const target = dialogTarget;

    if (target.mode === "edit") {
      setSteps((prev) =>
        prev.map((s) => (s.id === target.stepId ? { ...s, text, config } : s)),
      );
      startTransition(() => {
        updateStepAction(processId, target.stepId, text, config);
      });
      setDialogTarget(null);
      return;
    }

    setDialogTarget(null);
    startTransition(async () => {
      let created: Step | undefined;
      if (target.mode === "insert") {
        created = await insertStepOnEdgeAction(
          processId,
          target.edgeId,
          target.kind,
          text,
          config,
        );
      } else if (target.mode === "append") {
        created = await addStepAction(processId, target.kind, text, config);
        if (created) {
          await addEdgeAction(processId, target.stepId, created.id, "");
        }
      } else {
        created = await addStepAction(processId, target.kind, text, config);
      }

      if (created && target.kind === "condition") {
        const [end1, end2] = await Promise.all([
          addStepAction(processId, "end", "Fin"),
          addStepAction(processId, "end", "Fin"),
        ]);
        await Promise.all([
          end1 ? addEdgeAction(processId, created.id, end1.id, "Sí") : undefined,
          end2 ? addEdgeAction(processId, created.id, end2.id, "No") : undefined,
        ]);
      }

      await refreshFlow();
    });
  }, [dialogTarget, formText, formConfig, processId, refreshFlow]);

  const { nodes, edges } = useMemo(() => {
    const { positions, leaves } = layoutFlow(steps, edgesData);

    const flowNodes: Node[] = steps.map((s) => ({
      id: s.id,
      type: "stepNode",
      position: positions[s.id] ?? { x: 0, y: 0 },
      data: {
        step: s,
        onToggle: handleToggle,
        onEdit: openEditDialog,
        onDuplicate: handleDuplicate,
        onDelete: handleDelete,
      },
    }));

    const ghostNodes: Node[] = leaves.map((leaf) => ({
      id: `ghost-${leaf.id}`,
      type: "ghost",
      position: positions[`ghost-${leaf.id}`] ?? { x: 0, y: 0 },
      data: {},
      draggable: false,
      selectable: false,
    }));

    const realEdges: InsertEdgeType[] = edgesData.map((e) => ({
      id: e.id,
      source: e.sourceStepId,
      target: e.targetStepId,
      type: "insertEdge",
      markerEnd: { type: MarkerType.ArrowClosed },
      data: {
        label: e.label,
        onPick: (kind: StepKind) =>
          openCreateDialog({ mode: "insert", edgeId: e.id }, kind),
        onLabelChange: (label: string) => handleEdgeLabelChange(e.id, label),
        onLabelCommit: (label: string) => handleEdgeLabelCommit(e.id, label),
        onRemove: () => handleRemoveEdge(e.id),
      },
    }));

    const virtualEdges: InsertEdgeType[] = leaves.map((leaf) => ({
      id: `virtual-${leaf.id}`,
      source: leaf.id,
      target: `ghost-${leaf.id}`,
      type: "insertEdge",
      data: {
        isVirtual: true,
        onPick: (kind: StepKind) =>
          openCreateDialog({ mode: "append", stepId: leaf.id }, kind),
      },
    }));

    return { nodes: [...flowNodes, ...ghostNodes], edges: [...realEdges, ...virtualEdges] };
  }, [
    steps,
    edgesData,
    handleToggle,
    handleDuplicate,
    handleDelete,
    handleEdgeLabelChange,
    handleEdgeLabelCommit,
    handleRemoveEdge,
    openEditDialog,
    openCreateDialog,
  ]);

  const dialog = (
    <Dialog
      open={dialogTarget !== null}
      onOpenChange={(open) => !open && setDialogTarget(null)}
    >
      <DialogContent>
        {dialogTarget && (
          <>
            <DialogHeader>
              <DialogTitle>
                {dialogTarget.mode === "edit"
                  ? "Editar paso"
                  : `Nuevo paso: ${KIND_META[dialogTarget.kind].label}`}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="step-text">
                  {dialogTarget.kind === "condition" ? "Pregunta" : "Texto"}
                </Label>
                <Textarea
                  id="step-text"
                  value={formText}
                  onChange={(e) => setFormText(e.target.value)}
                  autoFocus
                  rows={2}
                />
              </div>
              {dialogTarget.kind === "delay" && (
                <div className="flex gap-2">
                  <Input
                    type="number"
                    placeholder="Cantidad"
                    value={String(formConfig.amount ?? "")}
                    onChange={(e) =>
                      setFormConfig((c) => ({ ...c, amount: Number(e.target.value) }))
                    }
                  />
                  <select
                    value={String(formConfig.unit ?? "minutos")}
                    onChange={(e) =>
                      setFormConfig((c) => ({ ...c, unit: e.target.value }))
                    }
                    className="rounded-md border border-border bg-input px-2 text-sm text-foreground"
                  >
                    <option value="minutos">minutos</option>
                    <option value="horas">horas</option>
                    <option value="días">días</option>
                  </select>
                </div>
              )}
              {dialogTarget.kind === "notification" && (
                <div className="space-y-1.5">
                  <Label htmlFor="step-recipient">Avisar a</Label>
                  <Input
                    id="step-recipient"
                    placeholder="Nombre o rol"
                    value={String(formConfig.recipient ?? "")}
                    onChange={(e) =>
                      setFormConfig((c) => ({ ...c, recipient: e.target.value }))
                    }
                  />
                </div>
              )}
              {dialogTarget.kind === "attachment" && (
                <div className="flex gap-2">
                  <select
                    value={String(formConfig.type ?? "link")}
                    onChange={(e) =>
                      setFormConfig((c) => ({ ...c, type: e.target.value }))
                    }
                    className="rounded-md border border-border bg-input px-2 text-sm text-foreground"
                  >
                    <option value="link">Enlace</option>
                    <option value="file">Archivo</option>
                    <option value="video">Video</option>
                    <option value="template">Plantilla</option>
                  </select>
                  <Input
                    placeholder="URL"
                    value={String(formConfig.url ?? "")}
                    onChange={(e) =>
                      setFormConfig((c) => ({ ...c, url: e.target.value }))
                    }
                  />
                </div>
              )}
            </div>
            <DialogFooter>
              <Button onClick={handleDialogSubmit}>Guardar</Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );

  if (steps.length === 0) {
    return (
      <div className="flex h-[420px] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-background">
        <p className="text-sm text-muted-foreground">Todavía no hay pasos.</p>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button />}>
            <Plus className="size-4" /> Agregar el primer paso
          </DropdownMenuTrigger>
          <KindPickerContent onPick={openAddFirstDialog} />
        </DropdownMenu>
        {dialog}
      </div>
    );
  }

  return (
    <div
      style={{ height: 480 }}
      className="overflow-hidden rounded-2xl border border-border bg-background"
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onConnect={onConnect}
        nodesDraggable={false}
        deleteKeyCode={null}
        fitView
      >
        <Background color="var(--color-border)" gap={20} />
        <Controls />
      </ReactFlow>
      {dialog}
    </div>
  );
}

export function ProcessFlow(props: {
  processId: string;
  steps: Step[];
  edges: StepEdge[];
}) {
  return (
    <ReactFlowProvider>
      <ProcessFlowInner {...props} />
    </ReactFlowProvider>
  );
}
