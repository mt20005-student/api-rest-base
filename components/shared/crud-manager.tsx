"use client";

import { useMemo, useState, type ReactNode } from "react";
import { PencilIcon, PlusIcon, PowerIcon, RotateCwIcon, Trash2Icon } from "lucide-react";
import type { ResourceClient } from "@/lib/api/resources";
import { useCrudResource } from "@/lib/hooks/use-api";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "./confirm-dialog";
import { DataTable, type DataTableColumn } from "./data-table";
import { EntityFormDialog, type EntityField } from "./entity-form-dialog";
import { ErrorState } from "./error-state";

function isActiveRow<T extends object>(row: T) {
  return (row as { activo?: boolean }).activo !== false;
}

interface CrudManagerProps<T extends object> {
  resourceKey: string;
  resource: ResourceClient<T>;
  invalidate?: string[];
  fields: EntityField[];
  columns: DataTableColumn<T>[];
  getId: (row: T) => number;
  getRowLabel: (row: T) => string;
  singular: string;
  plural: string;
  createDescription?: string;
  emptyDescription?: string;
  search: { placeholder: string; getText: (row: T) => string };
  formInitialValues?: (row: T) => Record<string, unknown>;
  allowCreate?: boolean;
  allowEdit?: boolean;
  allowDeactivate?: boolean;
  allowDelete?: boolean;
  canDeactivateRow?: (row: T) => boolean;
  extraRowActions?: (row: T) => ReactNode;
  filterRows?: (row: T, value: string) => boolean;
  filterOptions?: { value: string; label: string }[];
  filterLabel?: string;
}

type FormState<T> = { mode: "create" } | { mode: "edit"; row: T };
type ConfirmState<T> = { kind: "delete" | "deactivate"; row: T };

export function CrudManager<T extends object>({
  resourceKey,
  resource,
  invalidate = [],
  fields,
  columns,
  getId,
  getRowLabel,
  singular,
  plural,
  createDescription,
  emptyDescription,
  search,
  formInitialValues,
  allowCreate = true,
  allowEdit = true,
  allowDeactivate = true,
  allowDelete = true,
  canDeactivateRow,
  extraRowActions,
  filterRows,
  filterOptions,
  filterLabel,
}: CrudManagerProps<T>) {
  const crud = useCrudResource(resourceKey, resource, invalidate);
  const [form, setForm] = useState<FormState<T> | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState<T> | null>(null);
  const [statusFilter, setStatusFilter] = useState("all");

  const estadoOptions = [
    { value: "all", label: "Todos los estados" },
    { value: "active", label: "Solo activos" },
    { value: "inactive", label: "Solo inactivos" },
  ];

  const filteredRows = useMemo(() => {
    let rows = crud.items;
    if (filterRows && filterOptions) {
      if (statusFilter !== "all") {
        rows = rows.filter((row) => filterRows(row, statusFilter));
      }
    } else if (statusFilter !== "all") {
      rows = rows.filter((row) =>
        statusFilter === "active" ? isActiveRow(row) : !isActiveRow(row),
      );
    }
    return rows;
  }, [crud.items, filterRows, filterOptions, statusFilter]);

  const tableColumns: DataTableColumn<T>[] = useMemo(() => {
    const actionsColumn: DataTableColumn<T> = {
      id: "acciones",
      header: "Acciones",
      className: "text-right whitespace-nowrap",
      cell: (row) => (
        <div className="flex items-center justify-end gap-1">
          {extraRowActions?.(row)}
          {allowEdit ? (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Editar ${getRowLabel(row)}`}
              title="Editar"
              onClick={() => setForm({ mode: "edit", row })}
            >
              <PencilIcon />
            </Button>
          ) : null}
          {allowDeactivate && crud.deactivate && isActiveRow(row) && (canDeactivateRow ? canDeactivateRow(row) : true) ? (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Desactivar ${getRowLabel(row)}`}
              title="Desactivar"
              onClick={() => setConfirm({ kind: "deactivate", row })}
            >
              <PowerIcon />
            </Button>
          ) : null}
          {allowDelete ? (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Eliminar ${getRowLabel(row)}`}
              title="Eliminar"
              className="text-muted-foreground hover:text-destructive"
              onClick={() => setConfirm({ kind: "delete", row })}
            >
              <Trash2Icon />
            </Button>
          ) : null}
        </div>
      ),
    };
    return [...columns, actionsColumn];
  }, [
    allowDeactivate,
    allowDelete,
    allowEdit,
    canDeactivateRow,
    columns,
    crud.deactivate,
    extraRowActions,
    getRowLabel,
  ]);

  const activeFilter = filterOptions
    ? {
        value: statusFilter,
        onChange: setStatusFilter,
        options: filterOptions,
        ariaLabel: filterLabel ?? "Filtrar",
      }
    : {
        value: statusFilter,
        onChange: setStatusFilter,
        options: estadoOptions,
        ariaLabel: "Filtrar por estado",
      };

  return (
    <div className="flex flex-col gap-4">
      {crud.error ? (
        <ErrorState
          title={`No se pudo cargar ${plural}`}
          error={crud.error}
          onRetry={() => void crud.refresh()}
        />
      ) : (
        <DataTable
          rows={filteredRows}
          columns={tableColumns}
          getRowId={(row) => getId(row)}
          isLoading={crud.isLoading}
          emptyTitle={`Sin ${plural}`}
          emptyDescription={
            emptyDescription ?? "Cuando agregues registros aparecerán en esta lista."
          }
          search={search}
          filter={activeFilter}
          toolbar={
            <>
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Actualizar lista"
                title="Actualizar"
                onClick={() => void crud.refresh()}
              >
                <RotateCwIcon className={cn(crud.isValidating && "animate-spin")} />
              </Button>
              {allowCreate ? (
                <Button size="sm" onClick={() => setForm({ mode: "create" })}>
                  <PlusIcon data-icon="inline-start" />
                  Nuevo
                </Button>
              ) : null}
            </>
          }
        />
      )}

      {form ? (
        <EntityFormDialog
          key={form.mode === "edit" ? `edit-${getId(form.row)}` : "create"}
          open
          onOpenChange={(open) => {
            if (!open) setForm(null);
          }}
          title={form.mode === "create" ? `Nuevo ${singular}` : `Editar ${singular}`}
          description={
            form.mode === "create"
              ? createDescription
              : `Actualiza la información de "${getRowLabel(form.row)}".`
          }
          fields={fields}
          isEdit={form.mode === "edit"}
          initialValues={
            form.mode === "edit"
              ? formInitialValues
                ? formInitialValues(form.row)
                : (form.row as unknown as Record<string, unknown>)
              : undefined
          }
          submitLabel={form.mode === "create" ? "Crear" : "Guardar cambios"}
          onSubmit={async (payload) => {
            if (form.mode === "create") {
              await crud.create(payload);
            } else {
              await crud.update(getId(form.row), payload);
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
        title={
          confirm?.kind === "delete"
            ? `Eliminar ${singular}`
            : `Desactivar ${singular}`
        }
        description={
          confirm?.kind === "delete"
            ? `Se eliminará "${confirm ? getRowLabel(confirm.row) : ""}" de forma permanente. Esta acción no se puede deshacer.`
            : `"${confirm ? getRowLabel(confirm.row) : ""}" quedará inactivo y dejará de aparecer en los selectores, pero se conservará su historial.`
        }
        confirmLabel={confirm?.kind === "delete" ? "Eliminar" : "Desactivar"}
        destructive={confirm?.kind === "delete"}
        isPending={crud.isPending}
        onConfirm={async () => {
          if (!confirm) return;
          try {
            if (confirm.kind === "delete") {
              await crud.remove(getId(confirm.row));
            } else if (crud.deactivate) {
              await crud.deactivate(getId(confirm.row));
            }
            setConfirm(null);
          } catch {
            // Error already surfaced via toast.
          }
        }}
      />
    </div>
  );
}
