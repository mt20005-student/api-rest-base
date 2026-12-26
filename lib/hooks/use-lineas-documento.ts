"use client";

import { useMemo, useState } from "react";
import type { Articulo } from "@/lib/api/types";
import { toDecimalString } from "@/lib/format";

export interface LineaDocumento {
  key: number;
  articuloId: string;
  cantidad: string;
  precio: string;
}

export type PrecioKey = "precio_venta" | "costo_unitario";

export interface DetalleDocumentoPayload {
  articulo_id: number;
  unidad_medida_id: number;
  cantidad: string;
  precio: string;
}

export function useLineasDocumento(articulos: Articulo[], precioKey: PrecioKey) {
  const [lineas, setLineas] = useState<LineaDocumento[]>([
    { key: 1, articuloId: "", cantidad: "1", precio: "" },
  ]);
  const [nextKey, setNextKey] = useState(2);

  const articuloPorId = useMemo(() => {
    const map = new Map<number, Articulo>();
    for (const articulo of articulos) map.set(articulo.id_articulo, articulo);
    return map;
  }, [articulos]);

  const addLinea = () => {
    setLineas((prev) => [...prev, { key: nextKey, articuloId: "", cantidad: "1", precio: "" }]);
    setNextKey((current) => current + 1);
  };

  const removeLinea = (key: number) => {
    setLineas((prev) => prev.filter((linea) => linea.key !== key));
  };

  const selectArticulo = (key: number, articuloId: string) => {
    const articulo = articuloPorId.get(Number(articuloId));
    setLineas((prev) =>
      prev.map((linea) =>
        linea.key === key
          ? {
              ...linea,
              articuloId,
              precio: articulo ? toDecimalString(articulo[precioKey], 2) : linea.precio,
            }
          : linea,
      ),
    );
  };

  const setCantidad = (key: number, cantidad: string) => {
    setLineas((prev) => prev.map((linea) => (linea.key === key ? { ...linea, cantidad } : linea)));
  };

  const setPrecio = (key: number, precio: string) => {
    setLineas((prev) => prev.map((linea) => (linea.key === key ? { ...linea, precio } : linea)));
  };

  const total = useMemo(
    () =>
      lineas.reduce(
        (sum, linea) => sum + (Number(linea.cantidad) || 0) * (Number(linea.precio) || 0),
        0,
      ),
    [lineas],
  );

  const validate = (): string | null => {
    if (lineas.length === 0) return "Agrega al menos un artículo al documento.";
    for (const linea of lineas) {
      if (!linea.articuloId) return "Selecciona el artículo en todas las líneas del documento.";
      const cantidad = Number(linea.cantidad);
      if (!Number.isFinite(cantidad) || cantidad <= 0) {
        return "La cantidad de cada línea debe ser mayor a cero.";
      }
      const precio = Number(linea.precio);
      if (linea.precio === "" || !Number.isFinite(precio) || precio < 0) {
        return "El precio de cada línea debe ser un número mayor o igual a cero.";
      }
    }
    return null;
  };

  const toDetalles = (): DetalleDocumentoPayload[] =>
    lineas.map((linea) => {
      const articulo = articuloPorId.get(Number(linea.articuloId));
      return {
        articulo_id: Number(linea.articuloId),
        unidad_medida_id: articulo?.unidad_medida_id ?? 1,
        cantidad: toDecimalString(linea.cantidad, 3),
        precio: toDecimalString(linea.precio, 2),
      };
    });

  return {
    lineas,
    articuloPorId,
    total,
    addLinea,
    removeLinea,
    selectArticulo,
    setCantidad,
    setPrecio,
    validate,
    toDetalles,
  };
}
