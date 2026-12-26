"use client";

import { useMemo } from "react";
import { articulosApi, comprasApi, proveedoresApi, queryKeys } from "@/lib/api/resources";
import { useApiQuery } from "@/lib/hooks/use-api";
import { formatCurrency, formatDate, formatQuantity } from "@/lib/format";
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

interface CompraDetalleSheetProps {
  compraId: number;
  onClose: () => void;
}

export function CompraDetalleSheet({ compraId, onClose }: CompraDetalleSheetProps) {
  const detalleQuery = useApiQuery(`compras:detalle:${compraId}`, () => comprasApi.get(compraId));
  const articulosQuery = useApiQuery(queryKeys.articulos, articulosApi.list);
  const proveedoresQuery = useApiQuery(queryKeys.proveedores, proveedoresApi.list);

  const articuloPorId = useMemo(
    () => new Map((articulosQuery.data ?? []).map((a) => [a.id_articulo, a])),
    [articulosQuery.data],
  );

  const detalle = detalleQuery.data;
  const proveedor = detalle
    ? (proveedoresQuery.data ?? []).find((p) => p.id_proveedor === detalle.compra.proveedor_id)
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
            {detalle ? `Compra ${detalle.compra.numero_documento}` : "Detalle de compra"}
          </SheetTitle>
          <SheetDescription>
            {detalle
              ? `${formatDate(detalle.compra.fecha_compra)} · ${
                  proveedor?.nombre ?? `Proveedor #${detalle.compra.proveedor_id}`
                }`
              : "Artículos recibidos y totales del documento."}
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
              title="No se pudo cargar la compra"
              error={detalleQuery.error}
              onRetry={() => void detalleQuery.mutate()}
            />
          ) : detalle ? (
            <>
              <div className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-muted/30 p-4 sm:grid-cols-3">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Total</p>
                  <p className="tabular mt-1 font-serif text-2xl text-foreground">
                    {formatCurrency(detalle.compra.total_compra)}
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Proveedor</p>
                  <p className="mt-1 text-sm font-medium text-foreground">
                    {proveedor?.nombre ?? `Proveedor #${detalle.compra.proveedor_id}`}
                  </p>
                  {proveedor ? (
                    <p className="font-mono text-xs text-muted-foreground">NRC {proveedor.nrc}</p>
                  ) : null}
                </div>
                {detalle.compra.observaciones ? (
                  <p className="text-sm leading-relaxed text-muted-foreground sm:col-span-3">
                    {detalle.compra.observaciones}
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
                        Costo unit.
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
                        <TableRow key={item.id_detalle_compra}>
                          <TableCell>
                            <p className="font-medium text-foreground">
                              {articulo?.nombre ?? `Artículo #${item.articulo_id}`}
                            </p>
                            <p className="font-mono text-xs text-muted-foreground">
                              {articulo?.codigo ?? ""}
                            </p>
                            {item.notas ? (
                              <p className="mt-1 text-xs text-muted-foreground">{item.notas}</p>
                            ) : null}
                          </TableCell>
                          <TableCell className="tabular text-right text-sm">
                            {formatQuantity(item.cantidad)}
                          </TableCell>
                          <TableCell className="tabular text-right text-sm">
                            {formatCurrency(item.costo_unitario)}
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
                <span className="text-sm text-muted-foreground">Total de la compra</span>
                <span className="tabular font-serif text-2xl text-foreground">
                  {formatCurrency(detalle.compra.total_compra)}
                </span>
              </div>
            </>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
