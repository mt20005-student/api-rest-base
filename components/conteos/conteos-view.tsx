"use client";

import { useMemo, useState } from "react";
import { ClipboardListIcon, EyeIcon, PlusIcon, RotateCwIcon, Trash2Icon } from "lucide-react";
import { articulosApi, conteosApi, queryKeys } from "@/lib/api/resources";
import type { ConteoFisico } from "@/lib/api/types";
import { useApiMutation, useApiQuery } from "@/lib/hooks/use-api";
import { formatDate, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { ConteoDetalleSheet } from "./conteo-detalle-sheet";
import { NuevoConteoDialog } from "./nuevo-conteo-dialog";

export function ConteosView() {
  const conteosQuery = useApiQuery(queryKeys.conteos, conteosApi.list);
  const resumenQuery = useApiQuery(queryKeys.articulosResumen, articulosApi.resumenExistencias);
  const { run, isPending } = useApiMutation();

  const [nuevoOpen, setNuevoOpen] = useState(false);
  const [detalleId, setDetalleId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ConteoFisico | null>(null);

  const conteos = useMemo(() => conteosQuery.data ?? [], [conteosQuery.data]);
  const articulos = useMemo(() => resumenQuery.data ?? [], [resumenQuery.data]);

  const columns: DataTableColumn<ConteoFisico>[] = useMemo(
    () => [
      {
        id: "numero",
        header: "Conteo",
        cell: (row) => (
          <span className="font-mono text-sm font-medium text-foreground">
            #{String(row.id_conteo_fisico).padStart(3, "0")}
          </span>
        ),
      },
      {
        id: "fecha",
        header: "Fecha de conteo",
        className: "whitespace-nowrap",
        cell: (row) => (
          <span className="text-sm text-foreground">{formatDate(row.fecha_conteo)}</span>
        ),
      },
      {
        id: "responsable",
        header: "Responsable",
        cell: (row) => (
          <span className="text-sm text-foreground">{row.responsable || "—"}</span>
        ),
      },
      {
        id: "observaciones",
        header: "Observaciones",
        className: "hidden lg:table-cell",
        cell: (row) => (
          <span className="line-clamp-2 max-w-[360px] text-sm text-muted-foreground">
            {row.observaciones || "—"}
          </span>
        ),
      },
      {
        id: "creado",
        header: "Registrado",
        className: "hidden xl:table-cell whitespace-nowrap",
        cell: (row) => (
          <span className="text-sm text-muted-foreground">{formatDateTime(row.creado_en)}</span>
        ),
      },
      {
        id: "acciones",
        header: "Acciones",
        className: "text-right whitespace-nowrap",
        cell: (row) => (
          <div className="flex items-center justify-end gap-1">
            <Button size="sm" variant="outline" onClick={() => setDetalleId(row.id_conteo_fisico)}>
              <EyeIcon data-icon="inline-start" />
              Ver detalle
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Eliminar conteo #${row.id_conteo_fisico}`}
              title="Eliminar conteo"
              className="text-muted-foreground hover:text-destructive"
              onClick={() => setDeleteTarget(row)}
            >
              <Trash2Icon />
            </Button>
          </div>
        ),
      },
    ],
    [],
  );

  return (
    <div className="flex flex-col gap-4">
      {conteosQuery.error ? (
        <ErrorState
          title="No se pudieron cargar los conteos físicos"
          error={conteosQuery.error}
          onRetry={() => void conteosQuery.mutate()}
        />
      ) : conteos.length === 0 && !conteosQuery.isLoading ? (
        <EmptyState
          icon={ClipboardListIcon}
          title="Sin conteos físicos"
          description="Realiza un conteo para comparar la existencia del sistema con lo contado en bodega y ajustar diferencias."
          action={
            <Button onClick={() => setNuevoOpen(true)}>
              <PlusIcon data-icon="inline-start" />
              Nuevo conteo
            </Button>
          }
        />
      ) : (
        <DataTable
          rows={conteos}
          columns={columns}
          getRowId={(row) => row.id_conteo_fisico}
          isLoading={conteosQuery.isLoading}
          emptyTitle="Sin conteos físicos"
          search={{
            placeholder: "Buscar por responsable u observaciones…",
            getText: (row) =>
              `#${row.id_conteo_fisico} ${row.fecha_conteo} ${row.responsable ?? ""} ${
                row.observaciones ?? ""
              }`,
          }}
          toolbar={
            <>
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Actualizar conteos"
                title="Actualizar"
                onClick={() => void conteosQuery.mutate()}
              >
                <RotateCwIcon className={cn(conteosQuery.isValidating && "animate-spin")} />
              </Button>
              <Button size="sm" onClick={() => setNuevoOpen(true)}>
                <PlusIcon data-icon="inline-start" />
                Nuevo conteo
              </Button>
            </>
          }
        />
      )}

      {nuevoOpen ? (
        <NuevoConteoDialog
          articulos={articulos}
          onClose={() => setNuevoOpen(false)}
          onCreated={(conteoId) => setDetalleId(conteoId)}
        />
      ) : null}

      {detalleId !== null ? (
        <ConteoDetalleSheet
          key={detalleId}
          conteoId={detalleId}
          articulos={articulos}
          onClose={() => setDetalleId(null)}
        />
      ) : null}

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Eliminar conteo físico"
        description={`Se eliminará el conteo #${deleteTarget?.id_conteo_fisico ?? ""} y sus líneas. Los ajustes ya aplicados al inventario no se revierten.`}
        confirmLabel="Eliminar conteo"
        isPending={isPending}
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            await run(() => conteosApi.remove(deleteTarget.id_conteo_fisico), {
              success: "Conteo eliminado",
              invalidate: [queryKeys.conteos, queryKeys.bitacora],
            });
            setDeleteTarget(null);
          } catch {
            // toast already shown
          }
        }}
      />
    </div>
  );
}
