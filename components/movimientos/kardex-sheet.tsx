"use client";

import { useMemo } from "react";
import { movimientosApi } from "@/lib/api/resources";
import type { TipoMovimiento, VistaResumenExistencias } from "@/lib/api/types";
import { useApiQuery } from "@/lib/hooks/use-api";
import { formatDate, formatQuantity, toNumber } from "@/lib/format";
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
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { MovimientoBadge } from "@/components/shared/badges";

interface KardexSheetProps {
  articuloId: number;
  articulo?: VistaResumenExistencias;
  tipos: TipoMovimiento[];
  onClose: () => void;
}

export function KardexSheet({ articuloId, articulo, tipos, onClose }: KardexSheetProps) {
  const kardexQuery = useApiQuery(`movimientos:articulo:${articuloId}`, () =>
    movimientosApi.kardex(articuloId),
  );

  const movimientos = useMemo(() => kardexQuery.data ?? [], [kardexQuery.data]);

  const tipoPorId = useMemo(() => {
    const map = new Map<number, TipoMovimiento>();
    for (const tipo of tipos) map.set(tipo.id_tipo_movimiento, tipo);
    return map;
  }, [tipos]);

  const totalEntradas = movimientos.reduce((sum, mov) => sum + toNumber(mov.cantidad_entrada), 0);
  const totalSalidas = movimientos.reduce((sum, mov) => sum + toNumber(mov.cantidad_salida), 0);
  const saldoActual = movimientos.length > 0 ? movimientos[0].saldo_posterior : articulo?.existencia;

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
            {articulo ? `Kardex · ${articulo.articulo}` : "Kardex del artículo"}
          </SheetTitle>
          <SheetDescription>
            {articulo
              ? `${articulo.codigo} · ${articulo.categoria} · Saldo actual: ${formatQuantity(
                  articulo.existencia,
                )} ${articulo.unidad_abrev}`
              : "Historial de entradas y salidas del artículo."}
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-5 px-4 pb-6">
          {kardexQuery.isLoading ? (
            <div className="flex flex-col gap-3">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-40 w-full" />
            </div>
          ) : kardexQuery.error ? (
            <ErrorState
              title="No se pudo cargar el kardex"
              error={kardexQuery.error}
              onRetry={() => void kardexQuery.mutate()}
            />
          ) : (
            <>
              <div className="grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-border bg-border">
                <div className="bg-card p-3">
                  <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Saldo actual</p>
                  <p className="tabular mt-1 font-serif text-2xl text-foreground">
                    {formatQuantity(saldoActual)}
                  </p>
                </div>
                <div className="bg-card p-3">
                  <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Entradas</p>
                  <p className="tabular mt-1 font-serif text-2xl text-success">
                    +{formatQuantity(totalEntradas)}
                  </p>
                </div>
                <div className="bg-card p-3">
                  <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Salidas</p>
                  <p className="tabular mt-1 font-serif text-2xl text-warning-foreground">
                    −{formatQuantity(totalSalidas)}
                  </p>
                </div>
              </div>

              {movimientos.length === 0 ? (
                <EmptyState
                  title="Sin movimientos registrados"
                  description="Este artículo todavía no tiene entradas ni salidas en el kardex."
                />
              ) : (
                <div className="overflow-x-auto rounded-lg border border-border bg-card">
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                          Fecha
                        </TableHead>
                        <TableHead className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                          Movimiento
                        </TableHead>
                        <TableHead className="text-right text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                          Entrada
                        </TableHead>
                        <TableHead className="text-right text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                          Salida
                        </TableHead>
                        <TableHead className="text-right text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                          Saldo
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {movimientos.map((mov) => {
                        const tipo = tipoPorId.get(mov.tipo_movimiento_id);
                        return (
                          <TableRow key={mov.id_movimiento_inventario}>
                            <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                              {formatDate(mov.fecha_movimiento)}
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-col gap-1">
                                <span className="text-sm font-medium text-foreground">
                                  {tipo?.nombre ?? `Tipo #${mov.tipo_movimiento_id}`}
                                </span>
                                <div className="flex items-center gap-2">
                                  <MovimientoBadge naturaleza={tipo?.naturaleza} />
                                  {mov.notas ? (
                                    <span className="line-clamp-2 text-xs text-muted-foreground">
                                      {mov.notas}
                                    </span>
                                  ) : null}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="tabular text-right text-sm text-success">
                              {toNumber(mov.cantidad_entrada) > 0
                                ? `+${formatQuantity(mov.cantidad_entrada)}`
                                : "—"}
                            </TableCell>
                            <TableCell className="tabular text-right text-sm text-warning-foreground">
                              {toNumber(mov.cantidad_salida) > 0
                                ? `−${formatQuantity(mov.cantidad_salida)}`
                                : "—"}
                            </TableCell>
                            <TableCell className="tabular text-right text-sm font-medium text-foreground">
                              {formatQuantity(mov.saldo_posterior)}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
