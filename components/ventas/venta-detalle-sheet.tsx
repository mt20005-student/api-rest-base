"use client";

import { useMemo } from "react";
import { articulosApi, queryKeys, serviciosApi, ventasApi } from "@/lib/api/resources";
import { useApiQuery } from "@/lib/hooks/use-api";
import { formatCurrency, formatDate, formatQuantity } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ErrorState } from "@/components/shared/error-state";

interface VentaDetalleSheetProps {
  ventaId: number;
  onClose: () => void;
}

export function VentaDetalleSheet({ ventaId, onClose }: VentaDetalleSheetProps) {
  const detalleQuery = useApiQuery(`ventas:detalle:${ventaId}`, () => ventasApi.get(ventaId));
  const articulosQuery = useApiQuery(queryKeys.articulos, articulosApi.list);
  const serviciosQuery = useApiQuery(queryKeys.servicios, serviciosApi.list);

  const articuloPorId = useMemo(() => {
    const map = new Map((articulosQuery.data ?? []).map((a) => [a.id_articulo, a]));
    return map;
  }, [articulosQuery.data]);

  const detalle = detalleQuery.data;
  const servicio = detalle?.venta.servicio_id
    ? (serviciosQuery.data ?? []).find((s) => s.id_servicio_funerario === detalle.venta.servicio_id)
    : undefined;

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-2xl">
        <SheetHeader className="border-b border-border pb-4">
          <SheetTitle className="font-serif text-2xl font-medium tracking-tight">
            {detalle ? `Venta ${detalle.venta.numero_documento}` : "Detalle de venta"}
          </SheetTitle>
          <SheetDescription>
            {detalle
              ? `${formatDate(detalle.venta.fecha_venta)} · ${
                  detalle.venta.cliente_nombre ?? "Consumidor final"
                }`
              : "Artículos vendidos y totales del documento."}
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-5 px-4 pb-6">
          {detalleQuery.isLoading ? (
            <div className="flex flex-col gap-3">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-40 w-full" />
            </div>
          ) : detalleQuery.error ? (
            <ErrorState
              title="No se pudo cargar la venta"
              error={detalleQuery.error}
              onRetry={() => void detalleQuery.mutate()}
            />
          ) : detalle ? (
            <>
              <div className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-muted/30 p-4 sm:grid-cols-3">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Total</p>
                  <p className="tabular mt-1 font-serif text-2xl text-foreground">
                    {formatCurrency(detalle.venta.total_venta)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Cliente</p>
                  <p className="mt-1 text-sm font-medium text-foreground">
                    {detalle.venta.cliente_nombre ?? "Consumidor final"}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Servicio</p>
                  {servicio ? (
                    <div className="mt-1 flex flex-col gap-0.5">
                      <Badge variant="outline" className="w-fit font-mono text-[11px]">
                        {servicio.codigo_servicio}
                      </Badge>
                      <span className="text-xs text-muted-foreground">{servicio.nombre_fallecido}</span>
                    </div>
                  ) : (
                    <p className="mt-1 text-sm text-muted-foreground">Sin servicio asociado</p>
                  )}
                </div>
                {detalle.venta.observaciones ? (
                  <p className="text-sm leading-relaxed text-muted-foreground sm:col-span-3">
                    {detalle.venta.observaciones}
                  </p>
                ) : null}
              </div>

              <div className="overflow-x-auto rounded-lg border border-border bg-card">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                        Artículo
                      </TableHead>
                      <TableHead className="text-right text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                        Cantidad
                      </TableHead>
                      <TableHead className="text-right text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                        Precio unit.
                      </TableHead>
                      <TableHead className="text-right text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                        Subtotal
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {detalle.detalles.map((item) => {
                      const articulo = articuloPorId.get(item.articulo_id);
                      return (
                        <TableRow key={item.id_detalle_venta}>
                          <TableCell>
                            <p className="font-medium text-foreground">
                              {articulo?.nombre ?? `Artículo #${item.articulo_id}`}
                            </p>
                            <p className="font-mono text-xs text-muted-foreground">
                              {articulo?.codigo ?? ""}
                            </p>
                          </TableCell>
                          <TableCell className="tabular text-right text-sm">
                            {formatQuantity(item.cantidad)}
                          </TableCell>
                          <TableCell className="tabular text-right text-sm">
                            {formatCurrency(item.precio_unitario)}
                          </TableCell>
                          <TableCell className="tabular text-right text-sm font-medium text-foreground">
                            {formatCurrency(item.subtotal)}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3">
                <span className="text-sm text-muted-foreground">Total de la venta</span>
                <span className="tabular font-serif text-2xl text-foreground">
                  {formatCurrency(detalle.venta.total_venta)}
                </span>
              </div>
            </>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
