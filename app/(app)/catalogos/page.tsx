import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { CatalogosView } from "@/components/catalogos/catalogos-view";

export const metadata: Metadata = {
  title: "Catálogos",
};

export default function CatalogosPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Configuración"
        title="Catálogos maestros"
        description="Tipos de proveedor, categorías, unidades de medida, documentos, estados de servicio, tipos de movimiento y acciones de auditoría que alimentan todo el sistema."
      />
      <CatalogosView />
    </div>
  );
}
