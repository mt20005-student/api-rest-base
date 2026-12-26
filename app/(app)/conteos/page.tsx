import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { ConteosView } from "@/components/conteos/conteos-view";

export const metadata: Metadata = {
  title: "Conteos físicos",
};

export default function ConteosPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Inventario"
        title="Conteos físicos"
        description="Compara la existencia del sistema con el conteo real en bodega y aplica los ajustes al kardex cuando corresponda."
      />
      <ConteosView />
    </div>
  );
}
