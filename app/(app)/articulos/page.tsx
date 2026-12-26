import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { ArticulosView } from "@/components/articulos/articulos-view";

export const metadata: Metadata = {
  title: "Artículos",
};

export default function ArticulosPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Inventario"
        title="Artículos"
        description="Catálogo de ataúdes, urnas, insumos y equipos retornables, con su costo, precio de venta, existencias y alertas de stock mínimo."
      />
      <ArticulosView />
    </div>
  );
}
