import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { MovimientosView } from "@/components/movimientos/movimientos-view";

export const metadata: Metadata = {
  title: "Kardex",
};

export default function MovimientosPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Inventario"
        title="Kardex de inventario"
        description="Historial de entradas, salidas y ajustes con saldo posterior por artículo. Consulta el kardex individual desde cualquier movimiento."
      />
      <MovimientosView />
    </div>
  );
}
