import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { getOrganization } from "@/lib/data/store";
import { Button } from "@/components/ui/button";
import { logout } from "./actions";

export default async function ProcesosLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const org = getOrganization();

  return (
    <div className="flex flex-1 flex-col bg-background">
      <header className="flex items-center justify-between border-b border-border bg-card px-6 py-3">
        <Link href="/procesos" className="font-bold tracking-tight">
          <span className="text-gradient">Nesvir</span>{" "}
          <span className="text-muted-foreground">· {org.name}</span>
        </Link>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-muted-foreground">{user.name}</span>
          <form action={logout}>
            <Button type="submit" variant="ghost" size="sm">
              Salir
            </Button>
          </form>
        </div>
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}
