"use client";

import { useMemo, useState } from "react";
import { EyeIcon, PlusIcon, RotateCwIcon, ShoppingCartIcon, Trash2Icon } from "lucide-react";
import {
  catalogosApi,
  comprasApi,
  proveedoresApi,
  queryKeys,
} from "@/lib/api/resources";
import type { Compra } from "@/lib/api/types";
import { useApiMutation, useApiQuery } from "@/lib/hooks/use-api";
import { formatCurrency, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { CompraDetalleSheet } from "./compra-detalle-sheet";
import { NuevaCompraDialog } from "./nueva-compra-dialog";

function formatMes(mes: string) {
  const [year, month] = mes.split("-").map(Number);
  const label = new Intl.DateTimeFormat("es-SV", { month: "long", year: "numeric" }).format(
    new Date(year, (month || 1) - 1, 15),
  );
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function ComprasView() {
  const comprasQuery = useApiQuery(queryKeys.compras, comprasApi.list);
  const proveedoresQuery = useApiQuery(queryKeys.proveedores, proveedoresApi.list);
  const tiposQuery = useApiQuery("catalogos:tipos_documento", catalogosApi.tiposDocumento.list);
  const { run, isPending } = useApiMutation();

  const [nuevaOpen, setNuevaOpen] = useState(false);
  const [detalleId, setDetalleId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Compra | null>(null);
  const [mesFilter, setMesFilter] = useState("all");

  const compras = useMemo(() => comprasQuery.data ?? [], [comprasQuery.data]);
  const proveedores = useMemo(() => proveedoresQuery.data ?? [], [proveedoresQuery.data]);
  const tipos = useMemo(() => tiposQuery.data ?? [], [tiposQuery.data]);

  const proveedorPorId = useMemo(
    () => new Map(proveedores.map((proveedor) => [proveedor.id_proveedor, proveedor])),
    [proveedores],
  );

  const tipoNombre = (id: number) =>
    tipos.find((tipo) => tipo.id_tipo_documento === id)?.nombre ?? `Documento #${id}`;

  const mesOptions = useMemo(() => {
    const meses = Array.from(new Set(compras.map((compra) => compra.fecha_compra.slice(0, 7)))).sort(
      (a, b) => b.localeCompare(a),
    );
    return [
      { value: "all", label: "Todos los meses" },
      ...meses.map((mes) => ({ value: mes, label: formatMes(mes) })),
    ];
  }, [compras]);

  const filteredRows = useMemo(
    () =>
      mesFilter === "all"
        ? compras
        : compras.filter((compra) => compra.fecha_compra.startsWith(mesFilter)),
    [compras, mesFilter],
  );

  const totalFiltrado = filteredRows.reduce((sum, compra) => sum + Number(compra.total_compra), 0);

  const columns: DataTableColumn<Compra>[] = useMemo(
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
          <span className="text-sm text-muted-foreground">{formatDate(row.fecha_compra)}</span>
        ),
      },
      {
        id: "proveedor",
        header: "Proveedor",
        cell: (row) => {
          const proveedor = proveedorPorId.get(row.proveedor_id);
          return (
            <div className="min-w-0">
              <p className="text-sm text-foreground">
                {proveedor?.nombre ?? `Proveedor #${row.proveedor_id}`}
              </p>
              {proveedor ? (
                <p className="font-mono text-xs text-muted-foreground">{proveedor.nrc}</p>
              ) : null}
            </div>
          );
        },
      },
      {
        id: "total",
        header: "Total",
        className: "tabular text-right whitespace-nowrap",
        cell: (row) => (
          <span className="font-medium text-foreground">{formatCurrency(row.total_compra)}</span>
        ),
      },
      {
        id: "acciones",
        header: "Acciones",
        className: "text-right whitespace-nowrap",
        cell: (row) => (
          <div className="flex items-center justify-end gap-1">
            <Button size="sm" variant="outline" onClick={() => setDetalleId(row.id_compra)}>
              <EyeIcon data-icon="inline-start" />
              Ver
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Eliminar compra ${row.numero_documento}`}
              title="Eliminar compra"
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
    [proveedorPorId, tipos],
  );

  return (
    <div className="flex flex-col gap-4">
      {comprasQuery.error ? (
        <ErrorState
          title="No se pudieron cargar las compras"
          error={comprasQuery.error}
          onRetry={() => void comprasQuery.mutate()}
        />
      ) : compras.length === 0 && !comprasQuery.isLoading ? (
        <EmptyState
          icon={ShoppingCartIcon}
          title="Sin compras registradas"
          description="Registra la primera compra para incrementar el inventario y generar la entrada correspondiente en el kardex."
          action={
            <Button onClick={() => setNuevaOpen(true)}>
              <PlusIcon data-icon="inline-start" />
              Nueva compra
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
              {filteredRows.length} {filteredRows.length === 1 ? "compra" : "compras"} ·{" "}
              {mesFilter === "all" ? "todos los meses" : formatMes(mesFilter)}
            </p>
          </div>

          <DataTable
            rows={filteredRows}
            columns={columns}
            getRowId={(row) => row.id_compra}
            isLoading={comprasQuery.isLoading}
            emptyTitle="Sin compras en este periodo"
            emptyDescription="Cambia el filtro de mes o registra una nueva compra."
            search={{
              placeholder: "Buscar por documento o proveedor…",
              getText: (row) => {
                const proveedor = proveedorPorId.get(row.proveedor_id);
                return `${row.numero_documento} ${proveedor?.nombre ?? ""} ${proveedor?.nrc ?? ""} ${tipoNombre(
                  row.tipo_documento_id,
                )} ${row.observaciones ?? ""}`;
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
                  aria-label="Actualizar compras"
                  title="Actualizar"
                  onClick={() => void comprasQuery.mutate()}
                >
                  <RotateCwIcon className={cn(comprasQuery.isValidating && "animate-spin")} />
                </Button>
                <Button size="sm" onClick={() => setNuevaOpen(true)}>
                  <PlusIcon data-icon="inline-start" />
                  Nueva compra
                </Button>
              </>
            }
          />
        </>
      )}

      {nuevaOpen ? (
        <NuevaCompraDialog
          onClose={() => setNuevaOpen(false)}
          onCreated={(compraId) => setDetalleId(compraId)}
        />
      ) : null}

      {detalleId !== null ? (
        <CompraDetalleSheet
          key={detalleId}
          compraId={detalleId}
          onClose={() => setDetalleId(null)}
        />
      ) : null}

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Eliminar compra"
        description={`Se eliminará la compra ${deleteTarget?.numero_documento ?? ""} y sus líneas de detalle. Las entradas de inventario ya generadas no se revierten automáticamente.`}
        confirmLabel="Eliminar compra"
        isPending={isPending}
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            await run(() => comprasApi.remove(deleteTarget.id_compra), {
              success: "Compra eliminada",
              invalidate: [queryKeys.compras, queryKeys.bitacora],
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
