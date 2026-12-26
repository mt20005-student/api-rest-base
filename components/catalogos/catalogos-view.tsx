"use client";

import { catalogosApi } from "@/lib/api/resources";
import type {
  AccionAuditoria,
  CategoriaArticulo,
  EstadoServicio,
  TipoDocumento,
  TipoMovimiento,
  TipoProveedor,
  UnidadMedida,
} from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CrudManager } from "@/components/shared/crud-manager";
import { ActiveBadge, MovimientoBadge } from "@/components/shared/badges";
import type { DataTableColumn } from "@/components/shared/data-table";
import type { EntityField } from "@/components/shared/entity-form-dialog";

const codigoCell = (codigo: string) => (
  <span className="font-mono text-xs font-medium tracking-wide text-foreground">{codigo}</span>
);

const descripcionCell = (descripcion: string | null) => (
  <span className="line-clamp-2 max-w-[320px] text-sm text-muted-foreground">
    {descripcion || "—"}
  </span>
);

const creadoColumn = <T extends { creado_en: string }>(): DataTableColumn<T> => ({
  id: "creado_en",
  header: "Creado",
  className: "whitespace-nowrap hidden lg:table-cell",
  cell: (row) => <span className="text-sm text-muted-foreground">{formatDate(row.creado_en)}</span>,
});

function TiposProveedorTab() {
  const fields: EntityField[] = [
    { name: "codigo", label: "Código", type: "text", required: true, placeholder: "LOCAL" },
    { name: "nombre", label: "Nombre", type: "text", required: true, placeholder: "Local" },
    {
      name: "descripcion",
      label: "Descripción",
      type: "textarea",
      fullWidth: true,
      placeholder: "Describe cuándo se usa este tipo de proveedor",
    },
    { name: "activo", label: "Activo", type: "switch", defaultValue: true },
  ];
  const columns: DataTableColumn<TipoProveedor>[] = [
    { id: "codigo", header: "Código", cell: (row) => codigoCell(row.codigo) },
    { id: "nombre", header: "Nombre", cell: (row) => <span className="text-sm font-medium">{row.nombre}</span> },
    { id: "descripcion", header: "Descripción", cell: (row) => descripcionCell(row.descripcion) },
    creadoColumn<TipoProveedor>(),
    { id: "activo", header: "Estado", cell: (row) => <ActiveBadge activo={row.activo} /> },
  ];
  return (
    <CrudManager
      resourceKey="catalogos:tipos_proveedor"
      resource={catalogosApi.tiposProveedor}
      invalidate={["proveedores"]}
      fields={fields}
      columns={columns}
      getId={(row) => row.id_tipo_proveedor}
      getRowLabel={(row) => row.nombre}
      singular="tipo de proveedor"
      plural="tipos de proveedor"
      createDescription="Clasifica a los proveedores por su origen o relación comercial."
      search={{ placeholder: "Buscar por código o nombre…", getText: (row) => `${row.codigo} ${row.nombre} ${row.descripcion ?? ""}` }}
    />
  );
}

function CategoriasTab() {
  const fields: EntityField[] = [
    { name: "codigo", label: "Código", type: "text", required: true, placeholder: "ATAUD" },
    { name: "nombre", label: "Nombre", type: "text", required: true, placeholder: "Ataúd" },
    { name: "descripcion", label: "Descripción", type: "textarea", fullWidth: true },
    { name: "activo", label: "Activo", type: "switch", defaultValue: true },
  ];
  const columns: DataTableColumn<CategoriaArticulo>[] = [
    { id: "codigo", header: "Código", cell: (row) => codigoCell(row.codigo) },
    { id: "nombre", header: "Nombre", cell: (row) => <span className="text-sm font-medium">{row.nombre}</span> },
    { id: "descripcion", header: "Descripción", cell: (row) => descripcionCell(row.descripcion) },
    creadoColumn<CategoriaArticulo>(),
    { id: "activo", header: "Estado", cell: (row) => <ActiveBadge activo={row.activo} /> },
  ];
  return (
    <CrudManager
      resourceKey="catalogos:categorias_articulo"
      resource={catalogosApi.categoriasArticulo}
      invalidate={["articulos"]}
      fields={fields}
      columns={columns}
      getId={(row) => row.id_categoria_articulo}
      getRowLabel={(row) => row.nombre}
      singular="categoría"
      plural="categorías de artículo"
      createDescription="Agrupa los artículos del inventario para reportes y existencias."
      search={{ placeholder: "Buscar categoría…", getText: (row) => `${row.codigo} ${row.nombre} ${row.descripcion ?? ""}` }}
    />
  );
}

function UnidadesTab() {
  const fields: EntityField[] = [
    { name: "codigo", label: "Código", type: "text", required: true, placeholder: "UNIDAD" },
    { name: "nombre", label: "Nombre", type: "text", required: true, placeholder: "Unidad" },
    { name: "abreviatura", label: "Abreviatura", type: "text", required: true, placeholder: "UND", help: "Se muestra junto a las cantidades." },
    { name: "activo", label: "Activo", type: "switch", defaultValue: true },
  ];
  const columns: DataTableColumn<UnidadMedida>[] = [
    { id: "codigo", header: "Código", cell: (row) => codigoCell(row.codigo) },
    { id: "nombre", header: "Nombre", cell: (row) => <span className="text-sm font-medium">{row.nombre}</span> },
    { id: "abreviatura", header: "Abreviatura", cell: (row) => <Badge variant="outline">{row.abreviatura}</Badge> },
    creadoColumn<UnidadMedida>(),
    { id: "activo", header: "Estado", cell: (row) => <ActiveBadge activo={row.activo} /> },
  ];
  return (
    <CrudManager
      resourceKey="catalogos:unidades_medida"
      resource={catalogosApi.unidadesMedida}
      invalidate={["articulos"]}
      fields={fields}
      columns={columns}
      getId={(row) => row.id_unidad_medida}
      getRowLabel={(row) => row.nombre}
      singular="unidad de medida"
      plural="unidades de medida"
      createDescription="Define cómo se cuantifican los artículos del inventario."
      search={{ placeholder: "Buscar unidad…", getText: (row) => `${row.codigo} ${row.nombre} ${row.abreviatura}` }}
    />
  );
}

function TiposDocumentoTab() {
  const fields: EntityField[] = [
    { name: "codigo", label: "Código", type: "text", required: true, placeholder: "CCF" },
    { name: "nombre", label: "Nombre", type: "text", required: true, placeholder: "Comprobante de Crédito Fiscal" },
    { name: "aplica_compras", label: "Aplica a compras", type: "switch", defaultValue: true },
    { name: "aplica_ventas", label: "Aplica a ventas", type: "switch", defaultValue: true },
    { name: "activo", label: "Activo", type: "switch", defaultValue: true },
  ];
  const columns: DataTableColumn<TipoDocumento>[] = [
    { id: "codigo", header: "Código", cell: (row) => codigoCell(row.codigo) },
    { id: "nombre", header: "Nombre", cell: (row) => <span className="text-sm font-medium">{row.nombre}</span> },
    {
      id: "aplica",
      header: "Aplica a",
      cell: (row) => (
        <div className="flex flex-wrap gap-1.5">
          {row.aplica_compras ? <Badge variant="secondary">Compras</Badge> : null}
          {row.aplica_ventas ? <Badge variant="secondary">Ventas</Badge> : null}
          {!row.aplica_compras && !row.aplica_ventas ? <span className="text-sm text-muted-foreground">—</span> : null}
        </div>
      ),
    },
    creadoColumn<TipoDocumento>(),
    { id: "activo", header: "Estado", cell: (row) => <ActiveBadge activo={row.activo} /> },
  ];
  return (
    <CrudManager
      resourceKey="catalogos:tipos_documento"
      resource={catalogosApi.tiposDocumento}
      invalidate={["compras", "ventas"]}
      fields={fields}
      columns={columns}
      getId={(row) => row.id_tipo_documento}
      getRowLabel={(row) => row.nombre}
      singular="tipo de documento"
      plural="tipos de documento"
      createDescription="Documentos tributarios disponibles al registrar compras y ventas."
      search={{ placeholder: "Buscar documento…", getText: (row) => `${row.codigo} ${row.nombre}` }}
    />
  );
}

function EstadosServicioTab() {
  const fields: EntityField[] = [
    { name: "codigo", label: "Código", type: "text", required: true, placeholder: "ACTIVO" },
    { name: "nombre", label: "Nombre", type: "text", required: true, placeholder: "Activo" },
    {
      name: "orden_flujo",
      label: "Orden en el flujo",
      type: "number",
      required: true,
      valueType: "number",
      min: 1,
      step: "1",
      defaultValue: "1",
      help: "Posición dentro del proceso de atención.",
    },
    { name: "es_final", label: "Es estado final", type: "switch", help: "Cierra el flujo del servicio." },
    { name: "activo", label: "Activo", type: "switch", defaultValue: true },
  ];
  const columns: DataTableColumn<EstadoServicio>[] = [
    { id: "codigo", header: "Código", cell: (row) => codigoCell(row.codigo) },
    { id: "nombre", header: "Nombre", cell: (row) => <span className="text-sm font-medium">{row.nombre}</span> },
    { id: "orden", header: "Orden", className: "tabular", cell: (row) => row.orden_flujo },
    {
      id: "final",
      header: "Flujo",
      cell: (row) =>
        row.es_final ? <Badge variant="brass">Final</Badge> : <Badge variant="secondary">En proceso</Badge>,
    },
    { id: "activo", header: "Estado", cell: (row) => <ActiveBadge activo={row.activo} /> },
  ];
  return (
    <CrudManager
      resourceKey="catalogos:estados_servicio"
      resource={catalogosApi.estadosServicio}
      invalidate={["servicios"]}
      fields={fields}
      columns={columns}
      getId={(row) => row.id_estado_servicio}
      getRowLabel={(row) => row.nombre}
      singular="estado de servicio"
      plural="estados de servicio"
      createDescription="Etapas por las que pasa un servicio funerario."
      search={{ placeholder: "Buscar estado…", getText: (row) => `${row.codigo} ${row.nombre}` }}
    />
  );
}

function TiposMovimientoTab() {
  const fields: EntityField[] = [
    { name: "codigo", label: "Código", type: "text", required: true, placeholder: "DEVOLUCION" },
    { name: "nombre", label: "Nombre", type: "text", required: true, placeholder: "Devolución" },
    {
      name: "naturaleza",
      label: "Naturaleza",
      type: "select",
      required: true,
      defaultValue: "ENTRADA",
      options: [
        { value: "ENTRADA", label: "Entrada" },
        { value: "SALIDA", label: "Salida" },
        { value: "MIXTO", label: "Mixto" },
      ],
    },
    { name: "es_sistema", label: "Es de sistema", type: "switch", help: "Los tipos de sistema los usan compras, ventas y conteos." },
    { name: "activo", label: "Activo", type: "switch", defaultValue: true },
  ];
  const columns: DataTableColumn<TipoMovimiento>[] = [
    { id: "codigo", header: "Código", cell: (row) => codigoCell(row.codigo) },
    { id: "nombre", header: "Nombre", cell: (row) => <span className="text-sm font-medium">{row.nombre}</span> },
    { id: "naturaleza", header: "Naturaleza", cell: (row) => <MovimientoBadge naturaleza={row.naturaleza} /> },
    {
      id: "sistema",
      header: "Origen",
      cell: (row) =>
        row.es_sistema ? <Badge variant="outline">Sistema</Badge> : <Badge variant="muted">Manual</Badge>,
    },
    { id: "activo", header: "Estado", cell: (row) => <ActiveBadge activo={row.activo} /> },
  ];
  return (
    <CrudManager
      resourceKey="catalogos:tipos_movimiento"
      resource={catalogosApi.tiposMovimiento}
      invalidate={["movimientos"]}
      fields={fields}
      columns={columns}
      getId={(row) => row.id_tipo_movimiento}
      getRowLabel={(row) => row.nombre}
      singular="tipo de movimiento"
      plural="tipos de movimiento"
      createDescription="Clasifica las entradas y salidas del kardex de inventario."
      search={{ placeholder: "Buscar tipo de movimiento…", getText: (row) => `${row.codigo} ${row.nombre} ${row.naturaleza}` }}
    />
  );
}

function AccionesTab() {
  const fields: EntityField[] = [
    { name: "codigo", label: "Código", type: "text", required: true, placeholder: "ANULAR" },
    { name: "nombre", label: "Nombre", type: "text", required: true, placeholder: "Anular" },
    { name: "activo", label: "Activo", type: "switch", defaultValue: true },
  ];
  const columns: DataTableColumn<AccionAuditoria>[] = [
    { id: "codigo", header: "Código", cell: (row) => codigoCell(row.codigo) },
    { id: "nombre", header: "Nombre", cell: (row) => <span className="text-sm font-medium">{row.nombre}</span> },
    creadoColumn<AccionAuditoria>(),
    { id: "activo", header: "Estado", cell: (row) => <ActiveBadge activo={row.activo} /> },
  ];
  return (
    <CrudManager
      resourceKey="catalogos:acciones_auditoria"
      resource={catalogosApi.accionesAuditoria}
      invalidate={["bitacora"]}
      fields={fields}
      columns={columns}
      getId={(row) => row.id_accion_auditoria}
      getRowLabel={(row) => row.nombre}
      singular="acción de auditoría"
      plural="acciones de auditoría"
      createDescription="Acciones que se registran en la bitácora del sistema."
      search={{ placeholder: "Buscar acción…", getText: (row) => `${row.codigo} ${row.nombre}` }}
    />
  );
}

export function CatalogosView() {
  return (
    <Tabs defaultValue="tipos_proveedor" className="gap-6">
      <div className="overflow-x-auto pb-1">
        <TabsList className="h-auto flex-nowrap">
          <TabsTrigger value="tipos_proveedor">Tipos de proveedor</TabsTrigger>
          <TabsTrigger value="categorias">Categorías</TabsTrigger>
          <TabsTrigger value="unidades">Unidades</TabsTrigger>
          <TabsTrigger value="documentos">Documentos</TabsTrigger>
          <TabsTrigger value="estados">Estados de servicio</TabsTrigger>
          <TabsTrigger value="movimientos">Tipos de movimiento</TabsTrigger>
          <TabsTrigger value="acciones">Acciones</TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="tipos_proveedor">
        <TiposProveedorTab />
      </TabsContent>
      <TabsContent value="categorias">
        <CategoriasTab />
      </TabsContent>
      <TabsContent value="unidades">
        <UnidadesTab />
      </TabsContent>
      <TabsContent value="documentos">
        <TiposDocumentoTab />
      </TabsContent>
      <TabsContent value="estados">
        <EstadosServicioTab />
      </TabsContent>
      <TabsContent value="movimientos">
        <TiposMovimientoTab />
      </TabsContent>
      <TabsContent value="acciones">
        <AccionesTab />
      </TabsContent>
    </Tabs>
  );
}
