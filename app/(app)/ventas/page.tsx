import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { VentasView } from "@/components/ventas/ventas-view";

export const metadata: Metadata = {
  title: "Ventas",
};

export default function VentasPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Operación"
        title="Ventas"
        description="Documentos de venta de artículos y paquetes. Cada venta descuenta el inventario y registra la salida correspondiente en el kardex."
      />
      <VentasView />
    </div>
  );
}
