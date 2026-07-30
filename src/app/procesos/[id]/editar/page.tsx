import { notFound } from "next/navigation";
import { getProcess } from "@/lib/data/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { updateProcessAction } from "../actions";

export default async function EditarProcesoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const process = await getProcess(id);
  if (!process) notFound();

  const updateWithId = updateProcessAction.bind(null, process.id);

  return (
    <div className="mx-auto w-full max-w-2xl flex-1 px-6 py-10">
      <h1 className="mb-6 text-xl font-semibold tracking-tight">
        Editar proceso
      </h1>

      <form action={updateWithId} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="name">Nombre</Label>
          <Input
            id="name"
            name="name"
            defaultValue={process.name}
            required
            autoFocus
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Descripción</Label>
          <Textarea
            id="description"
            name="description"
            defaultValue={process.description}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="objective">Objetivo</Label>
          <Textarea
            id="objective"
            name="objective"
            defaultValue={process.objective}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="owner">Responsable</Label>
          <Input id="owner" name="owner" defaultValue={process.owner} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="observations">Observaciones</Label>
          <Textarea
            id="observations"
            name="observations"
            defaultValue={process.observations}
          />
        </div>

        <Button type="submit">Guardar cambios</Button>
      </form>
    </div>
  );
}
