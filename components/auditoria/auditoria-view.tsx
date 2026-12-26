"use client";

import { useMemo, useState } from "react";
import { EyeIcon, RotateCwIcon } from "lucide-react";
import { bitacoraApi, catalogosApi, queryKeys } from "@/lib/api/resources";
import type { BitacoraAuditoria } from "@/lib/api/types";
import { useApiQuery } from "@/lib/hooks/use-api";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { ErrorState } from "@/components/shared/error-state";
import { BitacoraDetalleSheet } from "./bitacora-detalle-sheet";

const TABLAS = [
  { value: "articulos", label: "Artículos" },
  { value: "ventas", label: "Ventas" },
  { value: "compras", label: "Compras" },
  { value: "paquetes", label: "Paquetes" },
  { value: "proveedores", label: "Proveedores" },
  { value: "servicios_funerarios", label: "Servicios funerarios" },
  { value: "conteos_fisicos", label: "Conteos físicos" },
  { value: "movimientos_inventario", label: "Movimientos" },
];

const ACCION_BADGE: Record<string, "success" | "info" | "destructive" | "warning" | "muted"> = {
  INSERTAR: "success",
  ACTUALIZAR: "info",
  ELIMINAR: "destructive",
  ANULAR: "warning",
};

const TABLA_LABEL: Record<string, string> = {
  articulos: "Artículos",
  ventas: "Ventas",
  compras: "Compras",
  paquetes: "Paquetes",
  proveedores: "Proveedores",
  servicios_funerarios: "Servicios funerarios",
  conteos_fisicos: "Conteos físicos",
  movimientos_inventario: "Movimientos de inventario",
  bitacora_auditoria: "Bitácora",
};

function resumenCambios(evento: BitacoraAuditoria) {
  const data = evento.datos_nuevos ?? evento.datos_anteriores;
  if (!data || typeof data !== "object") return "—";
  const keys = Object.keys(data as Record<string, unknown>);
  if (keys.length === 0) return "—";
  return keys.slice(0, 4).join(", ") + (keys.length > 4 ? ` +${keys.length - 4}` : "");
}

export function AuditoriaView() {
  const accionesQuery = useApiQuery(
    "catalogos:acciones_auditoria",
    catalogosApi.accionesAuditoria.list,
  );

  const [tablaFilter, setTablaFilter] = useState("all");
  const [accionFilter, setAccionFilter] = useState("all");
  const [detalle, setDetalle] = useState<BitacoraAuditoria | null>(null);

  const bitacoraQuery = useApiQuery(
    `${queryKeys.bitacora}:list:${tablaFilter}:${accionFilter}`,
    () =>
      bitacoraApi.list({
        tabla_afectada: tablaFilter === "all" ? undefined : tablaFilter,
        accion_auditoria_id: accionFilter === "all" ? undefined : Number(accionFilter),
      }),
  );

  const acciones = useMemo(() => accionesQuery.data ?? [], [accionesQuery.data]);
  const eventos = useMemo(() => bitacoraQuery.data ?? [], [bitacoraQuery.data]);

  const accionPorId = useMemo(
    () => new Map(acciones.map((accion) => [accion.id_accion_auditoria, accion])),
    [acciones],
  );

  const columns: DataTableColumn<BitacoraAuditoria>[] = useMemo(
    () => [
      {
        id: "fecha",
        header: "Fecha",
        className: "whitespace-nowrap",
        cell: (row) => (
          <span className="text-sm text-muted-foreground">{formatDateTime(row.ocurrido_en)}</span>
        ),
      },
      {
        id: "accion",
        header: "Acción",
        cell: (row) => {
          const accion = accionPorId.get(row.accion_auditoria_id);
          const variant = accion?.codigo ? (ACCION_BADGE[accion.codigo] ?? "muted") : "muted";
          return <Badge variant={variant}>{accion?.nombre ?? `Acción #${row.accion_auditoria_id}`}</Badge>;
        },
      },
      {
        id: "registro",
        header: "Registro afectado",
        cell: (row) => (
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground">
              {TABLA_LABEL[row.tabla_afectada] ?? row.tabla_afectada}
            </p>
            <p className="font-mono text-xs text-muted-foreground">
              {row.tabla_afectada} #{row.registro_id}
            </p>
          </div>
        ),
      },
      {
        id: "usuario",
        header: "Usuario",
        className: "hidden md:table-cell",
        cell: (row) => (
          <span className="text-sm text-foreground">{row.usuario_nombre ?? "Sistema"}</span>
        ),
      },
      {
        id: "campos",
        header: "Campos",
        className: "hidden xl:table-cell",
        cell: (row) => (
          <span className="font-mono text-xs text-muted-foreground">{resumenCambios(row)}</span>
        ),
      },
      {
        id: "acciones",
        header: "Detalle",
        className: "text-right",
        cell: (row) => (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Ver detalle del evento #${row.id_bitacora_auditoria}`}
            title="Ver detalle"
            onClick={() => setDetalle(row)}
          >
            <EyeIcon />
          </Button>
        ),
      },
    ],
    [accionPorId],
  );

  return (
    <div className="flex flex-col gap-4">
      {bitacoraQuery.error ? (
        <ErrorState
          title="No se pudo cargar la bitácora"
          error={bitacoraQuery.error}
          onRetry={() => void bitacoraQuery.mutate()}
        />
      ) : (
        <DataTable
          rows={eventos}
          columns={columns}
          getRowId={(row) => row.id_bitacora_auditoria}
          isLoading={bitacoraQuery.isLoading}
          emptyTitle="Sin eventos de auditoría"
          emptyDescription="Los cambios realizados en ventas, compras, inventario y servicios se registran aquí."
          search={{
            placeholder: "Buscar por usuario, tabla o datos…",
            getText: (row) =>
              `${row.tabla_afectada} ${row.registro_id} ${row.usuario_nombre ?? ""} ${
                accionPorId.get(row.accion_auditoria_id)?.nombre ?? ""
              } ${JSON.stringify(row.datos_nuevos ?? {})} ${JSON.stringify(row.datos_anteriores ?? {})}`,
          }}
          toolbar={
            <>
              <Select value={tablaFilter} onValueChange={setTablaFilter}>
                <SelectTrigger
                  className="w-[150px] sm:w-[180px]"
                  aria-label="Filtrar por tabla afectada"
                >
                  <SelectValue placeholder="Tabla" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">Todas las tablas</SelectItem>
                    {TABLAS.map((tabla) => (
                      <SelectItem key={tabla.value} value={tabla.value}>
                        {tabla.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <Select value={accionFilter} onValueChange={setAccionFilter}>
                <SelectTrigger
                  className="w-[140px] sm:w-[170px]"
                  aria-label="Filtrar por acción de auditoría"
                >
                  <SelectValue placeholder="Acción" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">Todas las acciones</SelectItem>
                    {acciones.map((accion) => (
                      <SelectItem
                        key={accion.id_accion_auditoria}
                        value={String(accion.id_accion_auditoria)}
                      >
                        {accion.nombre}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Actualizar bitácora"
                title="Actualizar"
                onClick={() => void bitacoraQuery.mutate()}
              >
                <RotateCwIcon className={cn(bitacoraQuery.isValidating && "animate-spin")} />
              </Button>
            </>
          }
          pageSize={15}
        />
      )}

      {detalle ? (
        <BitacoraDetalleSheet
          key={detalle.id_bitacora_auditoria}
          evento={detalle}
          accionLabel={
            accionPorId.get(detalle.accion_auditoria_id)?.nombre ??
            `Acción #${detalle.accion_auditoria_id}`
          }
          tablaLabel={TABLA_LABEL[detalle.tabla_afectada] ?? detalle.tabla_afectada}
          onClose={() => setDetalle(null)}
        />
      ) : null}
    </div>
  );
}
