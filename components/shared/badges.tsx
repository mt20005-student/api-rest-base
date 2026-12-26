import { Badge } from "@/components/ui/badge";
import { toNumber } from "@/lib/format";

export function ActiveBadge({ activo }: { activo: boolean }) {
  return activo ? (
    <Badge variant="success">Activo</Badge>
  ) : (
    <Badge variant="muted">Inactivo</Badge>
  );
}

export function StockBadge({
  existencia,
  minimo,
}: {
  existencia: string | number;
  minimo: string | number;
}) {
  const actual = toNumber(existencia);
  const minimoNum = toNumber(minimo);

  if (actual <= 0) return <Badge variant="destructive">Sin stock</Badge>;
  if (actual <= minimoNum) return <Badge variant="warning">Stock bajo</Badge>;
  return <Badge variant="success">Disponible</Badge>;
}

const ESTADO_TONO: Record<string, "success" | "brass" | "muted" | "destructive" | "info"> = {
  ACTIVO: "success",
  COMPLETADO: "brass",
  CANCELADO: "destructive",
};

export function EstadoServicioBadge({
  codigo,
  nombre,
}: {
  codigo?: string | null;
  nombre: string;
}) {
  const variant = codigo ? (ESTADO_TONO[codigo] ?? "info") : "info";
  return <Badge variant={variant}>{nombre}</Badge>;
}

export function MovimientoBadge({ naturaleza }: { naturaleza?: string }) {
  if (naturaleza === "ENTRADA") return <Badge variant="success">Entrada</Badge>;
  if (naturaleza === "SALIDA") return <Badge variant="warning">Salida</Badge>;
  return <Badge variant="info">Mixto</Badge>;
}
