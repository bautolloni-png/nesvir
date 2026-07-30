import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createProcessAction } from "../actions";

export default function NuevoProcesoPage() {
  return (
    <div className="mx-auto w-full max-w-2xl flex-1 px-6 py-10">
      <h1 className="mb-6 text-xl font-semibold tracking-tight">
        Nuevo proceso
      </h1>

      <form action={createProcessAction} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="name">Nombre</Label>
          <Input
            id="name"
            name="name"
            placeholder="Ej: Cierre mensual"
            required
            autoFocus
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Descripción</Label>
          <Textarea
            id="description"
            name="description"
            placeholder="¿En qué consiste este proceso?"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="objective">Objetivo</Label>
          <Textarea
            id="objective"
            name="objective"
            placeholder="¿Para qué se hace?"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="owner">Responsable</Label>
          <Input id="owner" name="owner" placeholder="¿Quién lo hace?" />
        </div>

        <div className="space-y-2">
          <Label htmlFor="steps">Pasos</Label>
          <Textarea
            id="steps"
            name="steps"
            rows={6}
            placeholder={"Un paso por línea, por ejemplo:\nExportar el reporte\nRevisar totales\nEnviar por mail"}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="observations">Observaciones</Label>
          <Textarea
            id="observations"
            name="observations"
            placeholder="Cualquier detalle extra que no encaje arriba"
          />
        </div>

        <Button type="submit">Crear proceso</Button>
      </form>
    </div>
  );
}
