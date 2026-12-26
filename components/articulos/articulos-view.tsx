"use client";

import { useMemo, useState } from "react";
import {
  CircleAlertIcon,
  PackageIcon,
  PencilIcon,
  PlusIcon,
  PowerIcon,
  RotateCwIcon,
  Trash2Icon,
  TrendingUpIcon,
  LayersIcon,
} from "lucide-react";
import { articulosApi, catalogosApi, queryKeys } from "@/lib/api/resources";
import type { Articulo } from "@/lib/api/types";
import { useApiQuery, useCrudResource } from "@/lib/hooks/use-api";
import { formatCurrency, formatQuantity, toNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { EntityFormDialog, type EntityField } from "@/components/shared/entity-form-dialog";
import { ErrorState } from "@/components/shared/error-state";
import { MetricStrip } from "@/components/shared/metric-strip";
import { ActiveBadge, StockBadge } from "@/components/shared/badges";

type FormState = { mode: "create" } | { mode: "edit"; row: Articulo };
type ConfirmState = { kind: "delete" | "deactivate"; row: Articulo };

export function ArticulosView() {
  const crud = useCrudResource(queryKeys.articulos, articulosApi, ["movimientos"]);
  const resumenQuery = useApiQuery(queryKeys.articulosResumen, articulosApi.resumenExistencias);
  const categoriasQuery = useApiQuery("catalogos:categorias_articulo", catalogosApi.categoriasArticulo.list);
  const unidadesQuery = useApiQuery("catalogos:unidades_medida", catalogosApi.unidadesMedida.list);

  const [tab, setTab] = useState("catalogo");
  const [categoriaFilter, setCategoriaFilter] = useState("all");
  const [form, setForm] = useState<FormState | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);

  const categorias = categoriasQuery.data ?? [];
  const unidades = unidadesQuery.data ?? [];
  const resumen = resumenQuery.data ?? [];

  const categoriaNombre = (id: number) =>
    categorias.find((categoria) => categoria.id_categoria_articulo === id)?.nombre ?? `Categoría #${id}`;
  const unidadAbrev = (id: number) =>
    unidades.find((unidad) => unidad.id_unidad_medida === id)?.abreviatura ?? "—";

  const fields: EntityField[] = useMemo(
    () => [
      { name: "codigo", label: "Código", type: "text", required: true, placeholder: "ATA-005" },
      { name: "nombre", label: "Nombre del artículo", type: "text", required: true, placeholder: "Ataúd Roble Clásico" },
      {
        name: "categoria_articulo_id",
        label: "Categoría",
        type: "select",
        required: true,
        valueType: "number",
        placeholder: "Selecciona una categoría",
        options: categorias
          .filter((categoria) => categoria.activo)
          .map((categoria) => ({
            value: String(categoria.id_categoria_articulo),
            label: categoria.nombre,
          })),
      },
      {
        name: "unidad_medida_id",
        label: "Unidad de medida",
        type: "select",
        required: true,
        valueType: "number",
        placeholder: "Selecciona una unidad",
        options: unidades
          .filter((unidad) => unidad.activo)
          .map((unidad) => ({
            value: String(unidad.id_unidad_medida),
            label: `${unidad.nombre} (${unidad.abreviatura})`,
          })),
      },
      { name: "costo_unitario", label: "Costo unitario (USD)", type: "number", required: true, min: 0, step: "0.01", defaultValue: "0" },
      { name: "precio_venta", label: "Precio de venta (USD)", type: "number", required: true, min: 0, step: "0.01", defaultValue: "0" },
      {
        name: "inventario_inicial",
        label: "Inventario inicial",
        type: "number",
        required: true,
        min: 0,
        step: "0.001",
        defaultValue: "0",
        hideOnEdit: true,
        help: "Al crearlo se registra el movimiento de inventario inicial.",
      },
      {
        name: "stock_minimo",
        label: "Stock mínimo",
        type: "number",
        required: true,
        min: 0,
        step: "0.001",
        defaultValue: "0",
        help: "Genera una alerta cuando la existencia cae a este nivel.",
      },
      {
        name: "es_retornable",
        label: "Es retornable",
        type: "switch",
        help: "Equipos que regresan al inventario después de cada servicio.",
      },
      { name: "activo", label: "Artículo activo", type: "switch", defaultValue: true },
    ],
    [categorias, unidades],
  );

  const filterCategoria = (row: { categoria_articulo_id?: number; categoria?: string }) => {
    if (categoriaFilter === "all") return true;
    if (row.categoria_articulo_id !== undefined) {
      return String(row.categoria_articulo_id) === categoriaFilter;
    }
    const nombre = categorias.find((c) => String(c.id_categoria_articulo) === categoriaFilter)?.nombre;
    return row.categoria === nombre;
  };

  const filterOptions = [
    { value: "all", label: "Todas las categorías" },
    ...categorias
      .filter((categoria) => categoria.activo)
      .map((categoria) => ({
        value: String(categoria.id_categoria_articulo),
        label: categoria.nombre,
      })),
  ];

  const filteredArticulos = useMemo(
    () => crud.items.filter((row) => filterCategoria(row)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [crud.items, categoriaFilter, categorias],
  );

  const filteredResumen = useMemo(
    () => resumen.filter((row) => filterCategoria(row)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [resumen, categoriaFilter, categorias],
  );

  const columns: DataTableColumn<Articulo>[] = useMemo(
    () => [
      {
        id: "articulo",
        header: "Artículo",
        cell: (row) => (
          <div className="min-w-0">
            <p className="font-medium text-foreground">{row.nombre}</p>
            <p className="font-mono text-xs text-muted-foreground">{row.codigo}</p>
          </div>
        ),
      },
      {
        id: "categoria",
        header: "Categoría",
        cell: (row) => <Badge variant="outline">{categoriaNombre(row.categoria_articulo_id)}</Badge>,
      },
      {
        id: "unidad",
        header: "Unidad",
        className: "hidden md:table-cell",
        cell: (row) => (
          <span className="text-sm text-muted-foreground">{unidadAbrev(row.unidad_medida_id)}</span>
        ),
      },
      {
        id: "costo",
        header: "Costo",
        className: "tabular whitespace-nowrap",
        cell: (row) => formatCurrency(row.costo_unitario),
      },
      {
        id: "precio",
        header: "Precio venta",
        className: "tabular whitespace-nowrap",
        cell: (row) => (
          <span className="font-medium text-foreground">{formatCurrency(row.precio_venta)}</span>
        ),
      },
      {
        id: "existencia",
        header: "Existencia",
        cell: (row) => (
          <div className="flex flex-col gap-1">
            <span className="tabular text-sm font-medium text-foreground">
              {formatQuantity(row.existencia_actual)} {unidadAbrev(row.unidad_medida_id)}
            </span>
            <div className="flex items-center gap-1.5">
              <StockBadge existencia={row.existencia_actual} minimo={row.stock_minimo} />
              <span className="tabular text-[11px] text-muted-foreground">
                mín. {formatQuantity(row.stock_minimo)}
              </span>
            </div>
          </div>
        ),
      },
      {
        id: "retornable",
        header: "Retornable",
        className: "hidden xl:table-cell",
        cell: (row) =>
          row.es_retornable ? <Badge variant="brass">Sí</Badge> : <span className="text-sm text-muted-foreground">No</span>,
      },
      { id: "estado", header: "Estado", cell: (row) => <ActiveBadge activo={row.activo} /> },
      {
        id: "acciones",
        header: "Acciones",
        className: "text-right whitespace-nowrap",
        cell: (row) => (
          <div className="flex items-center justify-end gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Editar ${row.nombre}`}
              title="Editar"
              onClick={() => setForm({ mode: "edit", row })}
            >
              <PencilIcon />
            </Button>
            {row.activo ? (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Desactivar ${row.nombre}`}
                title="Desactivar"
                onClick={() => setConfirm({ kind: "deactivate", row })}
              >
                <PowerIcon />
              </Button>
            ) : null}
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Eliminar ${row.nombre}`}
              title="Eliminar"
              className="text-muted-foreground hover:text-destructive"
              onClick={() => setConfirm({ kind: "delete", row })}
            >
              <Trash2Icon />
            </Button>
          </div>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [categorias, unidades],
  );

  const resumenColumns: DataTableColumn<(typeof resumen)[number]>[] = [
    {
      id: "articulo",
      header: "Artículo",
      cell: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-foreground">{row.articulo}</p>
          <p className="font-mono text-xs text-muted-foreground">{row.codigo}</p>
        </div>
      ),
    },
    {
      id: "categoria",
      header: "Categoría",
      className: "hidden md:table-cell",
      cell: (row) => <Badge variant="outline">{row.categoria}</Badge>,
    },
    { id: "inicial", header: "Inicial", className: "tabular hidden lg:table-cell", cell: (row) => formatQuantity(row.inventario_inicial) },
    { id: "entradas", header: "Compras", className: "tabular", cell: (row) => <span className="text-success">+{formatQuantity(row.entradas)}</span> },
    { id: "salidas", header: "Ventas", className: "tabular", cell: (row) => <span className="text-muted-foreground">−{formatQuantity(row.salidas)}</span> },
    {
      id: "existencia",
      header: "Existencia",
      className: "tabular whitespace-nowrap",
      cell: (row) => (
        <span className="font-medium text-foreground">
          {formatQuantity(row.existencia)} {row.unidad_abrev}
        </span>
      ),
    },
    { id: "valor", header: "Valor total", className: "tabular whitespace-nowrap", cell: (row) => formatCurrency(row.valor_total_dolares) },
    {
      id: "alerta",
      header: "Estado",
      cell: (row) => <StockBadge existencia={row.existencia} minimo={row.stock_minimo} />,
    },
  ];

  const totalValor = filteredResumen.reduce((sum, row) => sum + toNumber(row.valor_total_dolares), 0);
  const totalUnidades = filteredResumen.reduce((sum, row) => sum + toNumber(row.existencia), 0);
  const totalAlertas = filteredResumen.filter((row) => row.alerta_stock_bajo).length;

  return (
    <Tabs value={tab} onValueChange={setTab} className="gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <TabsList>
          <TabsTrigger value="catalogo">Catálogo</TabsTrigger>
          <TabsTrigger value="existencias">Resumen de existencias</TabsTrigger>
        </TabsList>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Actualizar datos"
            title="Actualizar"
            onClick={() => {
              void crud.refresh();
              void resumenQuery.mutate();
            }}
          >
            <RotateCwIcon className={cn((crud.isValidating || resumenQuery.isValidating) && "animate-spin")} />
          </Button>
          <Button size="sm" onClick={() => setForm({ mode: "create" })}>
            <PlusIcon data-icon="inline-start" />
            Nuevo artículo
          </Button>
        </div>
      </div>

      <TabsContent value="catalogo" className="flex flex-col gap-4">
        {crud.error ? (
          <ErrorState
            title="No se pudieron cargar los artículos"
            error={crud.error}
            onRetry={() => void crud.refresh()}
          />
        ) : (
          <DataTable
            rows={filteredArticulos}
            columns={columns}
            getRowId={(row) => row.id_articulo}
            isLoading={crud.isLoading}
            emptyTitle="Sin artículos registrados"
            emptyDescription="Crea tu primer artículo para empezar a controlar el inventario."
            emptyIcon={PackageIcon}
            search={{
              placeholder: "Buscar por nombre o código…",
              getText: (row) =>
                `${row.nombre} ${row.codigo} ${categoriaNombre(row.categoria_articulo_id)}`,
            }}
            filter={{
              value: categoriaFilter,
              onChange: setCategoriaFilter,
              options: filterOptions,
              ariaLabel: "Filtrar por categoría",
            }}
            pageSize={10}
          />
        )}
      </TabsContent>

      <TabsContent value="existencias" className="flex flex-col gap-5">
        <MetricStrip
          items={[
            {
              label: "Valor del inventario",
              value: formatCurrency(totalValor),
              hint: "Existencias valorizadas al costo unitario",
              icon: TrendingUpIcon,
              tone: "brass",
            },
            {
              label: "Unidades en existencia",
              value: formatQuantity(totalUnidades),
              hint: `${filteredResumen.length} referencias activas`,
              icon: LayersIcon,
            },
            {
              label: "Referencias",
              value: String(filteredResumen.length),
              hint: "Artículos activos en el resumen",
              icon: PackageIcon,
            },
            {
              label: "Bajo mínimo",
              value: String(totalAlertas),
              hint: totalAlertas > 0 ? "Requieren reposición" : "Sin alertas de stock",
              icon: CircleAlertIcon,
              tone: totalAlertas > 0 ? "warning" : "success",
            },
          ]}
        />
        {resumenQuery.error ? (
          <ErrorState
            title="No se pudo cargar el resumen de existencias"
            error={resumenQuery.error}
            onRetry={() => void resumenQuery.mutate()}
          />
        ) : (
          <DataTable
            rows={filteredResumen}
            columns={resumenColumns}
            getRowId={(row) => row.id_articulo}
            isLoading={resumenQuery.isLoading}
            emptyTitle="Sin existencias para mostrar"
            emptyDescription="El resumen se calcula con los artículos activos y sus movimientos."
            emptyIcon={PackageIcon}
            search={{
              placeholder: "Buscar en existencias…",
              getText: (row) => `${row.codigo} ${row.articulo} ${row.categoria}`,
            }}
            filter={{
              value: categoriaFilter,
              onChange: setCategoriaFilter,
              options: filterOptions,
              ariaLabel: "Filtrar por categoría",
            }}
            pageSize={10}
          />
        )}
      </TabsContent>

      {form ? (
        <EntityFormDialog
          key={form.mode === "edit" ? `edit-${form.row.id_articulo}` : "create"}
          open
          onOpenChange={(open) => {
            if (!open) setForm(null);
          }}
          title={form.mode === "create" ? "Nuevo artículo" : "Editar artículo"}
          description={
            form.mode === "create"
              ? "Registra un artículo del inventario con su costo, precio y stock mínimo."
              : `Actualiza la información de "${form.row.nombre}".`
          }
          fields={fields}
          isEdit={form.mode === "edit"}
          initialValues={form.mode === "edit" ? (form.row as unknown as Record<string, unknown>) : undefined}
          submitLabel={form.mode === "create" ? "Crear artículo" : "Guardar cambios"}
          onSubmit={async (payload) => {
            if (form.mode === "create") {
              await crud.create(payload);
            } else {
              await crud.update(form.row.id_articulo, payload);
            }
            setForm(null);
          }}
        />
      ) : null}

      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(open) => {
          if (!open) setConfirm(null);
        }}
        title={confirm?.kind === "delete" ? "Eliminar artículo" : "Desactivar artículo"}
        description={
          confirm?.kind === "delete"
            ? `Se eliminará "${confirm.row.nombre}" de forma permanente. Si tiene movimientos o documentos asociados, el API rechazará la operación; en ese caso puedes desactivarlo.`
            : `"${confirm?.row.nombre ?? ""}" quedará inactivo y dejará de aparecer en el resumen de existencias y en los selectores de ventas y compras.`
        }
        confirmLabel={confirm?.kind === "delete" ? "Eliminar" : "Desactivar"}
        destructive={confirm?.kind === "delete"}
        isPending={crud.isPending}
        onConfirm={async () => {
          if (!confirm) return;
          try {
            if (confirm.kind === "delete") {
              await crud.remove(confirm.row.id_articulo);
            } else if (crud.deactivate) {
              await crud.deactivate(confirm.row.id_articulo);
            }
            setConfirm(null);
          } catch {
            // toast already shown
          }
        }}
      />
    </Tabs>
  );
}
