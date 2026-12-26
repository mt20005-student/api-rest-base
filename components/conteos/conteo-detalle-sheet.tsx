"use client";

import { useMemo, useState } from "react";
import { CircleCheckIcon, Wand2Icon } from "lucide-react";
import { conteosApi, queryKeys } from "@/lib/api/resources";
import type { VistaResumenExistencias } from "@/lib/api/types";
import { useApiMutation, useApiQuery } from "@/lib/hooks/use-api";
import { formatDate, formatQuantity, toNumber } from "@/lib/format";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ErrorState } from "@/components/shared/error-state";

interface ConteoDetalleSheetProps {
  conteoId: number;
  articulos: VistaResumenExistencias[];
  onClose: () => void;
}

export function ConteoDetalleSheet({ conteoId, articulos, onClose }: ConteoDetalleSheetProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const detalleQuery = useApiQuery(`conteos:detalle:${conteoId}`, () => conteosApi.get(conteoId));
  const { run, isPending } = useApiMutation();

  const articuloPorId = useMemo(() => {
    const map = new Map<number, VistaResumenExistencias>();
    for (const articulo of articulos) map.set(articulo.id_articulo, articulo);
    return map;
  }, [articulos]);

  const detalle = detalleQuery.data;
  const pendientes = detalle?.detalles.filter((item) => !item.ajuste_aplicado) ?? [];
  const tienePendientes = pendientes.length > 0;

  const handleAplicar = async () => {
    try {
      await run(() => conteosApi.aplicarAjustes(conteoId), {
        success: "Ajustes aplicados al inventario",
        invalidate: ["articulos", queryKeys.conteos, queryKeys.movimientos, queryKeys.bitacora],
      });
      setConfirmOpen(false);
    } catch {
      // toast already shown
    }
  };

  return (
    <>
      <Sheet
        open
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      >
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-2xl">
          <SheetHeader className="border-b border-border pb-4">
            <SheetTitle className="font-serif text-2xl font-medium tracking-tight">
              {detalle ? `Conteo físico #${detalle.conteo.id_conteo_fisico}` : "Detalle del conteo"}
            </SheetTitle>
            <SheetDescription>
              {detalle
                ? `${formatDate(detalle.conteo.fecha_conteo)} · ${
                    detalle.conteo.responsable ?? "Sin responsable"
                  }`
                : "Detalle de existencias contadas y ajustes."}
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
                title="No se pudo cargar el conteo"
                error={detalleQuery.error}
                onRetry={() => void detalleQuery.mutate()}
              />
            ) : detalle ? (
              <>
                {detalle.conteo.observaciones ? (
                  <p className="rounded-lg border border-border bg-muted/30 p-3 text-sm leading-relaxed text-muted-foreground">
                    {detalle.conteo.observaciones}
                  </p>
                ) : null}

                {tienePendientes ? (
                  <Alert>
                    <Wand2Icon />
                    <AlertTitle>Ajustes pendientes</AlertTitle>
                    <AlertDescription>
                      <p>
                        {pendientes.length} {pendientes.length === 1 ? "línea" : "líneas"} sin aplicar.
                        Al aplicar los ajustes, la existencia de cada artículo se igualará al conteo
                        físico y se generará un movimiento de ajuste en el kardex.
                      </p>
                      <Button size="sm" className="mt-2" onClick={() => setConfirmOpen(true)}>
                        <Wand2Icon data-icon="inline-start" />
                        Aplicar ajustes
                      </Button>
                    </AlertDescription>
                  </Alert>
                ) : (
                  <Alert>
                    <CircleCheckIcon />
                    <AlertTitle>Ajustes aplicados</AlertTitle>
                    <AlertDescription>
                      <p>Las existencias del inventario ya reflejan este conteo físico.</p>
                    </AlertDescription>
                  </Alert>
                )}

                <div className="overflow-x-auto rounded-lg border border-border bg-card">
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                          Artículo
                        </TableHead>
                        <TableHead className="text-right text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                          Sistema
                        </TableHead>
                        <TableHead className="text-right text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                          Contado
                        </TableHead>
                        <TableHead className="text-right text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                          Diferencia
                        </TableHead>
                        <TableHead className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                          Estado
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {detalle.detalles.map((item) => {
                        const articulo = articuloPorId.get(item.articulo_id);
                        const diferencia = toNumber(item.diferencia);
                        return (
                          <TableRow key={item.id_detalle_conteo_fisico}>
                            <TableCell>
                              <p className="font-medium text-foreground">
                                {articulo?.articulo ?? `Artículo #${item.articulo_id}`}
                              </p>
                              <p className="font-mono text-xs text-muted-foreground">
                                {articulo?.codigo ?? ""}
                              </p>
                              {item.motivo_diferencia ? (
                                <p className="mt-1 text-xs text-muted-foreground">
                                  {item.motivo_diferencia}
                                </p>
                              ) : null}
                            </TableCell>
                            <TableCell className="tabular text-right text-sm text-muted-foreground">
                              {formatQuantity(item.existencia_sistema)}
                            </TableCell>
                            <TableCell className="tabular text-right text-sm font-medium text-foreground">
                              {formatQuantity(item.conteo_fisico)}
                            </TableCell>
                            <TableCell
                              className={`tabular text-right text-sm font-medium ${
                                diferencia === 0
                                  ? "text-muted-foreground"
                                  : diferencia > 0
                                    ? "text-info"
                                    : "text-warning-foreground"
                              }`}
                            >
                              {diferencia > 0 ? "+" : ""}
                              {formatQuantity(diferencia)}
                            </TableCell>
                            <TableCell>
                              {item.ajuste_aplicado ? (
                                <Badge variant="success">Aplicado</Badge>
                              ) : (
                                <Badge variant="warning">Pendiente</Badge>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </>
            ) : null}
          </div>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Aplicar ajustes del conteo"
        description="Se actualizará la existencia de los artículos con diferencia y se registrará un movimiento de ajuste por conteo en el kardex. Esta acción no se puede deshacer."
        confirmLabel="Aplicar ajustes"
        destructive={false}
        isPending={isPending}
        onConfirm={handleAplicar}
      />
    </>
  );
}
