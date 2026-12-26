"use client";

import { useMemo, useState } from "react";
import { EyeIcon, PlusIcon, ReceiptTextIcon, RotateCwIcon, Trash2Icon } from "lucide-react";
import { catalogosApi, queryKeys, serviciosApi, ventasApi } from "@/lib/api/resources";
import type { Venta } from "@/lib/api/types";
import { useApiMutation, useApiQuery } from "@/lib/hooks/use-api";
import { formatCurrency, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { NuevaVentaDialog } from "./nueva-venta-dialog";
import { VentaDetalleSheet } from "./venta-detalle-sheet";

function formatMes(mes: string) {
  const [year, month] = mes.split("-").map(Number);
  const label = new Intl.DateTimeFormat("es-SV", { month: "long", year: "numeric" }).format(
    new Date(year, (month || 1) - 1, 15),
  );
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function VentasView() {
  const ventasQuery = useApiQuery(queryKeys.ventas, ventasApi.list);
  const tiposQuery = useApiQuery("catalogos:tipos_documento", catalogosApi.tiposDocumento.list);
  const serviciosQuery = useApiQuery(queryKeys.servicios, serviciosApi.list);
  const { run, isPending } = useApiMutation();

  const [nuevaOpen, setNuevaOpen] = useState(false);
  const [detalleId, setDetalleId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Venta | null>(null);
  const [mesFilter, setMesFilter] = useState("all");

  const ventas = useMemo(() => ventasQuery.data ?? [], [ventasQuery.data]);
  const tipos = useMemo(() => tiposQuery.data ?? [], [tiposQuery.data]);
  const servicios = useMemo(() => serviciosQuery.data ?? [], [serviciosQuery.data]);

  const tipoNombre = (id: number) =>
    tipos.find((tipo) => tipo.id_tipo_documento === id)?.nombre ?? `Documento #${id}`;

  const servicioPorId = useMemo(
    () => new Map(servicios.map((servicio) => [servicio.id_servicio_funerario, servicio])),
    [servicios],
  );

  const mesOptions = useMemo(() => {
    const meses = Array.from(new Set(ventas.map((venta) => venta.fecha_venta.slice(0, 7)))).sort(
      (a, b) => b.localeCompare(a),
    );
    return [
      { value: "all", label: "Todos los meses" },
      ...meses.map((mes) => ({ value: mes, label: formatMes(mes) })),
    ];
  }, [ventas]);

  const filteredRows = useMemo(
    () =>
      mesFilter === "all"
        ? ventas
        : ventas.filter((venta) => venta.fecha_venta.startsWith(mesFilter)),
    [ventas, mesFilter],
  );

  const totalFiltrado = filteredRows.reduce(
    (sum, venta) => sum + Number(venta.total_venta),
    0,
  );

  const columns: DataTableColumn<Venta>[] = useMemo(
    () => [
      {
        id: "documento",
        header: "Documento",
        cell: (row) => (
          <div className="min-w-0">
            <p className="font-medium text-foreground">{row.numero_documento}</p>
            <p className="text-xs text-muted-foreground">{tipoNombre(row.tipo_documento_id)}</p>
          </div>
        ),
      },
      {
        id: "fecha",
        header: "Fecha",
        className: "whitespace-nowrap",
        cell: (row) => (
          <span className="text-sm text-muted-foreground">{formatDate(row.fecha_venta)}</span>
        ),
      },
      {
        id: "cliente",
        header: "Cliente",
        cell: (row) => (
          <span className="text-sm text-foreground">
            {row.cliente_nombre || "Consumidor final"}
          </span>
        ),
      },
      {
        id: "servicio",
        header: "Servicio",
        className: "hidden lg:table-cell",
        cell: (row) => {
          const servicio = row.servicio_id ? servicioPorId.get(row.servicio_id) : undefined;
          if (!servicio) return <span className="text-sm text-muted-foreground">—</span>;
          return (
            <div className="flex flex-col gap-0.5">
              <Badge variant="outline" className="w-fit font-mono text-[11px]">
                {servicio.codigo_servicio}
              </Badge>
              <span className="max-w-[220px] truncate text-xs text-muted-foreground">
                {servicio.nombre_fallecido}
              </span>
            </div>
          );
        },
      },
      {
        id: "total",
        header: "Total",
        className: "tabular text-right whitespace-nowrap",
        cell: (row) => (
          <span className="font-medium text-foreground">{formatCurrency(row.total_venta)}</span>
        ),
      },
      {
        id: "acciones",
        header: "Acciones",
        className: "text-right whitespace-nowrap",
        cell: (row) => (
          <div className="flex items-center justify-end gap-1">
            <Button size="sm" variant="outline" onClick={() => setDetalleId(row.id_venta)}>
              <EyeIcon data-icon="inline-start" />
              Ver
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Eliminar venta ${row.numero_documento}`}
              title="Eliminar venta"
              className="text-muted-foreground hover:text-destructive"
              onClick={() => setDeleteTarget(row)}
            >
              <Trash2Icon />
            </Button>
          </div>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [servicioPorId, tipos],
  );

  return (
    <div className="flex flex-col gap-4">
      {ventasQuery.error ? (
        <ErrorState
          title="No se pudieron cargar las ventas"
          error={ventasQuery.error}
          onRetry={() => void ventasQuery.mutate()}
        />
      ) : ventas.length === 0 && !ventasQuery.isLoading ? (
        <EmptyState
          icon={ReceiptTextIcon}
          title="Sin ventas registradas"
          description="Registra la primera venta para descontar inventario y generar el movimiento de salida en el kardex."
          action={
            <Button onClick={() => setNuevaOpen(true)}>
              <PlusIcon data-icon="inline-start" />
              Nueva venta
            </Button>
          }
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-xs">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Total del filtro
              </p>
              <p className="tabular mt-1 font-serif text-2xl text-foreground">
                {formatCurrency(totalFiltrado)}
              </p>
            </div>
            <p className="text-sm text-muted-foreground">
              {filteredRows.length} {filteredRows.length === 1 ? "venta" : "ventas"} ·{" "}
              {mesFilter === "all" ? "todos los meses" : formatMes(mesFilter)}
            </p>
          </div>

          <DataTable
            rows={filteredRows}
            columns={columns}
            getRowId={(row) => row.id_venta}
            isLoading={ventasQuery.isLoading}
            emptyTitle="Sin ventas en este periodo"
            emptyDescription="Cambia el filtro de mes o registra una nueva venta."
            search={{
              placeholder: "Buscar por documento, cliente o servicio…",
              getText: (row) => {
                const servicio = row.servicio_id ? servicioPorId.get(row.servicio_id) : undefined;
                return `${row.numero_documento} ${row.cliente_nombre ?? ""} ${tipoNombre(
                  row.tipo_documento_id,
                )} ${servicio?.codigo_servicio ?? ""} ${servicio?.nombre_fallecido ?? ""}`;
              },
            }}
            filter={{
              value: mesFilter,
              onChange: setMesFilter,
              options: mesOptions,
              ariaLabel: "Filtrar por mes",
            }}
            toolbar={
              <>
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label="Actualizar ventas"
                  title="Actualizar"
                  onClick={() => void ventasQuery.mutate()}
                >
                  <RotateCwIcon className={cn(ventasQuery.isValidating && "animate-spin")} />
                </Button>
                <Button size="sm" onClick={() => setNuevaOpen(true)}>
                  <PlusIcon data-icon="inline-start" />
                  Nueva venta
                </Button>
              </>
            }
          />
        </>
      )}

      {nuevaOpen ? (
        <NuevaVentaDialog
          onClose={() => setNuevaOpen(false)}
          onCreated={(ventaId) => setDetalleId(ventaId)}
        />
      ) : null}

      {detalleId !== null ? (
        <VentaDetalleSheet
          key={detalleId}
          ventaId={detalleId}
          onClose={() => setDetalleId(null)}
        />
      ) : null}

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Eliminar venta"
        description={`Se eliminará la venta ${deleteTarget?.numero_documento ?? ""} y sus líneas de detalle. El descuento de inventario ya generado no se revierte automáticamente.`}
        confirmLabel="Eliminar venta"
        isPending={isPending}
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            await run(() => ventasApi.remove(deleteTarget.id_venta), {
              success: "Venta eliminada",
              invalidate: [queryKeys.ventas, queryKeys.bitacora],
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
