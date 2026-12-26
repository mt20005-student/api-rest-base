"use client";

import type { BitacoraAuditoria } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

interface BitacoraDetalleSheetProps {
  evento: BitacoraAuditoria;
  accionLabel: string;
  tablaLabel: string;
  onClose: () => void;
}

function JsonBlock({ value, emptyLabel }: { value: unknown; emptyLabel: string }) {
  if (value === null || value === undefined) {
    return <p className="text-sm text-muted-foreground">{emptyLabel}</p>;
  }
  return (
    <pre className="scrollbar-thin max-h-72 overflow-auto rounded-lg border border-border bg-muted/40 p-3 font-mono text-xs leading-relaxed text-foreground">
      {JSON.stringify(value, null, 2)}
    </pre>
  );
}

export function BitacoraDetalleSheet({
  evento,
  accionLabel,
  tablaLabel,
  onClose,
}: BitacoraDetalleSheetProps) {
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-2xl">
        <SheetHeader className="border-b border-border pb-4">
          <SheetTitle className="font-serif text-2xl font-medium tracking-tight">
            Evento #{evento.id_bitacora_auditoria}
          </SheetTitle>
          <SheetDescription>
            {formatDateTime(evento.ocurrido_en)} · {evento.usuario_nombre ?? "Sistema"}
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-6 px-4 pb-6">
          <dl className="grid grid-cols-2 gap-4 rounded-lg border border-border bg-muted/30 p-4 text-sm">
            <div>
              <dt className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Acción</dt>
              <dd className="mt-1">
                <Badge variant="info">{accionLabel}</Badge>
              </dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Tabla afectada</dt>
              <dd className="mt-1 font-medium text-foreground">{tablaLabel}</dd>
              <dd className="font-mono text-xs text-muted-foreground">{evento.tabla_afectada}</dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Registro</dt>
              <dd className="tabular mt-1 font-medium text-foreground">#{evento.registro_id}</dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Usuario</dt>
              <dd className="mt-1 font-medium text-foreground">
                {evento.usuario_nombre ?? "Sistema"}
              </dd>
            </div>
          </dl>

          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-foreground">Datos anteriores</h3>
            <JsonBlock value={evento.datos_anteriores} emptyLabel="Sin datos anteriores (creación)." />
          </section>

          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-foreground">Datos nuevos</h3>
            <JsonBlock value={evento.datos_nuevos} emptyLabel="Sin datos nuevos (eliminación)." />
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}
