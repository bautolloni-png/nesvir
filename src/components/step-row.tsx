"use client";

import { useTransition } from "react";
import { ChevronDown, ChevronUp, X } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import type { Step } from "@/lib/data/types";
import {
  moveStepAction,
  removeStepAction,
  toggleStepAction,
} from "@/app/procesos/[id]/actions";

export function StepRow({
  processId,
  step,
  isFirst,
  isLast,
}: {
  processId: string;
  step: Step;
  isFirst: boolean;
  isLast: boolean;
}) {
  const [isPending, startTransition] = useTransition();

  return (
    <li className="flex items-center gap-3 rounded-md border bg-white px-3 py-2 dark:bg-black">
      <Checkbox
        checked={step.isDone}
        disabled={isPending}
        onCheckedChange={() =>
          startTransition(() => toggleStepAction(processId, step.id))
        }
      />
      <span
        className={
          step.isDone
            ? "flex-1 text-muted-foreground line-through"
            : "flex-1"
        }
      >
        {step.text}
      </span>
      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={isFirst || isPending}
          onClick={() =>
            startTransition(() => moveStepAction(processId, step.id, "up"))
          }
        >
          <ChevronUp className="size-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={isLast || isPending}
          onClick={() =>
            startTransition(() => moveStepAction(processId, step.id, "down"))
          }
        >
          <ChevronDown className="size-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={isPending}
          onClick={() =>
            startTransition(() => removeStepAction(processId, step.id))
          }
        >
          <X className="size-4" />
        </Button>
      </div>
    </li>
  );
}
