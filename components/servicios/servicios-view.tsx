"use client";

import { useMemo, useState } from "react";
import { ArrowRightLeftIcon } from "lucide-react";
import { catalogosApi, queryKeys, serviciosApi } from "@/lib/api/resources";
import type { ServicioFunerario } from "@/lib/api/types";
import { useApiMutation, useApiQuery, useCrudResource } from "@/lib/hooks/use-api";
import { formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import type { DataTableColumn } from "@/components/shared/data-table";
import { CrudManager } from "@/components/shared/crud-manager";
import { EstadoServicioBadge } from "@/components/shared/badges";
import { EntityFormDialog, type EntityField } from "@/components/shared/entity-form-dialog";

export function ServiciosView() {
  const crud = useCrudResource(queryKeys.servicios, serviciosApi, ["ventas"]);
  const estadosQuery = useApiQuery("catalogos:estados_servicio", catalogosApi.estadosServicio.list);
  const cambiarEstado = useApiMutation();

  const [estadoTarget, setEstadoTarget] = useState<ServicioFunerario | null>(null);

  const estados = useMemo(() => estadosQuery.data ?? [], [estadosQuery.data]);
  const estadoPorId = (id: number) => estados.find((estado) => estado.id_estado_servicio === id);
  const estadoOptions = estados
    .filter((estado) => estado.activo)
    .map((estado) => ({ value: String(estado.id_estado_servicio), label: estado.nombre }));

  const estadoActivoId = estados.find((estado) => estado.codigo === "ACTIVO")?.id_estado_servicio;

  const fields: EntityField[] = useMemo(
    () => [
      {
        name: "codigo_servicio",
        label: "Código de servicio",
        type: "text",
        required: true,
        placeholder: `SF-${new Date().getFullYear()}-007`,
      },
      {
        name: "estado_servicio_id",
        label: "Estado del servicio",
        type: "select",
        required: true,
        valueType: "number",
        placeholder: "Selecciona un estado",
        defaultValue: estadoActivoId ? String(estadoActivoId) : undefined,
        options: estadoOptions,
      },
      { name: "nombre_fallecido", label: "Nombre del fallecido", type: "text", required: true, fullWidth: true },
      { name: "nombre_responsable", label: "Responsable del servicio", type: "text", required: true },
      { name: "telefono_contacto", label: "Teléfono de contacto", type: "tel", placeholder: "+503 0000-0000" },
      { name: "fecha_fallecimiento", label: "Fecha de fallecimiento", type: "date" },
      { name: "fecha_velacion", label: "Fecha de velación", type: "date" },
      { name: "lugar_velacion", label: "Lugar de velación", type: "text", placeholder: "Capilla San José" },
      { name: "destino_final", label: "Destino final", type: "text", placeholder: "Cementerio General / Cremación" },
      {
        name: "observaciones",
        label: "Observaciones",
        type: "textarea",
        fullWidth: true,
        placeholder: "Traslados, trámites pendientes, indicaciones de la familia…",
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [estados],
  );

  const columns: DataTableColumn<ServicioFunerario>[] = useMemo(
    () => [
      {
        id: "servicio",
        header: "Servicio",
        cell: (row) => (
          <div className="min-w-0">
            <p className="font-mono text-xs font-medium tracking-wide text-foreground">
              {row.codigo_servicio}
            </p>
            <p className="text-xs text-muted-foreground">
              Registrado {formatDate(row.creado_en)}
            </p>
          </div>
        ),
      },
      {
        id: "fallecido",
        header: "Fallecido y responsable",
        cell: (row) => (
          <div className="min-w-0">
            <p className="font-medium text-foreground">{row.nombre_fallecido}</p>
            <p className="text-xs text-muted-foreground">
              {row.nombre_responsable}
              {row.telefono_contacto ? ` · ${row.telefono_contacto}` : ""}
            </p>
          </div>
        ),
      },
      {
        id: "velacion",
        header: "Velación",
        className: "hidden lg:table-cell",
        cell: (row) => (
          <div className="flex flex-col text-sm">
            <span className="text-foreground">{formatDate(row.fecha_velacion)}</span>
            <span className="text-xs text-muted-foreground">
              {row.lugar_velacion || "Lugar por definir"}
            </span>
          </div>
        ),
      },
      {
        id: "destino",
        header: "Destino final",
        className: "hidden xl:table-cell",
        cell: (row) => (
          <span className="text-sm text-muted-foreground">{row.destino_final || "—"}</span>
        ),
      },
      {
        id: "estado",
        header: "Estado",
        cell: (row) => {
          const estado = estadoPorId(row.estado_servicio_id);
          return (
            <EstadoServicioBadge
              codigo={estado?.codigo}
              nombre={estado?.nombre ?? `Estado #${row.estado_servicio_id}`}
            />
          );
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [estados],
  );

  return (
    <>
      <CrudManager
        resourceKey={queryKeys.servicios}
        resource={serviciosApi}
        fields={fields}
        columns={columns}
        getId={(row) => row.id_servicio_funerario}
        getRowLabel={(row) => `${row.codigo_servicio} · ${row.nombre_fallecido}`}
        singular="servicio funerario"
        plural="servicios funerarios"
        createDescription="Registra el servicio con los datos del fallecido, el responsable y la velación."
        emptyDescription="Registra el primer servicio funerario para dar seguimiento a su flujo."
        allowDeactivate={false}
        filterOptions={[
          { value: "all", label: "Todos los estados" },
          ...estadoOptions,
        ]}
        filterLabel="Filtrar por estado"
        filterRows={(row, value) => String(row.estado_servicio_id) === value}
        formInitialValues={(row) => ({ ...row })}
        search={{
          placeholder: "Buscar por código, fallecido o responsable…",
          getText: (row) =>
            `${row.codigo_servicio} ${row.nombre_fallecido} ${row.nombre_responsable} ${
              row.telefono_contacto ?? ""
            } ${row.lugar_velacion ?? ""} ${row.destino_final ?? ""}`,
        }}
        extraRowActions={(row) => {
          const estado = estadoPorId(row.estado_servicio_id);
          if (estado?.es_final) return null;
          return (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Cambiar estado de ${row.codigo_servicio}`}
              title="Cambiar estado"
              onClick={() => setEstadoTarget(row)}
            >
              <ArrowRightLeftIcon />
            </Button>
          );
        }}
      />

      {estadoTarget ? (
        <EntityFormDialog
          key={`estado-${estadoTarget.id_servicio_funerario}`}
          open
          onOpenChange={(open) => {
            if (!open) setEstadoTarget(null);
          }}
          title={`Cambiar estado · ${estadoTarget.codigo_servicio}`}
          description={`Servicio de ${estadoTarget.nombre_fallecido}. Selecciona la nueva etapa del flujo.`}
          fields={[
            {
              name: "estado_servicio_id",
              label: "Nuevo estado",
              type: "select",
              required: true,
              valueType: "number",
              options: estadoOptions,
              placeholder: "Selecciona un estado",
            },
            {
              name: "observaciones",
              label: "Observaciones",
              type: "textarea",
              fullWidth: true,
              help: "Si lo dejas vacío se conservan las observaciones actuales.",
              placeholder: "Motivo del cambio de estado…",
            },
          ]}
          initialValues={{ estado_servicio_id: estadoTarget.estado_servicio_id }}
          submitLabel="Actualizar estado"
          onSubmit={async (payload) => {
            await cambiarEstado.run(
              () =>
                serviciosApi.cambiarEstado(estadoTarget.id_servicio_funerario, {
                  estado_servicio_id: payload.estado_servicio_id as number,
                  observaciones: (payload.observaciones as string | null) ?? null,
                }),
              { success: "Estado del servicio actualizado", invalidate: [queryKeys.servicios, queryKeys.bitacora] },
            );
            setEstadoTarget(null);
          }}
        />
      ) : null}
    </>
  );
}
