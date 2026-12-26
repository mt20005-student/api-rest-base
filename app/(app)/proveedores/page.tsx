import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { ProveedoresView } from "@/components/proveedores/proveedores-view";

export const metadata: Metadata = {
  title: "Proveedores",
};

export default function ProveedoresPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Directorio"
        title="Proveedores"
        description="Directorio de proveedores de ataúdes, urnas, insumos y equipos de velación que abastecen la casa."
      />
      <ProveedoresView />
    </div>
  );
}
