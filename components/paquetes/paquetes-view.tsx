"use client";

import { useMemo, useState } from "react";
import { LayersIcon } from "lucide-react";
import { paquetesApi, queryKeys } from "@/lib/api/resources";
import type { Paquete } from "@/lib/api/types";
import { formatCurrency } from "@/lib/format";
import { Button } from "@/components/ui/button";
import type { DataTableColumn } from "@/components/shared/data-table";
import { ActiveBadge } from "@/components/shared/badges";
import { CrudManager } from "@/components/shared/crud-manager";
import type { EntityField } from "@/components/shared/entity-form-dialog";
import { PaqueteDetallesSheet } from "./paquete-detalles-sheet";

const FIELDS: EntityField[] = [
  { name: "codigo", label: "Código", type: "text", required: true, placeholder: "PAQ-VELACION" },
  { name: "nombre", label: "Nombre del paquete", type: "text", required: true, placeholder: "Velación Integral" },
  {
    name: "descripcion",
    label: "Descripción",
    type: "textarea",
    fullWidth: true,
    placeholder: "Qué incluye y para qué tipo de servicio está pensado",
  },
  {
    name: "precio_total",
    label: "Precio total (USD)",
    type: "number",
    required: true,
    min: 0,
    step: "0.01",
    defaultValue: "0",
  },
  { name: "activo", label: "Paquete activo", type: "switch", defaultValue: true },
];

export function PaquetesView() {
  const [detalleId, setDetalleId] = useState<number | null>(null);

  const columns: DataTableColumn<Paquete>[] = useMemo(
    () => [
      {
        id: "paquete",
        header: "Paquete",
        cell: (row) => (
          <div className="min-w-0">
            <p className="font-medium text-foreground">{row.nombre}</p>
            <p className="font-mono text-xs text-muted-foreground">{row.codigo}</p>
          </div>
        ),
      },
      {
        id: "descripcion",
        header: "Descripción",
        className: "hidden lg:table-cell",
        cell: (row) => (
          <span className="line-clamp-2 max-w-[360px] text-sm text-muted-foreground">
            {row.descripcion || "—"}
          </span>
        ),
      },
      {
        id: "precio",
        header: "Precio total",
        className: "tabular whitespace-nowrap",
        cell: (row) => (
          <span className="font-medium text-foreground">{formatCurrency(row.precio_total)}</span>
        ),
      },
      { id: "estado", header: "Estado", cell: (row) => <ActiveBadge activo={row.activo} /> },
    ],
    [],
  );

  return (
    <>
      <CrudManager
        resourceKey={queryKeys.paquetes}
        resource={paquetesApi}
        invalidate={["ventas"]}
        fields={FIELDS}
        columns={columns}
        getId={(row) => row.id_paquete}
        getRowLabel={(row) => row.nombre}
        singular="paquete"
        plural="paquetes"
        createDescription="Define el paquete con su precio; después podrás agregar los artículos que incluye."
        emptyDescription="Crea paquetes de servicios funerarios con los artículos que los componen."
        search={{
          placeholder: "Buscar paquete…",
          getText: (row) => `${row.nombre} ${row.codigo} ${row.descripcion ?? ""}`,
        }}
        extraRowActions={(row) => (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Ver artículos de ${row.nombre}`}
            title="Artículos incluidos"
            onClick={() => setDetalleId(row.id_paquete)}
          >
            <LayersIcon />
          </Button>
        )}
      />

      {detalleId !== null ? (
        <PaqueteDetallesSheet
          key={detalleId}
          paqueteId={detalleId}
          onClose={() => setDetalleId(null)}
        />
      ) : null}
    </>
  );
}
