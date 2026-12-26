import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { ComprasView } from "@/components/compras/compras-view";

export const metadata: Metadata = {
  title: "Compras",
};

export default function ComprasPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Operación"
        title="Compras"
        description="Documentos de compra a proveedores. Cada compra incrementa el inventario y registra la entrada correspondiente en el kardex."
      />
      <ComprasView />
    </div>
  );
}
