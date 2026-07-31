"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/base.css";
import { X } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Step, StepEdge } from "@/lib/data/types";
import {
  addEdgeAction,
  addStepAction,
  removeEdgeAction,
  removeStepAction,
  toggleStepAction,
  updateEdgeLabelAction,
  updateStepPositionAction,
} from "@/app/procesos/[id]/actions";

interface StepNodeData extends Record<string, unknown> {
  text: string;
  isDone: boolean;
  onToggle: (stepId: string) => void;
  onRemove: (stepId: string) => void;
}

type StepNode = Node<StepNodeData, "stepNode">;

function StepNodeView({ id, data }: NodeProps<StepNode>) {
  return (
    <div className="flex min-w-[180px] items-start gap-2 rounded-md border bg-white px-3 py-2 shadow-sm dark:bg-black">
      <Handle type="target" position={Position.Left} />
      <Checkbox
        checked={data.isDone}
        onCheckedChange={() => data.onToggle(id)}
        className="nodrag mt-0.5"
      />
      <span
        className={
          data.isDone
            ? "flex-1 text-sm text-muted-foreground line-through"
            : "flex-1 text-sm"
        }
      >
        {data.text}
      </span>
      <button
        type="button"
        onClick={() => data.onRemove(id)}
        className="nodrag text-muted-foreground hover:text-foreground"
        aria-label="Borrar paso"
      >
        <X className="size-3.5" />
      </button>
      <Handle type="source" position={Position.Right} />
    </div>
  );
}

const nodeTypes = { stepNode: StepNodeView };

function stepToNode(
  step: Step,
  onToggle: (stepId: string) => void,
  onRemove: (stepId: string) => void,
): StepNode {
  return {
    id: step.id,
    type: "stepNode",
    position: { x: step.positionX, y: step.positionY },
    data: { text: step.text, isDone: step.isDone, onToggle, onRemove },
  };
}

function edgeToRF(edge: StepEdge): Edge {
  return {
    id: edge.id,
    source: edge.sourceStepId,
    target: edge.targetStepId,
    label: edge.label || undefined,
    markerEnd: { type: MarkerType.ArrowClosed },
  };
}

function ProcessFlowInner({
  processId,
  steps,
  edges: initialEdges,
}: {
  processId: string;
  steps: Step[];
  edges: StepEdge[];
}) {
  const [, startTransition] = useTransition();
  const [nodes, setNodes, onNodesChange] = useNodesState<StepNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [newStepText, setNewStepText] = useState("");
  const { fitView } = useReactFlow();

  const handleToggle = useCallback(
    (stepId: string) => {
      setNodes((nds) =>
        nds.map((n) =>
          n.id === stepId
            ? { ...n, data: { ...n.data, isDone: !n.data.isDone } }
            : n,
        ),
      );
      startTransition(() => {
        toggleStepAction(processId, stepId);
      });
    },
    [processId, setNodes],
  );

  const handleRemoveStep = useCallback(
    (stepId: string) => {
      setNodes((nds) => nds.filter((n) => n.id !== stepId));
      setEdges((eds) =>
        eds.filter((e) => e.source !== stepId && e.target !== stepId),
      );
      startTransition(() => {
        removeStepAction(processId, stepId);
      });
    },
    [processId, setNodes, setEdges],
  );

  // Inicializa el canvas una sola vez con los datos del servidor. El estado
  // local es la fuente de verdad durante la sesión: no resincronizar en cada
  // re-render o se pisan los drags/ediciones en curso.
  useEffect(() => {
    setNodes(steps.map((s) => stepToNode(s, handleToggle, handleRemoveStep)));
    setEdges(initialEdges.map(edgeToRF));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onNodeDragStop = useCallback(
    (_: unknown, node: StepNode) => {
      startTransition(() => {
        updateStepPositionAction(
          processId,
          node.id,
          node.position.x,
          node.position.y,
        );
      });
    },
    [processId],
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target) return;
      const tempId = `temp-${connection.source}-${connection.target}-${Date.now()}`;
      setEdges((eds) => [
        ...eds,
        {
          id: tempId,
          source: connection.source!,
          target: connection.target!,
          markerEnd: { type: MarkerType.ArrowClosed },
        },
      ]);
      startTransition(async () => {
        const created = await addEdgeAction(
          processId,
          connection.source!,
          connection.target!,
          "",
        );
        setEdges((eds) =>
          eds.map((e) => (e.id === tempId ? { ...e, id: created.id } : e)),
        );
      });
    },
    [processId, setEdges],
  );

  const handleEdgeLabelChange = useCallback(
    (edgeId: string, label: string) => {
      setEdges((eds) =>
        eds.map((e) => (e.id === edgeId ? { ...e, label: label || undefined } : e)),
      );
    },
    [setEdges],
  );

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
      setEdges((eds) => eds.filter((e) => e.id !== edgeId));
      startTransition(() => {
        removeEdgeAction(processId, edgeId);
      });
    },
    [processId, setEdges],
  );

  const handleAddStep = useCallback(() => {
    const text = newStepText.trim();
    if (!text) return;
    setNewStepText("");
    const x = 40 + (nodes.length % 4) * 220;
    const y = 40 + Math.floor(nodes.length / 4) * 120;
    startTransition(async () => {
      const created = await addStepAction(processId, text, x, y);
      if (created) {
        setNodes((nds) => [
          ...nds,
          stepToNode(created, handleToggle, handleRemoveStep),
        ]);
        setTimeout(() => fitView({ duration: 300, padding: 0.2 }), 0);
      }
    });
  }, [
    processId,
    newStepText,
    nodes.length,
    setNodes,
    handleToggle,
    handleRemoveStep,
    fitView,
  ]);

  const stepText = (stepId: string) =>
    nodes.find((n) => n.id === stepId)?.data.text ?? "";

  return (
    <div>
      <form
        className="mb-2 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          handleAddStep();
        }}
      >
        <Input
          value={newStepText}
          onChange={(e) => setNewStepText(e.target.value)}
          placeholder="Agregar paso"
        />
        <Button type="submit" variant="outline">
          Agregar
        </Button>
      </form>

      <div
        style={{ height: 420 }}
        className="overflow-hidden rounded-md border bg-zinc-50 dark:bg-black"
      >
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeDragStop={onNodeDragStop}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          deleteKeyCode={null}
          fitView
        >
          <Background />
          <Controls />
        </ReactFlow>
      </div>

      {edges.length > 0 && (
        <div className="mt-3">
          <h3 className="mb-2 text-sm font-medium text-muted-foreground">
            Conexiones
          </h3>
          <ul className="space-y-2">
            {edges.map((edge) => (
              <li
                key={edge.id}
                className="flex items-center gap-2 rounded-md border bg-white px-3 py-2 text-sm dark:bg-black"
              >
                <span className="w-56 shrink-0 truncate text-muted-foreground">
                  {stepText(edge.source)} → {stepText(edge.target)}
                </span>
                <Input
                  defaultValue={String(edge.label ?? "")}
                  placeholder="Etiqueta (ej: Sí / No)"
                  onChange={(e) => handleEdgeLabelChange(edge.id, e.target.value)}
                  onBlur={(e) => handleEdgeLabelCommit(edge.id, e.target.value)}
                  className="h-8"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleRemoveEdge(edge.id)}
                >
                  Quitar
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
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
