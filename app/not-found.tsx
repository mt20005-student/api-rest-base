import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-6 py-16">
      <div className="flex max-w-md flex-col items-center gap-4 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          Error 404
        </p>
        <h1 className="serif-display text-4xl text-foreground">Página no encontrada</h1>
        <p className="text-[15px] leading-relaxed text-muted-foreground text-pretty">
          La sección que buscas no existe o fue movida. Vuelve al panel general para continuar.
        </p>
        <Button asChild className="mt-2">
          <Link href="/">
            <ArrowLeftIcon data-icon="inline-start" />
            Volver al panel
          </Link>
        </Button>
      </div>
    </main>
  );
}
