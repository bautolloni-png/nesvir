"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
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
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  CornerDownRight,
  Flag,
  GitBranch,
  MoreHorizontal,
  Paperclip,
  Pencil,
  Plus,
  Search,
  SquareCheck,
  StickyNote,
  Tag,
  Trash2,
  User as UserIcon,
  X,
  Zap,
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
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { Step, StepConfig, StepEdge, StepKind } from "@/lib/data/types";
import {
  addEdgeAction,
  addStepAction,
  duplicateStepAction,
  getProcessFlowAction,
  insertStepOnEdgeAction,
  moveStepAction,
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
  action: { label: "Paso", icon: SquareCheck, accent: "primary" },
  owner: { label: "Responsable", icon: UserIcon, accent: "info" },
  condition: { label: "Si / Si no", icon: GitBranch, accent: "warning" },
  goto: { label: "Ir a", icon: CornerDownRight, accent: "info" },
  tag: { label: "Etiqueta", icon: Tag, accent: "primary" },
  note: { label: "Notas", icon: StickyNote, accent: "muted" },
  delay: { label: "Esperar", icon: Clock, accent: "warning" },
  notification: { label: "Notificación", icon: Bell, accent: "info" },
  attachment: { label: "Adjunto", icon: Paperclip, accent: "primary" },
  end: { label: "Fin", icon: Flag, accent: "success" },
};

const RECENT_KINDS_KEY = "nesvir:recent-step-kinds";

function loadRecentKinds(): StepKind[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_KINDS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((k): k is StepKind => STEP_KINDS.includes(k))
      : [];
  } catch {
    return [];
  }
}

function saveRecentKind(kind: StepKind) {
  if (typeof window === "undefined") return;
  const next = [kind, ...loadRecentKinds().filter((k) => k !== kind)].slice(0, 4);
  window.localStorage.setItem(RECENT_KINDS_KEY, JSON.stringify(next));
}

const ACCENT_CLASSES = {
  primary: "bg-primary/15 text-primary",
  info: "bg-info/15 text-info",
  warning: "bg-warning/15 text-warning",
  success: "bg-success/15 text-success",
  muted: "bg-muted text-muted-foreground",
} as const;

function ActionRow({ kind, onClick }: { kind: StepKind; onClick: () => void }) {
  const meta = KIND_META[kind];
  const Icon = meta.icon;
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-2.5 rounded-md px-1.5 py-1.5 text-left text-sm hover:bg-input"
    >
      <span
        className={cn(
          "flex size-6 shrink-0 items-center justify-center rounded-md",
          ACCENT_CLASSES[meta.accent],
        )}
      >
        <Icon className="size-3.5" />
      </span>
      <span className="flex-1 truncate">{meta.label}</span>
      <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
    </button>
  );
}

function ActionsPanel({ onPick }: { onPick: (kind: StepKind) => void }) {
  const [query, setQuery] = useState("");
  const [recentOpen, setRecentOpen] = useState(true);
  const [recentKinds, setRecentKinds] = useState<StepKind[]>(() => loadRecentKinds());

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return STEP_KINDS;
    return STEP_KINDS.filter((kind) =>
      KIND_META[kind].label.toLowerCase().includes(q),
    );
  }, [query]);

  const handlePick = useCallback(
    (kind: StepKind) => {
      saveRecentKind(kind);
      setRecentKinds(loadRecentKinds());
      onPick(kind);
    },
    [onPick],
  );

  return (
    <div className="w-72">
      <p className="mb-2 text-sm font-medium">Agregar paso</p>
      <div className="relative mb-2">
        <Search className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar acciones..."
          className="w-full rounded-md border border-border bg-input py-1.5 pr-2 pl-7 text-sm text-foreground outline-none focus:border-ring"
        />
      </div>
      <div className="mb-2 flex gap-4 border-b border-border text-sm">
        <span className="border-b-2 border-primary pb-1.5 font-medium text-foreground">
          Acciones
        </span>
        <span className="cursor-not-allowed pb-1.5 text-muted-foreground/50">
          Aplicaciones
        </span>
      </div>
      <div className="max-h-72 overflow-y-auto">
        {!query && recentKinds.length > 0 && (
          <div className="mb-1">
            <button
              type="button"
              onClick={() => setRecentOpen((v) => !v)}
              className="flex w-full items-center gap-1 rounded-md px-1.5 py-1 text-xs text-muted-foreground hover:bg-input"
            >
              <ChevronDown
                className={cn(
                  "size-3 transition-transform",
                  !recentOpen && "-rotate-90",
                )}
              />
              Acciones recientes
            </button>
            {recentOpen &&
              recentKinds.map((kind) => (
                <ActionRow
                  key={`recent-${kind}`}
                  kind={kind}
                  onClick={() => handlePick(kind)}
                />
              ))}
            <div className="my-1 border-t border-border" />
          </div>
        )}
        {filtered.length === 0 ? (
          <p className="px-1.5 py-4 text-center text-xs text-muted-foreground">
            No se encontraron acciones.
          </p>
        ) : (
          filtered.map((kind) => (
            <ActionRow key={kind} kind={kind} onClick={() => handlePick(kind)} />
          ))
        )}
      </div>
    </div>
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
      <div
        className="nodrag nopan flex items-center gap-1"
        onClick={(e) => e.stopPropagation()}
      >
        <Checkbox
          checked={data.step.isDone}
          onCheckedChange={() => data.onToggle(id)}
          className="mt-0.5"
        />
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" />}>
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
      </div>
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

function TriggerNodeView() {
  return (
    <div className="flex w-[260px] items-center gap-2 rounded-2xl border border-dashed border-primary/50 bg-primary/10 px-3 py-2.5">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/20 text-primary">
        <Zap className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
          Inicio
        </p>
        <p className="truncate text-sm">Inicio del proceso</p>
      </div>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

const nodeTypes = {
  stepNode: StepNodeView,
  ghost: GhostNodeView,
  trigger: TriggerNodeView,
};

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
  const [pickerOpen, setPickerOpen] = useState(false);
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
            pointerEvents: "all",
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
          <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
            <PopoverTrigger
              render={
                <Button size="icon-sm" className="size-6 rounded-full" />
              }
            >
              <Plus className="size-3.5" />
            </PopoverTrigger>
            <PopoverContent align="center" className="w-auto p-3">
              <ActionsPanel
                onPick={(kind) => {
                  setPickerOpen(false);
                  data.onPick(kind);
                }}
              />
            </PopoverContent>
          </Popover>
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
const TRIGGER_ID = "__trigger__";
const TRIGGER_GHOST_ID = "__trigger-ghost__";

function layoutFlow(steps: Step[], edgesData: StepEdge[]) {
  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: "TB", nodesep: 56, ranksep: 56 });
  g.setDefaultEdgeLabel(() => ({}));

  g.setNode(TRIGGER_ID, { width: NODE_WIDTH, height: NODE_HEIGHT });
  steps.forEach((s) => g.setNode(s.id, { width: NODE_WIDTH, height: NODE_HEIGHT }));

  const hasOutgoing = new Set(edgesData.map((e) => e.sourceStepId));
  const hasIncoming = new Set(edgesData.map((e) => e.targetStepId));
  const leaves = steps.filter((s) => !hasOutgoing.has(s.id));
  const roots = steps.filter((s) => !hasIncoming.has(s.id));

  leaves.forEach((leaf) =>
    g.setNode(`ghost-${leaf.id}`, { width: GHOST_SIZE, height: GHOST_SIZE }),
  );

  edgesData.forEach((e) => g.setEdge(e.sourceStepId, e.targetStepId));
  leaves.forEach((leaf) => g.setEdge(leaf.id, `ghost-${leaf.id}`));

  if (roots.length > 0) {
    roots.forEach((root) => g.setEdge(TRIGGER_ID, root.id));
  } else {
    g.setNode(TRIGGER_GHOST_ID, { width: GHOST_SIZE, height: GHOST_SIZE });
    g.setEdge(TRIGGER_ID, TRIGGER_GHOST_ID);
  }

  dagre.layout(g);

  const positions: Record<string, { x: number; y: number }> = {};
  const readPosition = (id: string, width: number, height: number) => {
    const p = g.node(id);
    positions[id] = { x: p.x - width / 2, y: p.y - height / 2 };
  };
  readPosition(TRIGGER_ID, NODE_WIDTH, NODE_HEIGHT);
  steps.forEach((s) => readPosition(s.id, NODE_WIDTH, NODE_HEIGHT));
  leaves.forEach((leaf) => readPosition(`ghost-${leaf.id}`, GHOST_SIZE, GHOST_SIZE));
  if (roots.length === 0) {
    readPosition(TRIGGER_GHOST_ID, GHOST_SIZE, GHOST_SIZE);
  }

  return { positions, leaves, roots };
}

type DialogTarget =
  | { mode: "insert"; edgeId: string; kind: StepKind }
  | { mode: "append"; stepId: string; kind: StepKind }
  | { mode: "prepend"; beforeStepId: string; kind: StepKind }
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
  const positionsRef = useRef<Record<string, { x: number; y: number }>>({});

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

  const onNodeDragStop = useCallback(
    (_event: unknown, draggedNode: Node) => {
      const dropX = draggedNode.position.x + NODE_WIDTH / 2;
      const dropY = draggedNode.position.y + NODE_HEIGHT / 2;

      let bestEdge: StepEdge | null = null;
      let bestDistance = Infinity;
      for (const edge of edgesData) {
        if (
          edge.sourceStepId === draggedNode.id ||
          edge.targetStepId === draggedNode.id
        ) {
          continue;
        }
        const sourcePos = positionsRef.current[edge.sourceStepId];
        const targetPos = positionsRef.current[edge.targetStepId];
        if (!sourcePos || !targetPos) continue;
        const midX = (sourcePos.x + targetPos.x) / 2 + NODE_WIDTH / 2;
        const midY = (sourcePos.y + targetPos.y) / 2 + NODE_HEIGHT / 2;
        const distance = Math.hypot(dropX - midX, dropY - midY);
        if (distance < bestDistance) {
          bestDistance = distance;
          bestEdge = edge;
        }
      }

      const DROP_THRESHOLD = 90;
      if (bestEdge && bestDistance < DROP_THRESHOLD) {
        const targetEdgeId = bestEdge.id;
        startTransition(async () => {
          await moveStepAction(processId, draggedNode.id, targetEdgeId);
          await refreshFlow();
        });
      } else {
        // No soltó cerca de una conexión válida: fuerza un re-render para
        // que el nodo vuelva a la posición calculada por el auto-layout.
        setSteps((prev) => [...prev]);
      }
    },
    [edgesData, processId, refreshFlow],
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
      target:
        | { mode: "insert"; edgeId: string }
        | { mode: "append"; stepId: string }
        | { mode: "prepend"; beforeStepId: string },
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
      } else if (target.mode === "prepend") {
        created = await addStepAction(processId, target.kind, text, config);
        if (created) {
          await addEdgeAction(processId, created.id, target.beforeStepId, "");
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

  const layout = useMemo(() => layoutFlow(steps, edgesData), [steps, edgesData]);

  useEffect(() => {
    positionsRef.current = layout.positions;
  }, [layout]);

  const { nodes, edges } = useMemo(() => {
    const { positions, leaves, roots } = layout;

    const triggerNode: Node = {
      id: TRIGGER_ID,
      type: "trigger",
      position: positions[TRIGGER_ID] ?? { x: 0, y: 0 },
      data: {},
      draggable: false,
      selectable: false,
    };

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

    const triggerGhostNodes: Node[] =
      roots.length === 0
        ? [
            {
              id: TRIGGER_GHOST_ID,
              type: "ghost",
              position: positions[TRIGGER_GHOST_ID] ?? { x: 0, y: 0 },
              data: {},
              draggable: false,
              selectable: false,
            },
          ]
        : [];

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

    const triggerEdges: InsertEdgeType[] =
      roots.length > 0
        ? roots.map((root) => ({
            id: `trigger-${root.id}`,
            source: TRIGGER_ID,
            target: root.id,
            type: "insertEdge",
            data: {
              isVirtual: true,
              onPick: (kind: StepKind) =>
                openCreateDialog({ mode: "prepend", beforeStepId: root.id }, kind),
            },
          }))
        : [
            {
              id: "trigger-ghost",
              source: TRIGGER_ID,
              target: TRIGGER_GHOST_ID,
              type: "insertEdge",
              data: {
                isVirtual: true,
                onPick: (kind: StepKind) => openAddFirstDialog(kind),
              },
            },
          ];

    return {
      nodes: [triggerNode, ...flowNodes, ...ghostNodes, ...triggerGhostNodes],
      edges: [...triggerEdges, ...realEdges, ...virtualEdges],
    };
  }, [
    layout,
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
    openAddFirstDialog,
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
        onNodeDragStop={onNodeDragStop}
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
