"use client";

import { useMemo, useState } from "react";
import { articulosApi, catalogosApi, queryKeys, serviciosApi, ventasApi } from "@/lib/api/resources";
import type { NuevaVentaInput } from "@/lib/api/types";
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

interface NuevaVentaDialogProps {
  onClose: () => void;
  onCreated: (ventaId: number) => void;
}

export function NuevaVentaDialog({ onClose, onCreated }: NuevaVentaDialogProps) {
  const tiposQuery = useApiQuery("catalogos:tipos_documento", catalogosApi.tiposDocumento.list);
  const serviciosQuery = useApiQuery(queryKeys.servicios, serviciosApi.list);
  const articulosQuery = useApiQuery(queryKeys.articulos, articulosApi.list);
  const unidadesQuery = useApiQuery("catalogos:unidades_medida", catalogosApi.unidadesMedida.list);
  const { run } = useApiMutation();

  const tipos = useMemo(
    () => (tiposQuery.data ?? []).filter((tipo) => tipo.activo && tipo.aplica_ventas),
    [tiposQuery.data],
  );
  const servicios = useMemo(
    () =>
      [...(serviciosQuery.data ?? [])].sort(
        (a, b) => b.id_servicio_funerario - a.id_servicio_funerario,
      ),
    [serviciosQuery.data],
  );
  const articulos = useMemo(
    () => (articulosQuery.data ?? []).filter((articulo) => articulo.activo),
    [articulosQuery.data],
  );
  const unidades = useMemo(() => unidadesQuery.data ?? [], [unidadesQuery.data]);

  const lineas = useLineasDocumento(articulos, "precio_venta");

  const [tipoDocumentoId, setTipoDocumentoId] = useState("");
  const [numeroDocumento, setNumeroDocumento] = useState("");
  const [fechaVenta, setFechaVenta] = useState(todayIso());
  const [clienteNombre, setClienteNombre] = useState("");
  const [servicioId, setServicioId] = useState("");
  const [observaciones, setObservaciones] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const defaultTipo = tipos.find((tipo) => tipo.codigo === "FCF") ?? tipos[0];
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
    if (!fechaVenta) {
      setFormError("La fecha de venta es obligatoria.");
      return;
    }
    const lineError = lineas.validate();
    if (lineError) {
      setFormError(lineError);
      return;
    }
    setFormError(null);

    const payload: NuevaVentaInput = {
      tipo_documento_id: Number(tipoValue),
      numero_documento: numeroDocumento.trim(),
      fecha_venta: fechaVenta,
      cliente_nombre: clienteNombre.trim() || null,
      servicio_id: servicioId && servicioId !== "__none__" ? Number(servicioId) : null,
      observaciones: observaciones.trim() || null,
      total_venta: toDecimalString(lineas.total, 2),
      detalles: lineas.toDetalles().map((detalle) => ({
        articulo_id: detalle.articulo_id,
        unidad_medida_id: detalle.unidad_medida_id,
        cantidad: detalle.cantidad,
        precio_unitario: detalle.precio,
      })),
    };

    setSubmitting(true);
    try {
      const creada = await run(() => ventasApi.create(payload), {
        success: "Venta registrada y stock actualizado",
        invalidate: [
          queryKeys.ventas,
          "articulos",
          queryKeys.movimientos,
          queryKeys.bitacora,
          queryKeys.conteos,
        ],
      });
      onCreated(creada.venta.id_venta);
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
            Nueva venta
          </DialogTitle>
          <DialogDescription>
            Registra el documento y los artículos vendidos. Al guardar se descuenta el inventario y se crea el movimiento de salida en el kardex.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
          <FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="venta-tipo-doc">
                Tipo de documento <span className="text-destructive">*</span>
              </FieldLabel>
              <Select value={tipoValue} onValueChange={setTipoDocumentoId}>
                <SelectTrigger id="venta-tipo-doc" className="w-full">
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
              <FieldLabel htmlFor="venta-numero">
                Número de documento <span className="text-destructive">*</span>
              </FieldLabel>
              <Input
                id="venta-numero"
                value={numeroDocumento}
                onChange={(event) => setNumeroDocumento(event.target.value)}
                placeholder="FCF-5506"
                aria-required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="venta-fecha">
                Fecha de venta <span className="text-destructive">*</span>
              </FieldLabel>
              <Input
                id="venta-fecha"
                type="date"
                value={fechaVenta}
                max={todayIso()}
                onChange={(event) => setFechaVenta(event.target.value)}
                aria-required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="venta-cliente">Cliente</FieldLabel>
              <Input
                id="venta-cliente"
                value={clienteNombre}
                onChange={(event) => setClienteNombre(event.target.value)}
                placeholder="Familia Hernández"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="venta-servicio">Servicio funerario asociado</FieldLabel>
              <Select value={servicioId} onValueChange={setServicioId}>
                <SelectTrigger id="venta-servicio" className="w-full">
                  <SelectValue placeholder="Opcional" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="__none__">Sin servicio asociado</SelectItem>
                    {servicios.map((servicio) => (
                      <SelectItem
                        key={servicio.id_servicio_funerario}
                        value={String(servicio.id_servicio_funerario)}
                      >
                        {servicio.codigo_servicio} · {servicio.nombre_fallecido}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field className="sm:col-span-2">
              <FieldLabel htmlFor="venta-observaciones">Observaciones</FieldLabel>
              <Textarea
                id="venta-observaciones"
                value={observaciones}
                onChange={(event) => setObservaciones(event.target.value)}
                placeholder="Detalles de entrega, traslados, condiciones especiales…"
                rows={2}
              />
            </Field>
          </FieldGroup>

          <LineasEditor
            lineas={lineas.lineas}
            articulos={articulos}
            articuloPorId={lineas.articuloPorId}
            unidadAbrev={unidadAbrev}
            precioLabel="Precio unitario (USD)"
            precioPrefix="precio"
            total={lineas.total}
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
              Registrar venta
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
