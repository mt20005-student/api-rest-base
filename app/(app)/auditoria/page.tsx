import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { AuditoriaView } from "@/components/auditoria/auditoria-view";

export const metadata: Metadata = {
  title: "Auditoría",
};

export default function AuditoriaPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Configuración"
        title="Bitácora de auditoría"
        description="Registro cronológico de altas, cambios, anulaciones y eliminaciones sobre las tablas del sistema, con los datos anteriores y nuevos de cada evento."
      />
      <AuditoriaView />
    </div>
  );
}
