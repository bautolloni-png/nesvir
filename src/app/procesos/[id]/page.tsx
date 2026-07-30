import Link from "next/link";
import { notFound } from "next/navigation";
import { getProcess } from "@/lib/data/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StepRow } from "@/components/step-row";
import {
  addAttachmentAction,
  addStepAction,
  deleteProcessAction,
  removeAttachmentAction,
} from "./actions";

const ATTACHMENT_LABELS: Record<string, string> = {
  file: "Archivo",
  link: "Enlace",
  video: "Video",
  template: "Plantilla",
};

export default async function ProcesoDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const process = await getProcess(id);
  if (!process) notFound();

  const addStepWithId = addStepAction.bind(null, process.id);
  const addAttachmentWithId = addAttachmentAction.bind(null, process.id);
  const deleteWithId = deleteProcessAction.bind(null, process.id);

  return (
    <div className="mx-auto w-full max-w-2xl flex-1 px-6 py-10">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            {process.name}
          </h1>
          {process.owner && (
            <p className="text-sm text-muted-foreground">
              Responsable: {process.owner}
            </p>
          )}
        </div>
        <div className="flex shrink-0 gap-2">
          <Button
            render={<Link href={`/procesos/${process.id}/editar`} />}
            nativeButton={false}
            variant="outline"
            size="sm"
          >
            Editar
          </Button>
          <form action={deleteWithId}>
            <Button type="submit" variant="outline" size="sm">
              Eliminar
            </Button>
          </form>
        </div>
      </div>

      {process.description && (
        <section className="mb-6">
          <h2 className="mb-1 text-sm font-medium text-muted-foreground">
            Descripción
          </h2>
          <p className="whitespace-pre-wrap">{process.description}</p>
        </section>
      )}

      {process.objective && (
        <section className="mb-6">
          <h2 className="mb-1 text-sm font-medium text-muted-foreground">
            Objetivo
          </h2>
          <p className="whitespace-pre-wrap">{process.objective}</p>
        </section>
      )}

      <section className="mb-6">
        <h2 className="mb-2 text-sm font-medium text-muted-foreground">
          Pasos
        </h2>
        {process.steps.length > 0 && (
          <ul className="mb-3 space-y-2">
            {process.steps.map((step, index) => (
              <StepRow
                key={step.id}
                processId={process.id}
                step={step}
                isFirst={index === 0}
                isLast={index === process.steps.length - 1}
              />
            ))}
          </ul>
        )}
        <form action={addStepWithId} className="flex gap-2">
          <Input name="text" placeholder="Agregar paso" />
          <Button type="submit" variant="outline">
            Agregar
          </Button>
        </form>
      </section>

      <section className="mb-6">
        <h2 className="mb-2 text-sm font-medium text-muted-foreground">
          Adjuntos
        </h2>
        {process.attachments.length > 0 && (
          <ul className="mb-3 space-y-2">
            {process.attachments.map((attachment) => (
              <li
                key={attachment.id}
                className="flex items-center gap-3 rounded-md border bg-white px-3 py-2 dark:bg-black"
              >
                <span className="text-xs text-muted-foreground">
                  {ATTACHMENT_LABELS[attachment.type]}
                </span>
                <a
                  href={attachment.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 truncate underline"
                >
                  {attachment.name}
                </a>
                <form
                  action={removeAttachmentAction.bind(
                    null,
                    process.id,
                    attachment.id,
                  )}
                >
                  <Button type="submit" variant="ghost" size="sm">
                    Quitar
                  </Button>
                </form>
              </li>
            ))}
          </ul>
        )}
        <form action={addAttachmentWithId} className="flex flex-wrap gap-2">
          <select
            name="type"
            defaultValue="link"
            className="rounded-md border bg-transparent px-2 text-sm"
          >
            <option value="link">Enlace</option>
            <option value="file">Archivo</option>
            <option value="video">Video</option>
            <option value="template">Plantilla</option>
          </select>
          <Input name="name" placeholder="Nombre" className="w-40" />
          <Input name="url" placeholder="URL" className="flex-1" />
          <Button type="submit" variant="outline">
            Agregar
          </Button>
        </form>
      </section>

      {process.observations && (
        <section>
          <h2 className="mb-1 text-sm font-medium text-muted-foreground">
            Observaciones
          </h2>
          <p className="whitespace-pre-wrap">{process.observations}</p>
        </section>
      )}
    </div>
  );
}
