"use client";

import { useMemo } from "react";
import { catalogosApi, proveedoresApi, queryKeys } from "@/lib/api/resources";
import type { Proveedor } from "@/lib/api/types";
import { useApiQuery } from "@/lib/hooks/use-api";
import { formatDate } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { CrudManager } from "@/components/shared/crud-manager";
import { ActiveBadge } from "@/components/shared/badges";
import type { DataTableColumn } from "@/components/shared/data-table";
import type { EntityField } from "@/components/shared/entity-form-dialog";

export function ProveedoresView() {
  const tiposQuery = useApiQuery("catalogos:tipos_proveedor", catalogosApi.tiposProveedor.list);
  const tipos = useMemo(() => tiposQuery.data ?? [], [tiposQuery.data]);

  const tipoNombre = (id: number) =>
    tipos.find((tipo) => tipo.id_tipo_proveedor === id)?.nombre ?? `Tipo #${id}`;

  const fields: EntityField[] = useMemo(
    () => [
      { name: "nrc", label: "NRC / NIT", type: "text", required: true, placeholder: "0614-123456-010-1" },
      { name: "nombre", label: "Nombre o razón social", type: "text", required: true, fullWidth: true, placeholder: "Distribuidora El Descanso, S.A." },
      {
        name: "tipo_proveedor_id",
        label: "Tipo de proveedor",
        type: "select",
        required: true,
        valueType: "number",
        placeholder: "Selecciona un tipo",
        options: tipos
          .filter((tipo) => tipo.activo)
          .map((tipo) => ({ value: String(tipo.id_tipo_proveedor), label: tipo.nombre })),
      },
      { name: "telefono", label: "Teléfono", type: "tel", placeholder: "+503 2222-0000" },
      { name: "correo", label: "Correo electrónico", type: "email", placeholder: "contacto@proveedor.com" },
      { name: "direccion", label: "Dirección", type: "textarea", fullWidth: true },
      { name: "activo", label: "Proveedor activo", type: "switch", defaultValue: true },
    ],
    [tipos],
  );

  const columns: DataTableColumn<Proveedor>[] = useMemo(
    () => [
      {
        id: "proveedor",
        header: "Proveedor",
        cell: (row) => (
          <div className="min-w-0">
            <p className="font-medium text-foreground">{row.nombre}</p>
            <p className="font-mono text-xs text-muted-foreground">{row.nrc}</p>
          </div>
        ),
      },
      {
        id: "tipo",
        header: "Tipo",
        cell: (row) => <Badge variant="outline">{tipoNombre(row.tipo_proveedor_id)}</Badge>,
      },
      {
        id: "contacto",
        header: "Contacto",
        className: "hidden md:table-cell",
        cell: (row) => (
          <div className="flex flex-col text-sm">
            <span className="text-foreground">{row.correo || "—"}</span>
            <span className="text-xs text-muted-foreground">{row.telefono || "Sin teléfono"}</span>
          </div>
        ),
      },
      {
        id: "creado",
        header: "Registrado",
        className: "hidden xl:table-cell whitespace-nowrap",
        cell: (row) => (
          <span className="text-sm text-muted-foreground">{formatDate(row.creado_en)}</span>
        ),
      },
      { id: "estado", header: "Estado", cell: (row) => <ActiveBadge activo={row.activo} /> },
    ],
    [tipos],
  );

  return (
    <CrudManager
      resourceKey={queryKeys.proveedores}
      resource={proveedoresApi}
      invalidate={["compras"]}
      fields={fields}
      columns={columns}
      getId={(row) => row.id_proveedor}
      getRowLabel={(row) => row.nombre}
      singular="proveedor"
      plural="proveedores"
      createDescription="Registra un proveedor para asociarlo a las compras de mercadería."
      emptyDescription="Agrega tu primer proveedor para empezar a registrar compras."
      search={{
        placeholder: "Buscar por nombre, NRC o contacto…",
        getText: (row) =>
          `${row.nombre} ${row.nrc} ${row.correo ?? ""} ${row.telefono ?? ""} ${tipoNombre(row.tipo_proveedor_id)}`,
      }}
    />
  );
}
