"use client";

import { useMemo, useState } from "react";
import { ArrowLeftRightIcon, HistoryIcon, PlusIcon, RotateCwIcon } from "lucide-react";
import { articulosApi, catalogosApi, movimientosApi, queryKeys } from "@/lib/api/resources";
import type { NuevoMovimientoInput, VistaResumenExistencias } from "@/lib/api/types";
import { useApiMutation, useApiQuery } from "@/lib/hooks/use-api";
import { formatCurrency, formatDate, formatQuantity, toNumber, todayIso } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { EntityFormDialog, type EntityField } from "@/components/shared/entity-form-dialog";
import { ErrorState } from "@/components/shared/error-state";
import { EmptyState } from "@/components/shared/empty-state";
import { MovimientoBadge } from "@/components/shared/badges";
import { KardexSheet } from "./kardex-sheet";

type MovimientoRow = Awaited<ReturnType<typeof movimientosApi.list>>[number];

export function MovimientosView() {
  const movimientosQuery = useApiQuery(queryKeys.movimientos, movimientosApi.list);
  const resumenQuery = useApiQuery(queryKeys.articulosResumen, articulosApi.resumenExistencias);
  const tiposQuery = useApiQuery("catalogos:tipos_movimiento", catalogosApi.tiposMovimiento.list);
  const mutation = useApiMutation();

  const [tipoFilter, setTipoFilter] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [kardexTarget, setKardexTarget] = useState<{ articuloId: number; nombre?: string } | null>(null);

  const movimientos = useMemo(() => movimientosQuery.data ?? [], [movimientosQuery.data]);
  const resumen = useMemo(() => resumenQuery.data ?? [], [resumenQuery.data]);
  const tipos = useMemo(() => tiposQuery.data ?? [], [tiposQuery.data]);

  const tipoPorId = useMemo(() => {
    const map = new Map(tipos.map((tipo) => [tipo.id_tipo_movimiento, tipo]));
    return map;
  }, [tipos]);

  const articuloPorId = useMemo(() => {
    const map = new Map<number, VistaResumenExistencias>();
    for (const row of resumen) map.set(row.id_articulo, row);
    return map;
  }, [resumen]);

  const filteredRows = useMemo(
    () =>
      tipoFilter === "all"
        ? movimientos
        : movimientos.filter((row) => String(row.tipo_movimiento_id) === tipoFilter),
    [movimientos, tipoFilter],
  );

  const articuloLabel = (id: number) => {
    const articulo = articuloPorId.get(id);
    return articulo ? `${articulo.articulo} (${articulo.codigo})` : `Artículo #${id}`;
  };

  const fields: EntityField[] = useMemo(
    () => [
      {
        name: "articulo_id",
        label: "Artículo",
        type: "select",
        required: true,
        valueType: "number",
        placeholder: "Selecciona un artículo",
        options: resumen.map((row) => ({
          value: String(row.id_articulo),
          label: `${row.articulo} · ${formatQuantity(row.existencia)} ${row.unidad_abrev}`,
        })),
      },
      {
        name: "tipo_movimiento_id",
        label: "Tipo de movimiento",
        type: "select",
        required: true,
        valueType: "number",
        placeholder: "Selecciona un tipo",
        options: tipos
          .filter((tipo) => tipo.activo)
          .map((tipo) => ({
            value: String(tipo.id_tipo_movimiento),
            label: `${tipo.nombre} (${tipo.naturaleza.toLowerCase()})`,
          })),
      },
      {
        name: "fecha_movimiento",
        label: "Fecha del movimiento",
        type: "date",
        required: true,
        defaultValue: todayIso(),
        maxDate: todayIso(),
      },
      {
        name: "costo_unitario",
        label: "Costo unitario (USD)",
        type: "number",
        required: true,
        min: 0,
        step: "0.01",
        defaultValue: "0",
        help: "Costo con el que entra o sale la unidad.",
      },
      {
        name: "cantidad_entrada",
        label: "Cantidad de entrada",
        type: "number",
        required: true,
        min: 0,
        step: "0.001",
        defaultValue: "0",
        help: "Déjalo en 0 si el movimiento es una salida.",
      },
      {
        name: "cantidad_salida",
        label: "Cantidad de salida",
        type: "number",
        required: true,
        min: 0,
        step: "0.001",
        defaultValue: "0",
        help: "Déjalo en 0 si el movimiento es una entrada.",
      },
      { name: "referencia_tabla", label: "Tabla de referencia", type: "text", placeholder: "ventas, compras, devolucion…" },
      { name: "referencia_id", label: "ID de referencia", type: "number", valueType: "number", step: "1", min: 1 },
      {
        name: "notas",
        label: "Notas",
        type: "textarea",
        fullWidth: true,
        placeholder: "Motivo o detalle del movimiento",
      },
    ],
    [resumen, tipos],
  );

  const columns: DataTableColumn<MovimientoRow>[] = useMemo(
    () => [
      {
        id: "fecha",
        header: "Fecha",
        className: "whitespace-nowrap",
        cell: (row) => (
          <span className="text-sm text-muted-foreground">{formatDate(row.fecha_movimiento)}</span>
        ),
      },
      {
        id: "articulo",
        header: "Artículo",
        cell: (row) => {
          const articulo = articuloPorId.get(row.articulo_id);
          return (
            <div className="min-w-0">
              <p className="font-medium text-foreground">
                {articulo?.articulo ?? `Artículo #${row.articulo_id}`}
              </p>
              <p className="font-mono text-xs text-muted-foreground">
                {articulo?.codigo ?? ""}
              </p>
            </div>
          );
        },
      },
      {
        id: "tipo",
        header: "Movimiento",
        cell: (row) => {
          const tipo = tipoPorId.get(row.tipo_movimiento_id);
          return (
            <div className="flex flex-col gap-1">
              <span className="text-sm text-foreground">
                {tipo?.nombre ?? `Tipo #${row.tipo_movimiento_id}`}
              </span>
              <MovimientoBadge naturaleza={tipo?.naturaleza} />
            </div>
          );
        },
      },
      {
        id: "entrada",
        header: "Entrada",
        className: "tabular text-right whitespace-nowrap",
        cell: (row) =>
          toNumber(row.cantidad_entrada) > 0 ? (
            <span className="font-medium text-success">+{formatQuantity(row.cantidad_entrada)}</span>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      },
      {
        id: "salida",
        header: "Salida",
        className: "tabular text-right whitespace-nowrap",
        cell: (row) =>
          toNumber(row.cantidad_salida) > 0 ? (
            <span className="font-medium text-warning-foreground">
              −{formatQuantity(row.cantidad_salida)}
            </span>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      },
      {
        id: "costo",
        header: "Costo unit.",
        className: "tabular hidden whitespace-nowrap lg:table-cell",
        cell: (row) => formatCurrency(row.costo_unitario),
      },
      {
        id: "saldo",
        header: "Saldo",
        className: "tabular whitespace-nowrap",
        cell: (row) => (
          <span className="font-medium text-foreground">
            {formatQuantity(row.saldo_posterior)}
            {articuloPorId.get(row.articulo_id)?.unidad_abrev
              ? ` ${articuloPorId.get(row.articulo_id)?.unidad_abrev}`
              : ""}
          </span>
        ),
      },
      {
        id: "referencia",
        header: "Referencia",
        className: "hidden xl:table-cell",
        cell: (row) => (
          <div className="min-w-0 max-w-[220px]">
            {row.referencia_tabla ? (
              <Badge variant="outline" className="font-mono text-[11px]">
                {row.referencia_tabla}
                {row.referencia_id ? ` #${row.referencia_id}` : ""}
              </Badge>
            ) : (
              <span className="text-sm text-muted-foreground">—</span>
            )}
            {row.notas ? (
              <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{row.notas}</p>
            ) : null}
          </div>
        ),
      },
      {
        id: "acciones",
        header: "Kardex",
        className: "text-right",
        cell: (row) => (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Ver kardex de ${articuloLabel(row.articulo_id)}`}
            title="Ver kardex del artículo"
            onClick={() =>
              setKardexTarget({
                articuloId: row.articulo_id,
                nombre: articuloPorId.get(row.articulo_id)?.articulo,
              })
            }
          >
            <HistoryIcon />
          </Button>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [articuloPorId, tipoPorId],
  );

  const filterOptions = [
    { value: "all", label: "Todos los tipos" },
    ...tipos.map((tipo) => ({ value: String(tipo.id_tipo_movimiento), label: tipo.nombre })),
  ];

  return (
    <div className="flex flex-col gap-4">
      {movimientosQuery.error ? (
        <ErrorState
          title="No se pudo cargar el kardex"
          error={movimientosQuery.error}
          onRetry={() => void movimientosQuery.mutate()}
        />
      ) : movimientos.length === 0 && !movimientosQuery.isLoading ? (
        <EmptyState
          icon={ArrowLeftRightIcon}
          title="Sin movimientos de inventario"
          description="Los movimientos se generan con compras, ventas, conteos o registros manuales."
          action={
            <Button onClick={() => setFormOpen(true)}>
              <PlusIcon data-icon="inline-start" />
              Registrar movimiento
            </Button>
          }
        />
      ) : (
        <DataTable
          rows={filteredRows}
          columns={columns}
          getRowId={(row) => row.id_movimiento_inventario}
          isLoading={movimientosQuery.isLoading}
          emptyTitle="Sin movimientos"
          emptyDescription="No hay movimientos para el tipo seleccionado."
          search={{
            placeholder: "Buscar por artículo, nota o referencia…",
            getText: (row) =>
              `${articuloLabel(row.articulo_id)} ${tipoPorId.get(row.tipo_movimiento_id)?.nombre ?? ""} ${
                row.notas ?? ""
              } ${row.referencia_tabla ?? ""}`,
          }}
          filter={{
            value: tipoFilter,
            onChange: setTipoFilter,
            options: filterOptions,
            ariaLabel: "Filtrar por tipo de movimiento",
          }}
          toolbar={
            <>
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Actualizar movimientos"
                title="Actualizar"
                onClick={() => {
                  void movimientosQuery.mutate();
                  void resumenQuery.mutate();
                }}
              >
                <RotateCwIcon className={cn(movimientosQuery.isValidating && "animate-spin")} />
              </Button>
              <Button size="sm" onClick={() => setFormOpen(true)}>
                <PlusIcon data-icon="inline-start" />
                Nuevo movimiento
              </Button>
            </>
          }
          pageSize={12}
        />
      )}

      {formOpen ? (
        <EntityFormDialog
          open
          onOpenChange={(open) => {
            if (!open) setFormOpen(false);
          }}
          title="Registrar movimiento de inventario"
          description="Las entradas suman existencia y las salidas la reducen; el saldo se calcula automáticamente."
          fields={fields}
          submitLabel="Registrar movimiento"
          onSubmit={async (payload) => {
            const input: NuevoMovimientoInput = {
              articulo_id: payload.articulo_id as number,
              tipo_movimiento_id: payload.tipo_movimiento_id as number,
              fecha_movimiento: String(payload.fecha_movimiento),
              cantidad_entrada: String(payload.cantidad_entrada ?? "0"),
              cantidad_salida: String(payload.cantidad_salida ?? "0"),
              costo_unitario: String(payload.costo_unitario ?? "0"),
              referencia_tabla: (payload.referencia_tabla as string | null) ?? null,
              referencia_id: (payload.referencia_id as number | null) ?? null,
              notas: (payload.notas as string | null) ?? null,
            };
            await mutation.run(() => movimientosApi.create(input), {
              success: "Movimiento registrado en el kardex",
              invalidate: [queryKeys.movimientos, "articulos", queryKeys.bitacora, queryKeys.conteos],
            });
            setFormOpen(false);
          }}
        />
      ) : null}

      {kardexTarget ? (
        <KardexSheet
          key={kardexTarget.articuloId}
          articuloId={kardexTarget.articuloId}
          articulo={articuloPorId.get(kardexTarget.articuloId)}
          tipos={tipos}
          onClose={() => setKardexTarget(null)}
        />
      ) : null}
    </div>
  );
}
