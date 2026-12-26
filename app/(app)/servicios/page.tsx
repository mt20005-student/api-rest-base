import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { ServiciosView } from "@/components/servicios/servicios-view";

export const metadata: Metadata = {
  title: "Servicios funerarios",
};

export default function ServiciosPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Operación"
        title="Servicios funerarios"
        description="Expediente de cada servicio: fallecido, responsable, velación, destino final y avance en el flujo de atención."
      />
      <ServiciosView />
    </div>
  );
}
