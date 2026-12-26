"use client";

import { useMemo, useState } from "react";
import { PlusIcon, Trash2Icon } from "lucide-react";
import { conteosApi, queryKeys } from "@/lib/api/resources";
import type { NuevoConteoFisicoInput, VistaResumenExistencias } from "@/lib/api/types";
import { useApiMutation } from "@/lib/hooks/use-api";
import { formatQuantity, toDecimalString, toNumber, todayIso } from "@/lib/format";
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

interface Linea {
  key: number;
  articuloId: string;
  conteo: string;
  motivo: string;
}

interface NuevoConteoDialogProps {
  articulos: VistaResumenExistencias[];
  onClose: () => void;
  onCreated?: (conteoId: number) => void;
}

export function NuevoConteoDialog({ articulos, onClose, onCreated }: NuevoConteoDialogProps) {
  const mutation = useApiMutation();
  const [fecha, setFecha] = useState(todayIso());
  const [responsable, setResponsable] = useState("");
  const [observaciones, setObservaciones] = useState("");
  const [lineas, setLineas] = useState<Linea[]>([{ key: 1, articuloId: "", conteo: "", motivo: "" }]);
  const [nextKey, setNextKey] = useState(2);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const articuloPorId = useMemo(() => {
    const map = new Map<number, VistaResumenExistencias>();
    for (const articulo of articulos) map.set(articulo.id_articulo, articulo);
    return map;
  }, [articulos]);

  const updateLinea = (key: number, patch: Partial<Linea>) => {
    setLineas((current) =>
      current.map((linea) => (linea.key === key ? { ...linea, ...patch } : linea)),
    );
    setFormError(null);
  };

  const addLinea = () => {
    setLineas((current) => [...current, { key: nextKey, articuloId: "", conteo: "", motivo: "" }]);
    setNextKey((current) => current + 1);
  };

  const removeLinea = (key: number) => {
    setLineas((current) => current.filter((linea) => linea.key !== key));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!fecha) {
      setFormError("La fecha del conteo es obligatoria.");
      return;
    }
    if (lineas.length === 0) {
      setFormError("Agrega al menos un artículo al conteo.");
      return;
    }

    const vistos = new Set<string>();
    for (const linea of lineas) {
      if (!linea.articuloId) {
        setFormError("Selecciona el artículo en todas las líneas del conteo.");
        return;
      }
      if (vistos.has(linea.articuloId)) {
        setFormError("No repitas el mismo artículo en dos líneas del conteo.");
        return;
      }
      vistos.add(linea.articuloId);
      const contado = Number(linea.conteo);
      if (linea.conteo === "" || !Number.isFinite(contado) || contado < 0) {
        setFormError("Ingresa una cantidad contada válida (mayor o igual a cero) en cada línea.");
        return;
      }
    }

    const payload: NuevoConteoFisicoInput = {
      fecha_conteo: fecha,
      responsable: responsable.trim() || null,
      observaciones: observaciones.trim() || null,
      detalles: lineas.map((linea) => ({
        articulo_id: Number(linea.articuloId),
        conteo_fisico: toDecimalString(linea.conteo, 3),
        motivo_diferencia: linea.motivo.trim() || null,
      })),
    };

    setSubmitting(true);
    try {
      const creado = await mutation.run(() => conteosApi.create(payload), {
        success: "Conteo físico registrado",
        invalidate: [queryKeys.conteos, queryKeys.bitacora],
      });
      onCreated?.(creado.conteo.id_conteo_fisico);
      onClose();
    } catch {
      // El error se muestra con toast; el diálogo permanece abierto.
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
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl font-medium tracking-tight">
            Nuevo conteo físico
          </DialogTitle>
          <DialogDescription>
            Registra la existencia contada por artículo. Las diferencias se ajustan al inventario cuando aplicas los ajustes del conteo.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
          <FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="conteo-fecha">
                Fecha del conteo <span className="text-destructive">*</span>
              </FieldLabel>
              <Input
                id="conteo-fecha"
                type="date"
                value={fecha}
                max={todayIso()}
                onChange={(event) => setFecha(event.target.value)}
                aria-required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="conteo-responsable">Responsable</FieldLabel>
              <Input
                id="conteo-responsable"
                value={responsable}
                onChange={(event) => setResponsable(event.target.value)}
                placeholder="Nombre de quien realiza el conteo"
              />
            </Field>
            <Field className="sm:col-span-2">
              <FieldLabel htmlFor="conteo-observaciones">Observaciones</FieldLabel>
              <Textarea
                id="conteo-observaciones"
                value={observaciones}
                onChange={(event) => setObservaciones(event.target.value)}
                placeholder="Alcance del conteo, bodega, turno…"
                rows={2}
              />
            </Field>
          </FieldGroup>

          <section aria-label="Artículos contados" className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">Artículos contados</h3>
              <Button type="button" variant="outline" size="sm" onClick={addLinea}>
                <PlusIcon data-icon="inline-start" />
                Agregar línea
              </Button>
            </div>

            <div className="flex flex-col gap-3">
              {lineas.map((linea, index) => {
                const articulo = linea.articuloId ? articuloPorId.get(Number(linea.articuloId)) : undefined;
                const contado = linea.conteo === "" ? null : Number(linea.conteo);
                const diferencia =
                  articulo && contado !== null && Number.isFinite(contado)
                    ? contado - toNumber(articulo.existencia)
                    : null;

                return (
                  <div
                    key={linea.key}
                    className="flex flex-col gap-3 rounded-lg border border-border bg-muted/20 p-3"
                  >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                      <div className="sm:col-span-5">
                        <Field>
                          <FieldLabel htmlFor={`conteo-art-${linea.key}`} className="text-xs">
                            Artículo {index + 1}
                          </FieldLabel>
                          <Select
                            value={linea.articuloId}
                            onValueChange={(value) => updateLinea(linea.key, { articuloId: value })}
                          >
                            <SelectTrigger id={`conteo-art-${linea.key}`} className="w-full">
                              <SelectValue placeholder="Seleccionar artículo…" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectGroup>
                                {articulos.map((item) => (
                                  <SelectItem key={item.id_articulo} value={String(item.id_articulo)}>
                                    {item.articulo} · sistema: {formatQuantity(item.existencia)}{" "}
                                    {item.unidad_abrev}
                                  </SelectItem>
                                ))}
                              </SelectGroup>
                            </SelectContent>
                          </Select>
                        </Field>
                      </div>
                      <div className="sm:col-span-3">
                        <Field>
                          <FieldLabel htmlFor={`conteo-cant-${linea.key}`} className="text-xs">
                            Contado
                          </FieldLabel>
                          <Input
                            id={`conteo-cant-${linea.key}`}
                            type="number"
                            min="0"
                            step="0.001"
                            inputMode="decimal"
                            value={linea.conteo}
                            onChange={(event) => updateLinea(linea.key, { conteo: event.target.value })}
                            placeholder="0"
                          />
                        </Field>
                      </div>
                      <div className="sm:col-span-4">
                        <Field>
                          <FieldLabel htmlFor={`conteo-motivo-${linea.key}`} className="text-xs">
                            Motivo de diferencia
                          </FieldLabel>
                          <Input
                            id={`conteo-motivo-${linea.key}`}
                            value={linea.motivo}
                            onChange={(event) => updateLinea(linea.key, { motivo: event.target.value })}
                            placeholder="Opcional"
                          />
                        </Field>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
                        {articulo ? (
                          <span className="tabular">
                            Sistema:{" "}
                            <span className="font-medium text-foreground">
                              {formatQuantity(articulo.existencia)} {articulo.unidad_abrev}
                            </span>
                          </span>
                        ) : (
                          <span>Selecciona un artículo para ver su existencia en sistema.</span>
                        )}
                        {diferencia !== null ? (
                          <span
                            className={
                              diferencia === 0
                                ? "text-success"
                                : diferencia > 0
                                  ? "text-info"
                                  : "text-warning-foreground"
                            }
                          >
                            Diferencia:{" "}
                            <span className="tabular font-medium">
                              {diferencia > 0 ? "+" : ""}
                              {formatQuantity(diferencia)}
                            </span>
                          </span>
                        ) : null}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-muted-foreground hover:text-destructive"
                        disabled={lineas.length === 1}
                        onClick={() => removeLinea(linea.key)}
                      >
                        <Trash2Icon data-icon="inline-start" />
                        Quitar línea
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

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
              Registrar conteo
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
