import { apiFetch } from "./client";
import type * as T from "./types";

export type ResourceInput = Record<string, unknown>;

export interface CrudResource<T> {
  path: string;
  list: () => Promise<T[]>;
  get: (id: number) => Promise<T>;
  create: (input: ResourceInput) => Promise<T>;
  update: (id: number, input: ResourceInput) => Promise<T>;
  remove: (id: number) => Promise<void>;
  deactivate?: (id: number) => Promise<T>;
}

/** Operaciones que consumen los hooks y componentes CRUD genéricos. */
export type ResourceClient<T> = Pick<
  CrudResource<T>,
  "list" | "create" | "update" | "remove" | "deactivate"
>;

export function createCrudResource<T>(path: string, options?: { softDelete?: boolean }): CrudResource<T> {
  const softDelete = options?.softDelete ?? true;
  const resource: CrudResource<T> = {
    path,
    list: () => apiFetch<T[]>(path),
    get: (id) => apiFetch<T>(`${path}/${id}`),
    create: (input) => apiFetch<T>(path, { method: "POST", body: input }),
    update: (id, input) => apiFetch<T>(`${path}/${id}`, { method: "PATCH", body: input }),
    remove: (id) => apiFetch<void>(`${path}/${id}`, { method: "DELETE" }),
  };
  if (softDelete) {
    resource.deactivate = (id) => apiFetch<T>(`${path}/${id}/desactivar`, { method: "PATCH" });
  }
  return resource;
}

/* --------------------------------- Catálogos ------------------------------- */

export const catalogosApi = {
  tiposProveedor: createCrudResource<T.TipoProveedor>("/tipos_proveedor"),
  categoriasArticulo: createCrudResource<T.CategoriaArticulo>("/categorias_articulo"),
  unidadesMedida: createCrudResource<T.UnidadMedida>("/unidades_medida"),
  tiposDocumento: createCrudResource<T.TipoDocumento>("/tipos_documento"),
  estadosServicio: createCrudResource<T.EstadoServicio>("/estados_servicio"),
  tiposMovimiento: createCrudResource<T.TipoMovimiento>("/tipos_movimiento"),
  accionesAuditoria: createCrudResource<T.AccionAuditoria>("/acciones_auditoria"),
} as const;

/* --------------------------------- Proveedores ----------------------------- */

export const proveedoresApi = createCrudResource<T.Proveedor>("/proveedores");

/* --------------------------------- Artículos ------------------------------- */

export const articulosApi = {
  ...createCrudResource<T.Articulo>("/articulos"),
  resumenExistencias: () => apiFetch<T.VistaResumenExistencias[]>("/articulos/resumen-existencias"),
  alertasStockBajo: () => apiFetch<T.VistaResumenExistencias[]>("/articulos/alertas-stock-bajo"),
};

/* --------------------------------- Paquetes -------------------------------- */

export const paquetesApi = {
  ...createCrudResource<T.Paquete>("/paquetes"),
  get: (id: number) => apiFetch<T.PaqueteConDetalles>(`/paquetes/${id}`),
  addDetalle: (id: number, input: T.NuevoDetallePaquete) =>
    apiFetch<T.DetallePaquete>(`/paquetes/${id}/detalles`, { method: "POST", body: input }),
  removeDetalle: (id: number, detalleId: number) =>
    apiFetch<void>(`/paquetes/${id}/detalles/${detalleId}`, { method: "DELETE" }),
};

/* --------------------------------- Compras --------------------------------- */

export const comprasApi = {
  ...createCrudResource<T.Compra>("/compras", { softDelete: false }),
  get: (id: number) => apiFetch<T.CompraConDetalles>(`/compras/${id}`),
  create: (input: T.NuevaCompraInput) =>
    apiFetch<T.CompraConDetalles>("/compras", { method: "POST", body: input }),
};

/* --------------------------------- Ventas ---------------------------------- */

export const ventasApi = {
  ...createCrudResource<T.Venta>("/ventas", { softDelete: false }),
  get: (id: number) => apiFetch<T.VentaConDetalles>(`/ventas/${id}`),
  create: (input: T.NuevaVentaInput) =>
    apiFetch<T.VentaConDetalles>("/ventas", { method: "POST", body: input }),
};

/* ------------------------------ Servicios funerarios ----------------------- */

export const serviciosApi = {
  ...createCrudResource<T.ServicioFunerario>("/servicios_funerarios", { softDelete: false }),
  cambiarEstado: (id: number, input: T.CambiarEstadoServicioInput) =>
    apiFetch<T.ServicioFunerario>(`/servicios_funerarios/${id}/estado`, {
      method: "PATCH",
      body: input,
    }),
};

/* ------------------------------ Conteos físicos ---------------------------- */

export const conteosApi = {
  ...createCrudResource<T.ConteoFisico>("/conteos_fisicos", { softDelete: false }),
  get: (id: number) => apiFetch<T.ConteoFisicoConDetalles>(`/conteos_fisicos/${id}`),
  create: (input: T.NuevoConteoFisicoInput) =>
    apiFetch<T.ConteoFisicoConDetalles>("/conteos_fisicos", { method: "POST", body: input }),
  aplicarAjustes: (id: number) =>
    apiFetch<T.ConteoFisicoConDetalles>(`/conteos_fisicos/${id}/aplicar-ajustes`, {
      method: "POST",
    }),
};

/* ---------------------------- Movimientos de inventario -------------------- */

export const movimientosApi = {
  ...createCrudResource<T.MovimientoInventario>("/movimientos_inventario", { softDelete: false }),
  create: (input: T.NuevoMovimientoInput) =>
    apiFetch<T.MovimientoInventario>("/movimientos_inventario", { method: "POST", body: input }),
  kardex: (articuloId: number) =>
    apiFetch<T.MovimientoInventario[]>(`/movimientos_inventario/articulo/${articuloId}`),
};

/* --------------------------------- Bitácora -------------------------------- */

export const bitacoraApi = {
  ...createCrudResource<T.BitacoraAuditoria>("/bitacora_auditoria", { softDelete: false }),
  list: (filtros?: T.FiltroBitacora) =>
    apiFetch<T.BitacoraAuditoria[]>("/bitacora_auditoria", {
      query: {
        tabla_afectada: filtros?.tabla_afectada,
        registro_id: filtros?.registro_id,
        accion_auditoria_id: filtros?.accion_auditoria_id,
      },
    }),
  create: (input: T.NuevaBitacoraInput) =>
    apiFetch<T.BitacoraAuditoria>("/bitacora_auditoria", { method: "POST", body: input }),
};

/* -------------------------------- Autenticación ---------------------------- */

export const authApi = {
  login: (email: string, password: string) =>
    apiFetch<T.AuthSession>("/auth/login", { method: "POST", body: { email, password } }),
  me: () => apiFetch<T.AuthUser>("/auth/me"),
};

/* --------------------------------- Salud ----------------------------------- */

export const healthApi = {
  /** El proxy `/api/v1/health` reenvía al `/health` del servidor Rust. */
  check: () => apiFetch<T.HealthResponse>("/health", { timeoutMs: 5000 }),
};

/** Claves SWR compartidas para invalidación cruzada entre módulos. */
export const queryKeys = {
  panel: "panel:resumen",
  articulos: "articulos",
  articulosResumen: "articulos:resumen",
  articulosAlertas: "articulos:alertas",
  movimientos: "movimientos",
  conteos: "conteos",
  ventas: "ventas",
  compras: "compras",
  servicios: "servicios",
  paquetes: "paquetes",
  proveedores: "proveedores",
  bitacora: "bitacora",
  catalogos: "catalogos",
  health: "health",
} as const;
