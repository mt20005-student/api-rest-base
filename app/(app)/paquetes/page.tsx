import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { PaquetesView } from "@/components/paquetes/paquetes-view";

export const metadata: Metadata = {
  title: "Paquetes",
};

export default function PaquetesPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Inventario"
        title="Paquetes"
        description="Combina ataúdes, urnas e insumos en paquetes con precio cerrado para agilizar la cotización de servicios funerarios."
      />
      <PaquetesView />
    </div>
  );
}
