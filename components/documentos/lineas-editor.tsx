"use client";

import { PlusIcon, Trash2Icon } from "lucide-react";
import type { Articulo } from "@/lib/api/types";
import { formatCurrency, formatQuantity, toNumber } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { LineaDocumento } from "@/lib/hooks/use-lineas-documento";

interface LineasEditorProps {
  lineas: LineaDocumento[];
  articulos: Articulo[];
  articuloPorId: Map<number, Articulo>;
  unidadAbrev: (unidadId: number) => string;
  precioLabel: string;
  precioPrefix?: string;
  total: number;
  mostrarDisponible?: boolean;
  onAdd: () => void;
  onRemove: (key: number) => void;
  onSelectArticulo: (key: number, articuloId: string) => void;
  onCantidad: (key: number, cantidad: string) => void;
  onPrecio: (key: number, precio: string) => void;
}

export function LineasEditor({
  lineas,
  articulos,
  articuloPorId,
  unidadAbrev,
  precioLabel,
  precioPrefix = "precio",
  total,
  mostrarDisponible = true,
  onAdd,
  onRemove,
  onSelectArticulo,
  onCantidad,
  onPrecio,
}: LineasEditorProps) {
  return (
    <section aria-label="Detalle de artículos" className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-foreground">Artículos del documento</h3>
          <p className="text-xs text-muted-foreground">
            El total se calcula automáticamente con la cantidad y el {precioPrefix} de cada línea.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={onAdd}>
          <PlusIcon data-icon="inline-start" />
          Agregar línea
        </Button>
      </div>

      <div className="flex flex-col gap-3">
        {lineas.map((linea, index) => {
          const articulo = linea.articuloId ? articuloPorId.get(Number(linea.articuloId)) : undefined;
          const cantidad = toNumber(linea.cantidad);
          const precio = toNumber(linea.precio);
          const subtotal = cantidad * precio;
          const excedeStock =
            mostrarDisponible && articulo ? cantidad > toNumber(articulo.existencia_actual) : false;

          return (
            <div
              key={linea.key}
              className="flex flex-col gap-3 rounded-lg border border-border bg-muted/20 p-3"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                <div className="sm:col-span-5">
                  <Field>
                    <FieldLabel htmlFor={`linea-art-${linea.key}`} className="text-xs">
                      Artículo {index + 1}
                    </FieldLabel>
                    <Select
                      value={linea.articuloId}
                      onValueChange={(value) => onSelectArticulo(linea.key, value)}
                    >
                      <SelectTrigger id={`linea-art-${linea.key}`} className="w-full">
                        <SelectValue placeholder="Seleccionar artículo…" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {articulos.map((item) => (
                            <SelectItem
                              key={item.id_articulo}
                              value={String(item.id_articulo)}
                              disabled={item.activo === false}
                            >
                              {item.nombre} · {formatCurrency(item.precio_venta)}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                </div>
                <div className="sm:col-span-2">
                  <Field>
                    <FieldLabel htmlFor={`linea-cant-${linea.key}`} className="text-xs">
                      Cantidad
                    </FieldLabel>
                    <Input
                      id={`linea-cant-${linea.key}`}
                      type="number"
                      min="0.001"
                      step="0.001"
                      inputMode="decimal"
                      value={linea.cantidad}
                      onChange={(event) => onCantidad(linea.key, event.target.value)}
                    />
                  </Field>
                </div>
                <div className="sm:col-span-3">
                  <Field>
                    <FieldLabel htmlFor={`linea-precio-${linea.key}`} className="text-xs">
                      {precioLabel}
                    </FieldLabel>
                    <Input
                      id={`linea-precio-${linea.key}`}
                      type="number"
                      min="0"
                      step="0.01"
                      inputMode="decimal"
                      value={linea.precio}
                      onChange={(event) => onPrecio(linea.key, event.target.value)}
                    />
                  </Field>
                </div>
                <div className="flex flex-col justify-end sm:col-span-2">
                  <p className="text-xs text-muted-foreground">Subtotal</p>
                  <p className="tabular text-sm font-medium text-foreground">
                    {formatCurrency(subtotal)}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
                  {articulo ? (
                    <span className={excedeStock ? "text-destructive" : undefined}>
                      Disponible:{" "}
                      <span className="tabular font-medium">
                        {formatQuantity(articulo.existencia_actual)} {unidadAbrev(articulo.unidad_medida_id)}
                      </span>
                      {excedeStock ? " · la cantidad supera la existencia" : ""}
                    </span>
                  ) : (
                    <span>Selecciona un artículo para ver su disponibilidad.</span>
                  )}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground hover:text-destructive"
                  disabled={lineas.length === 1}
                  onClick={() => onRemove(linea.key)}
                >
                  <Trash2Icon data-icon="inline-start" />
                  Quitar línea
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3">
        <span className="text-sm text-muted-foreground">Total calculado</span>
        <span className="tabular font-serif text-2xl text-foreground">{formatCurrency(total)}</span>
      </div>
    </section>
  );
}
