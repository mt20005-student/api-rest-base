"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  CircleAlertIcon,
  CircleCheckIcon,
  PackageIcon,
  ReceiptTextIcon,
  BookHeartIcon,
  ScrollTextIcon,
  TrendingUpIcon,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  bitacoraApi,
  catalogosApi,
  movimientosApi,
  queryKeys,
  serviciosApi,
  ventasApi,
} from "@/lib/api/resources";
import { useApiQuery } from "@/lib/hooks/use-api";
import {
  formatCurrency,
  formatDate,
  formatLongDate,
  formatQuantity,
  relativeTime,
  toNumber,
} from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/shared/page-header";
import { MetricStrip, type MetricItem } from "@/components/shared/metric-strip";
import { ErrorState } from "@/components/shared/error-state";
import { EstadoServicioBadge } from "@/components/shared/badges";
import { articulosApi } from "@/lib/api/resources";

const chartConfig = {
  valor: { label: "Valor en inventario", color: "var(--chart-1)" },
} satisfies ChartConfig;

const TABLA_LABEL: Record<string, string> = {
  articulos: "Artículo",
  ventas: "Venta",
  compras: "Compra",
  paquetes: "Paquete",
  proveedores: "Proveedor",
  servicios_funerarios: "Servicio funerario",
  conteos_fisicos: "Conteo físico",
  movimientos_inventario: "Movimiento",
  bitacora_auditoria: "Bitácora",
};

const ACCION_BADGE: Record<string, "success" | "info" | "destructive" | "warning" | "muted"> = {
  INSERTAR: "success",
  ACTUALIZAR: "info",
  ELIMINAR: "destructive",
  ANULAR: "warning",
};

export function PanelDashboard() {
  const [todayLabel, setTodayLabel] = useState("");

  useEffect(() => {
    setTodayLabel(formatLongDate(new Date()));
  }, []);

  const resumen = useApiQuery(queryKeys.articulosResumen, articulosApi.resumenExistencias);
  const alerts = useApiQuery(queryKeys.articulosAlertas, articulosApi.alertasStockBajo);
  const servicios = useApiQuery(queryKeys.servicios, serviciosApi.list);
  const ventas = useApiQuery(queryKeys.ventas, ventasApi.list);
  const movimientos = useApiQuery(queryKeys.movimientos, movimientosApi.list);
  const bitacora = useApiQuery(queryKeys.bitacora, () => bitacoraApi.list());
  const acciones = useApiQuery("catalogos:acciones_auditoria", catalogosApi.accionesAuditoria.list);
  const estados = useApiQuery("catalogos:estados_servicio", catalogosApi.estadosServicio.list);

  const resumenRows = useMemo(() => resumen.data ?? [], [resumen.data]);
  const mesActual = new Date().toISOString().slice(0, 7);

  const totalInventario = resumenRows.reduce(
    (sum, row) => sum + toNumber(row.valor_total_dolares),
    0,
  );
  const totalUnidades = resumenRows.reduce((sum, row) => sum + toNumber(row.existencia), 0);

  const ventasDelMes = useMemo(
    () =>
      (ventas.data ?? []).filter((venta) => venta.fecha_venta.startsWith(mesActual)),
    [ventas.data, mesActual],
  );
  const totalVentasMes = ventasDelMes.reduce(
    (sum, venta) => sum + toNumber(venta.total_venta),
    0,
  );

  const serviciosActivos = useMemo(() => {
    const estadoActivo = (estados.data ?? []).find((estado) => estado.codigo === "ACTIVO");
    return (servicios.data ?? []).filter((servicio) =>
      estadoActivo
        ? servicio.estado_servicio_id === estadoActivo.id_estado_servicio
        : servicio.estado_servicio_id === 1,
    );
  }, [servicios.data, estados.data]);

  const alertas = alerts.data ?? [];

  const valorPorCategoria = useMemo(() => {
    const grouped = new Map<string, number>();
    for (const row of resumenRows) {
      grouped.set(
        row.categoria,
        (grouped.get(row.categoria) ?? 0) + toNumber(row.valor_total_dolares),
      );
    }
    return Array.from(grouped.entries())
      .map(([categoria, valor]) => ({ categoria, valor: Math.round(valor * 100) / 100 }))
      .sort((a, b) => b.valor - a.valor);
  }, [resumenRows]);

  const serviciosRecientes = useMemo(
    () =>
      [...(servicios.data ?? [])]
        .sort((a, b) => b.id_servicio_funerario - a.id_servicio_funerario)
        .slice(0, 5),
    [servicios.data],
  );

  const estadoPorId = useMemo(() => {
    const map = new Map<number, { codigo: string; nombre: string }>();
    for (const estado of estados.data ?? []) {
      map.set(estado.id_estado_servicio, { codigo: estado.codigo, nombre: estado.nombre });
    }
    return map;
  }, [estados.data]);

  const accionPorId = useMemo(() => {
    const map = new Map<number, { codigo: string; nombre: string }>();
    for (const accion of acciones.data ?? []) {
      map.set(accion.id_accion_auditoria, { codigo: accion.codigo, nombre: accion.nombre });
    }
    return map;
  }, [acciones.data]);

  const actividad = useMemo(() => (bitacora.data ?? []).slice(0, 6), [bitacora.data]);
  const ultimosMovimientos = useMemo(() => (movimientos.data ?? []).slice(0, 4), [movimientos.data]);
  const articuloPorId = useMemo(() => {
    const map = new Map<number, string>();
    for (const row of resumenRows) map.set(row.id_articulo, row.articulo);
    return map;
  }, [resumenRows]);

  const isInitialLoading =
    resumen.isLoading && servicios.isLoading && ventas.isLoading && alerts.isLoading;

  const metrics: MetricItem[] = [
    {
      label: "Valor del inventario",
      value: formatCurrency(totalInventario),
      hint: `${resumenRows.length} artículos activos · ${formatQuantity(totalUnidades)} unidades`,
      icon: PackageIcon,
      tone: "brass",
    },
    {
      label: "Ventas del mes",
      value: formatCurrency(totalVentasMes),
      hint: `${ventasDelMes.length} ${ventasDelMes.length === 1 ? "documento emitido" : "documentos emitidos"}`,
      icon: TrendingUpIcon,
      tone: "success",
    },
    {
      label: "Servicios en curso",
      value: String(serviciosActivos.length),
      hint: `${servicios.data?.length ?? 0} servicios registrados en total`,
      icon: BookHeartIcon,
      tone: "default",
    },
    {
      label: "Alertas de stock",
      value: String(alertas.length),
      hint:
        alertas.length > 0
          ? "Artículos en o por debajo del mínimo"
          : "Todos los artículos sobre el mínimo",
      icon: CircleAlertIcon,
      tone: alertas.length > 0 ? "warning" : "success",
    },
  ];

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow={todayLabel || "Resumen operativo"}
        title="Panel general"
        description="Una lectura rápida del inventario, los servicios funerarios y las ventas de la casa."
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href="/articulos">
                <PackageIcon data-icon="inline-start" />
                Inventario
              </Link>
            </Button>
            <Button asChild>
              <Link href="/ventas">
                <ReceiptTextIcon data-icon="inline-start" />
                Registrar venta
              </Link>
            </Button>
          </>
        }
      />

      {resumen.error ? (
        <ErrorState
          error={resumen.error}
          title="No se pudo cargar el inventario"
          onRetry={() => {
            void resumen.mutate();
            void alerts.mutate();
          }}
        />
      ) : null}

      {isInitialLoading ? (
        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="flex flex-col gap-3 bg-card p-5">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-8 w-36" />
              <Skeleton className="h-3 w-40" />
            </div>
          ))}
        </div>
      ) : (
        <MetricStrip items={metrics} />
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader>
            <CardTitle className="font-serif text-xl font-medium">
              Valor del inventario por categoría
            </CardTitle>
            <CardDescription>
              Existencias valorizadas al costo unitario actual, según el resumen de existencias del API.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {resumen.isLoading ? (
              <Skeleton className="h-[260px] w-full" />
            ) : valorPorCategoria.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted-foreground">
                No hay artículos activos para graficar.
              </p>
            ) : (
              <ChartContainer config={chartConfig} className="h-[260px] w-full">
                <BarChart
                  data={valorPorCategoria}
                  layout="vertical"
                  margin={{ top: 4, right: 16, bottom: 4, left: 4 }}
                >
                  <CartesianGrid horizontal={false} stroke="var(--border)" />
                  <XAxis
                    type="number"
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value: number) =>
                      new Intl.NumberFormat("es-SV", {
                        style: "currency",
                        currency: "USD",
                        notation: "compact",
                        maximumFractionDigits: 1,
                      }).format(value)
                    }
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis
                    type="category"
                    dataKey="categoria"
                    width={118}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 12 }}
                  />
                  <ChartTooltip
                    cursor={{ fill: "var(--muted)" }}
                    content={
                      <ChartTooltipContent
                        formatter={(value) => formatCurrency(Number(value))}
                      />
                    }
                  />
                  <Bar
                    dataKey="valor"
                    fill="var(--color-valor)"
                    radius={[0, 4, 4, 0]}
                    barSize={20}
                  />
                </BarChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-4" id="alertas">
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1.5">
                <CardTitle className="font-serif text-xl font-medium">
                  Alertas de stock
                </CardTitle>
                <CardDescription>
                  Artículos con existencia igual o inferior al mínimo.
                </CardDescription>
              </div>
              <Badge variant={alertas.length > 0 ? "warning" : "success"}>
                {alertas.length}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            {alerts.isLoading ? (
              <div className="flex flex-col gap-3">
                {Array.from({ length: 3 }).map((_, index) => (
                  <Skeleton key={index} className="h-14 w-full" />
                ))}
              </div>
            ) : alerts.error ? (
              <ErrorState error={alerts.error} onRetry={() => void alerts.mutate()} />
            ) : alertas.length === 0 ? (
              <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border bg-muted/25 px-4 py-8 text-center">
                <CircleCheckIcon className="size-6 text-success" aria-hidden />
                <p className="text-sm font-medium text-foreground">Inventario saludable</p>
                <p className="text-xs text-muted-foreground">
                  Ningún artículo está por debajo de su stock mínimo.
                </p>
              </div>
            ) : (
              <ul className="flex flex-col divide-y divide-border">
                {alertas.slice(0, 5).map((item) => (
                  <li key={item.id_articulo} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {item.articulo}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {item.codigo} · {item.categoria}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="tabular text-sm font-medium text-warning">
                        {formatQuantity(item.existencia)}{" "}
                        <span className="text-xs font-normal text-muted-foreground">
                          / {formatQuantity(item.stock_minimo)} {item.unidad_abrev}
                        </span>
                      </p>
                      <p className="text-[11px] text-muted-foreground">Existencia / mínimo</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7 lg:self-start">
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1.5">
                <CardTitle className="font-serif text-xl font-medium">
                  Servicios funerarios recientes
                </CardTitle>
                <CardDescription>
                  Últimos servicios registrados y su estado en el flujo de atención.
                </CardDescription>
              </div>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/servicios">
                  Ver todos
                  <ArrowRightIcon data-icon="inline-end" />
                </Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {servicios.isLoading ? (
              <div className="flex flex-col gap-3">
                {Array.from({ length: 4 }).map((_, index) => (
                  <Skeleton key={index} className="h-14 w-full" />
                ))}
              </div>
            ) : servicios.error ? (
              <ErrorState error={servicios.error} onRetry={() => void servicios.mutate()} />
            ) : serviciosRecientes.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Aún no hay servicios funerarios registrados.
              </p>
            ) : (
              <ul className="flex flex-col divide-y divide-border">
                {serviciosRecientes.map((servicio) => {
                  const estado = estadoPorId.get(servicio.estado_servicio_id);
                  return (
                    <li
                      key={servicio.id_servicio_funerario}
                      className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {servicio.nombre_fallecido}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {servicio.codigo_servicio} · Responsable: {servicio.nombre_responsable}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className="tabular hidden text-xs text-muted-foreground sm:inline">
                          {formatDate(servicio.fecha_fallecimiento)}
                        </span>
                        <EstadoServicioBadge
                          codigo={estado?.codigo}
                          nombre={estado?.nombre ?? "Sin estado"}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-1.5">
                  <CardTitle className="font-serif text-xl font-medium">
                    Actividad reciente
                  </CardTitle>
                  <CardDescription>Últimos eventos registrados en la bitácora.</CardDescription>
                </div>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/auditoria">
                    Auditoría
                    <ArrowRightIcon data-icon="inline-end" />
                  </Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {bitacora.isLoading ? (
                <div className="flex flex-col gap-3">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <Skeleton key={index} className="h-10 w-full" />
                  ))}
                </div>
              ) : bitacora.error ? (
                <ErrorState error={bitacora.error} onRetry={() => void bitacora.mutate()} />
              ) : actividad.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-6 text-center">
                  <ScrollTextIcon className="size-5 text-muted-foreground" aria-hidden />
                  <p className="text-sm text-muted-foreground">Sin actividad registrada.</p>
                </div>
              ) : (
                <ul className="flex flex-col gap-3">
                  {actividad.map((evento) => {
                    const accion = accionPorId.get(evento.accion_auditoria_id);
                    const badgeVariant = accion?.codigo
                      ? (ACCION_BADGE[accion.codigo] ?? "muted")
                      : "muted";
                    return (
                      <li key={evento.id_bitacora_auditoria} className="flex items-start gap-3">
                        <Badge variant={badgeVariant} className="mt-0.5">
                          {accion?.nombre ?? "Acción"}
                        </Badge>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-foreground">
                            {TABLA_LABEL[evento.tabla_afectada] ?? evento.tabla_afectada}{" "}
                            <span className="text-muted-foreground">#{evento.registro_id}</span>
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {evento.usuario_nombre ?? "Sistema"} · {relativeTime(evento.ocurrido_en)}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-1.5">
                  <CardTitle className="font-serif text-xl font-medium">
                    Últimos movimientos
                  </CardTitle>
                  <CardDescription>Entradas y salidas de inventario.</CardDescription>
                </div>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/movimientos">
                    Kardex
                    <ArrowRightIcon data-icon="inline-end" />
                  </Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {movimientos.isLoading ? (
                <div className="flex flex-col gap-3">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <Skeleton key={index} className="h-10 w-full" />
                  ))}
                </div>
              ) : movimientos.error ? (
                <ErrorState error={movimientos.error} onRetry={() => void movimientos.mutate()} />
              ) : ultimosMovimientos.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  Sin movimientos de inventario.
                </p>
              ) : (
                <ul className="flex flex-col divide-y divide-border">
                  {ultimosMovimientos.map((mov) => {
                    const entrada = toNumber(mov.cantidad_entrada);
                    const salida = toNumber(mov.cantidad_salida);
                    return (
                      <li key={mov.id_movimiento_inventario} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                        <div className="min-w-0">
                          <p className="truncate text-sm text-foreground">
                            {articuloPorId.get(mov.articulo_id) ?? `Artículo #${mov.articulo_id}`}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatDate(mov.fecha_movimiento)}
                            {mov.notas ? ` · ${mov.notas}` : ""}
                          </p>
                        </div>
                        <span
                          className={`tabular shrink-0 text-sm font-medium ${
                            entrada > 0 ? "text-success" : "text-warning-foreground"
                          }`}
                        >
                          {entrada > 0 ? "+" : "−"}
                          {formatQuantity(entrada > 0 ? entrada : salida)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
