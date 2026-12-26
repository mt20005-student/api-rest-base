"use client";

import { useMemo, useState } from "react";
import {
  articulosApi,
  catalogosApi,
  comprasApi,
  proveedoresApi,
  queryKeys,
} from "@/lib/api/resources";
import type { NuevaCompraInput } from "@/lib/api/types";
import { useApiMutation, useApiQuery } from "@/lib/hooks/use-api";
import { useLineasDocumento } from "@/lib/hooks/use-lineas-documento";
import { toDecimalString, todayIso } from "@/lib/format";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { LineasEditor } from "@/components/documentos/lineas-editor";

interface NuevaCompraDialogProps {
  onClose: () => void;
  onCreated: (compraId: number) => void;
}

export function NuevaCompraDialog({ onClose, onCreated }: NuevaCompraDialogProps) {
  const tiposQuery = useApiQuery("catalogos:tipos_documento", catalogosApi.tiposDocumento.list);
  const proveedoresQuery = useApiQuery(queryKeys.proveedores, proveedoresApi.list);
  const articulosQuery = useApiQuery(queryKeys.articulos, articulosApi.list);
  const unidadesQuery = useApiQuery("catalogos:unidades_medida", catalogosApi.unidadesMedida.list);
  const { run } = useApiMutation();

  const tipos = useMemo(
    () => (tiposQuery.data ?? []).filter((tipo) => tipo.activo && tipo.aplica_compras),
    [tiposQuery.data],
  );
  const proveedores = useMemo(
    () => (proveedoresQuery.data ?? []).filter((proveedor) => proveedor.activo),
    [proveedoresQuery.data],
  );
  const articulos = useMemo(
    () => (articulosQuery.data ?? []).filter((articulo) => articulo.activo),
    [articulosQuery.data],
  );
  const unidades = useMemo(() => unidadesQuery.data ?? [], [unidadesQuery.data]);

  const lineas = useLineasDocumento(articulos, "costo_unitario");

  const [tipoDocumentoId, setTipoDocumentoId] = useState("");
  const [numeroDocumento, setNumeroDocumento] = useState("");
  const [fechaCompra, setFechaCompra] = useState(todayIso());
  const [proveedorId, setProveedorId] = useState("");
  const [observaciones, setObservaciones] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const defaultTipo = tipos.find((tipo) => tipo.codigo === "CCF") ?? tipos[0];
  const tipoValue = tipoDocumentoId || (defaultTipo ? String(defaultTipo.id_tipo_documento) : "");

  const unidadAbrev = (unidadId: number) =>
    unidades.find((unidad) => unidad.id_unidad_medida === unidadId)?.abreviatura ?? "—";

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!tipoValue) {
      setFormError("Selecciona el tipo de documento.");
      return;
    }
    if (!numeroDocumento.trim()) {
      setFormError("El número de documento es obligatorio.");
      return;
    }
    if (!fechaCompra) {
      setFormError("La fecha de compra es obligatoria.");
      return;
    }
    if (!proveedorId) {
      setFormError("Selecciona el proveedor de la compra.");
      return;
    }
    const lineError = lineas.validate();
    if (lineError) {
      setFormError(lineError);
      return;
    }
    setFormError(null);

    const payload: NuevaCompraInput = {
      tipo_documento_id: Number(tipoValue),
      numero_documento: numeroDocumento.trim(),
      fecha_compra: fechaCompra,
      proveedor_id: Number(proveedorId),
      observaciones: observaciones.trim() || null,
      total_compra: toDecimalString(lineas.total, 2),
      detalles: lineas.toDetalles().map((detalle) => ({
        articulo_id: detalle.articulo_id,
        unidad_medida_id: detalle.unidad_medida_id,
        cantidad: detalle.cantidad,
        costo_unitario: detalle.precio,
        notas: null,
      })),
    };

    setSubmitting(true);
    try {
      const creada = await run(() => comprasApi.create(payload), {
        success: "Compra registrada y stock actualizado",
        invalidate: ["articulos", queryKeys.compras, queryKeys.movimientos, queryKeys.bitacora],
      });
      onCreated(creada.compra.id_compra);
      onClose();
    } catch {
      // El error del API se muestra con toast; el diálogo sigue abierto.
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl font-medium tracking-tight">
            Nueva compra
          </DialogTitle>
          <DialogDescription>
            Registra el documento del proveedor y los artículos recibidos. Al guardar se incrementa el inventario y se crea la entrada en el kardex.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
          <FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="compra-tipo-doc">
                Tipo de documento <span className="text-destructive">*</span>
              </FieldLabel>
              <Select value={tipoValue} onValueChange={setTipoDocumentoId}>
                <SelectTrigger id="compra-tipo-doc" className="w-full">
                  <SelectValue placeholder="Selecciona un documento" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {tipos.map((tipo) => (
                      <SelectItem key={tipo.id_tipo_documento} value={String(tipo.id_tipo_documento)}>
                        {tipo.nombre}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="compra-numero">
                Número de documento <span className="text-destructive">*</span>
              </FieldLabel>
              <Input
                id="compra-numero"
                value={numeroDocumento}
                onChange={(event) => setNumeroDocumento(event.target.value)}
                placeholder="CCF-1043"
                aria-required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="compra-fecha">
                Fecha de compra <span className="text-destructive">*</span>
              </FieldLabel>
              <Input
                id="compra-fecha"
                type="date"
                value={fechaCompra}
                max={todayIso()}
                onChange={(event) => setFechaCompra(event.target.value)}
                aria-required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="compra-proveedor">
                Proveedor <span className="text-destructive">*</span>
              </FieldLabel>
              <Select value={proveedorId} onValueChange={setProveedorId}>
                <SelectTrigger id="compra-proveedor" className="w-full">
                  <SelectValue placeholder="Selecciona un proveedor" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {proveedores.map((proveedor) => (
                      <SelectItem key={proveedor.id_proveedor} value={String(proveedor.id_proveedor)}>
                        {proveedor.nombre}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field className="sm:col-span-2">
              <FieldLabel htmlFor="compra-observaciones">Observaciones</FieldLabel>
              <Textarea
                id="compra-observaciones"
                value={observaciones}
                onChange={(event) => setObservaciones(event.target.value)}
                placeholder="Condiciones de entrega, factura física, bodega de destino…"
                rows={2}
              />
            </Field>
          </FieldGroup>

          <LineasEditor
            lineas={lineas.lineas}
            articulos={articulos}
            articuloPorId={lineas.articuloPorId}
            unidadAbrev={unidadAbrev}
            precioLabel="Costo unitario (USD)"
            precioPrefix="costo"
            total={lineas.total}
            mostrarDisponible={false}
            onAdd={lineas.addLinea}
            onRemove={lineas.removeLinea}
            onSelectArticulo={lineas.selectArticulo}
            onCantidad={lineas.setCantidad}
            onPrecio={lineas.setPrecio}
          />

          {formError ? (
            <p role="alert" className="text-sm text-destructive">
              {formError}
            </p>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
              Cancelar
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? <Spinner data-icon="inline-start" /> : null}
              Registrar compra
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
