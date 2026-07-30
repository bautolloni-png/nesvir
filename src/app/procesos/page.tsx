import Link from "next/link";
import { hasAnyProcess as checkHasAnyProcess, listProcesses } from "@/lib/data/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";

export default async function ProcesosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const [processes, hasAnyProcess] = await Promise.all([
    listProcesses(q),
    checkHasAnyProcess(),
  ]);

  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-6 py-10">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold tracking-tight">Procesos</h1>
        <Button render={<Link href="/procesos/nuevo" />} nativeButton={false}>
          Nuevo proceso
        </Button>
      </div>

      {hasAnyProcess && (
        <form className="mb-6 flex gap-2">
          <Input
            name="q"
            defaultValue={q}
            placeholder="Buscar por nombre, descripción, objetivo o responsable…"
          />
          <Button type="submit" variant="outline">
            Buscar
          </Button>
        </form>
      )}

      {!hasAnyProcess ? (
        <div className="flex flex-col items-center gap-4 rounded-lg border border-dashed py-24 text-center">
          <p className="text-muted-foreground">
            Todavía no documentaste ningún proceso.
          </p>
          <Button
            render={<Link href="/procesos/nuevo" />}
            nativeButton={false}
            size="lg"
          >
            Crear tu primer proceso
          </Button>
        </div>
      ) : processes.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">
          No encontramos procesos que coincidan con &ldquo;{q}&rdquo;.
        </p>
      ) : (
        <div className="space-y-3">
          {processes.map((process) => (
            <Link key={process.id} href={`/procesos/${process.id}`}>
              <Card className="transition-colors hover:bg-accent/50">
                <CardHeader>
                  <CardTitle>{process.name}</CardTitle>
                  {process.description && (
                    <CardDescription>{process.description}</CardDescription>
                  )}
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
