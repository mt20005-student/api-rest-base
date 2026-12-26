"use client";

import { useMemo, useState } from "react";
import { LayersIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { articulosApi, paquetesApi, queryKeys } from "@/lib/api/resources";
import type { Articulo } from "@/lib/api/types";
import { useApiMutation, useApiQuery } from "@/lib/hooks/use-api";
import { formatCurrency, formatQuantity, toDecimalString, toNumber } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/shared/error-state";

interface PaqueteDetallesSheetProps {
  paqueteId: number;
  onClose: () => void;
}

export function PaqueteDetallesSheet({ paqueteId, onClose }: PaqueteDetallesSheetProps) {
  const { run, isPending } = useApiMutation();
  const [articuloId, setArticuloId] = useState("");
  const [cantidad, setCantidad] = useState("1");
  const [formError, setFormError] = useState<string | null>(null);

  const detalleQuery = useApiQuery(`paquetes:detalle:${paqueteId}`, () => paquetesApi.get(paqueteId));
  const articulosQuery = useApiQuery(queryKeys.articulos, articulosApi.list);

  const articulos = useMemo(
    () => (articulosQuery.data ?? []).filter((articulo) => articulo.activo),
    [articulosQuery.data],
  );
  const articuloPorId = useMemo(() => {
    const map = new Map<number, Articulo>();
    for (const articulo of articulosQuery.data ?? []) map.set(articulo.id_articulo, articulo);
    return map;
  }, [articulosQuery.data]);

  const detalle = detalleQuery.data;

  const sumaEstimada = useMemo(() => {
    if (!detalle) return 0;
    return detalle.detalles.reduce((sum, item) => {
      const articulo = articuloPorId.get(item.articulo_id);
      return sum + toNumber(item.cantidad) * toNumber(articulo?.precio_venta);
    }, 0);
  }, [detalle, articuloPorId]);

  const handleAdd = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!articuloId) {
      setFormError("Selecciona un artículo para agregar.");
      return;
    }
    const cantidadNum = Number(cantidad);
    if (!Number.isFinite(cantidadNum) || cantidadNum <= 0) {
      setFormError("La cantidad debe ser mayor a cero.");
      return;
    }
    setFormError(null);
    try {
      await run(
        () =>
          paquetesApi.addDetalle(paqueteId, {
            articulo_id: Number(articuloId),
            cantidad: toDecimalString(cantidad, 3),
          }),
        { success: "Artículo agregado al paquete", invalidate: [queryKeys.paquetes] },
      );
      setArticuloId("");
      setCantidad("1");
    } catch {
      // toast already shown
    }
  };

  const handleRemove = async (detalleId: number) => {
    try {
      await run(() => paquetesApi.removeDetalle(paqueteId, detalleId), {
        success: "Artículo eliminado del paquete",
        invalidate: [queryKeys.paquetes],
      });
    } catch {
      // toast already shown
    }
  };

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader className="border-b border-border pb-4">
          <SheetTitle className="font-serif text-2xl font-medium tracking-tight">
            {detalle ? detalle.paquete.nombre : "Detalles del paquete"}
          </SheetTitle>
          <SheetDescription>
            {detalle
              ? `${detalle.paquete.codigo} · Precio del paquete: ${formatCurrency(detalle.paquete.precio_total)}`
              : "Contenido del paquete y artículos incluidos."}
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-6 px-4 pb-6">
          {detalleQuery.isLoading ? (
            <div className="flex flex-col gap-3">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : detalleQuery.error ? (
            <ErrorState
              title="No se pudo cargar el paquete"
              error={detalleQuery.error}
              onRetry={() => void detalleQuery.mutate()}
            />
          ) : detalle ? (
            <>
              <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-muted/30 p-4 text-sm">
                <div>
                  <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Precio total</p>
                  <p className="tabular mt-1 font-serif text-xl text-foreground">
                    {formatCurrency(detalle.paquete.precio_total)}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Suma de artículos</p>
                  <p className="tabular mt-1 font-serif text-xl text-foreground">
                    {formatCurrency(sumaEstimada)}
                  </p>
                </div>
                {detalle.paquete.descripcion ? (
                  <p className="col-span-2 text-sm leading-relaxed text-muted-foreground">
                    {detalle.paquete.descripcion}
                  </p>
                ) : null}
              </div>

              <section aria-label="Artículos incluidos" className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-foreground">Artículos incluidos</h3>
                  <Badge variant="secondary">{detalle.detalles.length} líneas</Badge>
                </div>

                {detalle.detalles.length === 0 ? (
                  <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border bg-muted/20 px-4 py-8 text-center">
                    <LayersIcon className="size-5 text-muted-foreground" aria-hidden />
                    <p className="text-sm text-muted-foreground">
                      Este paquete aún no tiene artículos. Agrega el primero abajo.
                    </p>
                  </div>
                ) : (
                  <ul className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
                    {detalle.detalles.map((item) => {
                      const articulo = articuloPorId.get(item.articulo_id);
                      const precio = toNumber(articulo?.precio_venta);
                      const subtotal = toNumber(item.cantidad) * precio;
                      return (
                        <li key={item.id_detalle_paquete} className="flex items-center justify-between gap-3 px-4 py-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-foreground">
                              {articulo?.nombre ?? `Artículo #${item.articulo_id}`}
                            </p>
                            <p className="tabular text-xs text-muted-foreground">
                              {formatQuantity(item.cantidad)}
                              {articulo ? ` × ${formatCurrency(articulo.precio_venta)}` : ""}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="tabular text-sm font-medium text-foreground">
                              {formatCurrency(subtotal)}
                            </span>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Quitar ${articulo?.nombre ?? "artículo"} del paquete`}
                              title="Quitar del paquete"
                              disabled={isPending}
                              className="text-muted-foreground hover:text-destructive"
                              onClick={() => void handleRemove(item.id_detalle_paquete)}
                            >
                              <Trash2Icon />
                            </Button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              <form onSubmit={handleAdd} className="flex flex-col gap-3 rounded-lg border border-border bg-muted/20 p-4">
                <h3 className="text-sm font-semibold text-foreground">Agregar artículo</h3>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                  <div className="flex flex-1 flex-col gap-1.5">
                    <label htmlFor="paquete-articulo" className="text-xs font-medium text-muted-foreground">
                      Artículo
                    </label>
                    <Select value={articuloId} onValueChange={setArticuloId}>
                      <SelectTrigger id="paquete-articulo" className="w-full">
                        <SelectValue placeholder="Seleccionar artículo…" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {articulos.map((articulo) => (
                            <SelectItem key={articulo.id_articulo} value={String(articulo.id_articulo)}>
                              {articulo.nombre} · {formatCurrency(articulo.precio_venta)}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex w-full flex-col gap-1.5 sm:w-28">
                    <label htmlFor="paquete-cantidad" className="text-xs font-medium text-muted-foreground">
                      Cantidad
                    </label>
                    <Input
                      id="paquete-cantidad"
                      type="number"
                      min="0.001"
                      step="0.001"
                      value={cantidad}
                      onChange={(event) => setCantidad(event.target.value)}
                    />
                  </div>
                  <Button type="submit" disabled={isPending}>
                    <PlusIcon data-icon="inline-start" />
                    Agregar
                  </Button>
                </div>
                {formError ? (
                  <p role="alert" className="text-sm text-destructive">
                    {formError}
                  </p>
                ) : null}
              </form>
            </>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
