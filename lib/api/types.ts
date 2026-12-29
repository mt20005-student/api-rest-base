/**
 * Tipos del contrato REST del backend Rust (`/api/v1`).
 * `rust_decimal::Decimal` se serializa como string, por eso los montos y
 * cantidades se modelan como `string` y se convierten con los helpers de formato.
 */

export type Decimal = string;

export type IsoDate = string; // "YYYY-MM-DD"
export type IsoDateTime = string; // RFC 3339

export interface ApiErrorBody {
  error: string;
}

/* -------------------------------------------------------------------------- */
/*                              Catálogos base                                */
/* -------------------------------------------------------------------------- */

export interface CatalogEntity {
  activo: boolean;
  creado_en: IsoDateTime;
}

export interface TipoProveedor extends CatalogEntity {
  id_tipo_proveedor: number;
  codigo: string;
  nombre: string;
  descripcion: string | null;
}

export interface CategoriaArticulo extends CatalogEntity {
  id_categoria_articulo: number;
  codigo: string;
  nombre: string;
  descripcion: string | null;
}

export interface UnidadMedida extends CatalogEntity {
  id_unidad_medida: number;
  codigo: string;
  nombre: string;
  abreviatura: string;
}

export interface TipoDocumento extends CatalogEntity {
  id_tipo_documento: number;
  codigo: string;
  nombre: string;
  aplica_compras: boolean;
  aplica_ventas: boolean;
}

export interface EstadoServicio extends CatalogEntity {
  id_estado_servicio: number;
  codigo: string;
  nombre: string;
  orden_flujo: number;
  es_final: boolean;
}

export interface TipoMovimiento extends CatalogEntity {
  id_tipo_movimiento: number;
  codigo: string;
  nombre: string;
  naturaleza: "ENTRADA" | "SALIDA" | "MIXTO";
  es_sistema: boolean;
}

export interface AccionAuditoria extends CatalogEntity {
  id_accion_auditoria: number;
  codigo: string;
  nombre: string;
}

/* -------------------------------------------------------------------------- */
/*                              Catálogos de negocio                          */
/* -------------------------------------------------------------------------- */

export interface Proveedor {
  id_proveedor: number;
  nrc: string;
  nombre: string;
  tipo_proveedor_id: number;
  telefono: string | null;
  correo: string | null;
  direccion: string | null;
  activo: boolean;
  creado_en: IsoDateTime;
  actualizado_en: IsoDateTime;
}

export interface Articulo {
  id_articulo: number;
  codigo: string;
  nombre: string;
  categoria_articulo_id: number;
  unidad_medida_id: number;
  costo_unitario: Decimal;
  precio_venta: Decimal;
  inventario_inicial: Decimal;
  existencia_actual: Decimal;
  stock_minimo: Decimal;
  es_retornable: boolean;
  activo: boolean;
  creado_en: IsoDateTime;
  actualizado_en: IsoDateTime;
}

export interface VistaResumenExistencias {
  id_articulo: number;
  codigo: string;
  articulo: string;
  categoria: string;
  unidad_medida: string;
  unidad_abrev: string;
  costo_unitario: Decimal;
  inventario_inicial: Decimal;
  entradas: Decimal;
  salidas: Decimal;
  existencia: Decimal;
  valor_total_dolares: Decimal;
  stock_minimo: Decimal;
  alerta_stock_bajo: boolean;
}

export interface Paquete {
  id_paquete: number;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  precio_total: Decimal;
  activo: boolean;
  creado_en: IsoDateTime;
}

export interface DetallePaquete {
  id_detalle_paquete: number;
  paquete_id: number;
  articulo_id: number;
  cantidad: Decimal;
}

export interface PaqueteConDetalles {
  paquete: Paquete;
  detalles: DetallePaquete[];
}

export interface NuevoDetallePaquete {
  articulo_id: number;
  cantidad: Decimal;
}

/* -------------------------------------------------------------------------- */
/*                              Documentos comerciales                        */
/* -------------------------------------------------------------------------- */

export interface Compra {
  id_compra: number;
  tipo_documento_id: number;
  numero_documento: string;
  fecha_compra: IsoDate;
  proveedor_id: number;
  observaciones: string | null;
  total_compra: Decimal;
  creado_en: IsoDateTime;
}

export interface DetalleCompra {
  id_detalle_compra: number;
  compra_id: number;
  articulo_id: number;
  unidad_medida_id: number;
  cantidad: Decimal;
  costo_unitario: Decimal;
  subtotal: Decimal;
  notas: string | null;
}

export interface CompraConDetalles {
  compra: Compra;
  detalles: DetalleCompra[];
}

export interface NuevaCompraDetalleInput {
  articulo_id: number;
  unidad_medida_id: number;
  cantidad: Decimal;
  costo_unitario: Decimal;
  notas?: string | null;
}

export interface NuevaCompraInput {
  tipo_documento_id: number;
  numero_documento: string;
  fecha_compra: IsoDate;
  proveedor_id: number;
  observaciones?: string | null;
  total_compra?: Decimal | null;
  detalles: NuevaCompraDetalleInput[];
}

export interface Venta {
  id_venta: number;
  tipo_documento_id: number;
  numero_documento: string;
  fecha_venta: IsoDate;
  cliente_nombre: string | null;
  servicio_id: number | null;
  observaciones: string | null;
  total_venta: Decimal;
  creado_en: IsoDateTime;
}

export interface DetalleVenta {
  id_detalle_venta: number;
  venta_id: number;
  articulo_id: number;
  unidad_medida_id: number;
  cantidad: Decimal;
  precio_unitario: Decimal;
  subtotal: Decimal;
}

export interface VentaConDetalles {
  venta: Venta;
  detalles: DetalleVenta[];
}

export interface NuevaVentaDetalleInput {
  articulo_id: number;
  unidad_medida_id: number;
  cantidad: Decimal;
  precio_unitario: Decimal;
}

export interface NuevaVentaInput {
  tipo_documento_id: number;
  numero_documento: string;
  fecha_venta: IsoDate;
  cliente_nombre?: string | null;
  servicio_id?: number | null;
  observaciones?: string | null;
  total_venta?: Decimal | null;
  detalles: NuevaVentaDetalleInput[];
}

/* -------------------------------------------------------------------------- */
/*                              Servicios funerarios                          */
/* -------------------------------------------------------------------------- */

export interface ServicioFunerario {
  id_servicio_funerario: number;
  codigo_servicio: string;
  nombre_fallecido: string;
  nombre_responsable: string;
  telefono_contacto: string | null;
  fecha_fallecimiento: IsoDate | null;
  fecha_velacion: IsoDate | null;
  lugar_velacion: string | null;
  destino_final: string | null;
  estado_servicio_id: number;
  observaciones: string | null;
  creado_en: IsoDateTime;
}

export interface NuevoServicioFunerarioInput {
  codigo_servicio: string;
  nombre_fallecido: string;
  nombre_responsable: string;
  telefono_contacto?: string | null;
  fecha_fallecimiento?: IsoDate | null;
  fecha_velacion?: IsoDate | null;
  lugar_velacion?: string | null;
  destino_final?: string | null;
  estado_servicio_id: number;
  observaciones?: string | null;
}

export interface CambiarEstadoServicioInput {
  estado_servicio_id: number;
  observaciones?: string | null;
}

/* -------------------------------------------------------------------------- */
/*                      Inventario: conteos y movimientos                     */
/* -------------------------------------------------------------------------- */

export interface ConteoFisico {
  id_conteo_fisico: number;
  fecha_conteo: IsoDate;
  responsable: string | null;
  observaciones: string | null;
  creado_en: IsoDateTime;
}

export interface DetalleConteoFisico {
  id_detalle_conteo_fisico: number;
  conteo_id: number;
  articulo_id: number;
  existencia_sistema: Decimal;
  conteo_fisico: Decimal;
  diferencia: Decimal;
  ajuste_aplicado: boolean;
  motivo_diferencia: string | null;
}

export interface ConteoFisicoConDetalles {
  conteo: ConteoFisico;
  detalles: DetalleConteoFisico[];
}

export interface NuevoConteoFisicoInput {
  fecha_conteo: IsoDate;
  responsable?: string | null;
  observaciones?: string | null;
  detalles: {
    articulo_id: number;
    conteo_fisico: Decimal;
    motivo_diferencia?: string | null;
  }[];
}

export interface MovimientoInventario {
  id_movimiento_inventario: number;
  articulo_id: number;
  tipo_movimiento_id: number;
  fecha_movimiento: IsoDate;
  cantidad_entrada: Decimal;
  cantidad_salida: Decimal;
  costo_unitario: Decimal;
  saldo_posterior: Decimal;
  referencia_tabla: string | null;
  referencia_id: number | null;
  notas: string | null;
  creado_en: IsoDateTime;
}

export interface NuevoMovimientoInput {
  articulo_id: number;
  tipo_movimiento_id: number;
  fecha_movimiento: IsoDate;
  cantidad_entrada: Decimal;
  cantidad_salida: Decimal;
  costo_unitario: Decimal;
  referencia_tabla?: string | null;
  referencia_id?: number | null;
  notas?: string | null;
}

/* -------------------------------------------------------------------------- */
/*                              Auditoría                                     */
/* -------------------------------------------------------------------------- */

export interface BitacoraAuditoria {
  id_bitacora_auditoria: number;
  tabla_afectada: string;
  registro_id: number;
  accion_auditoria_id: number;
  usuario_nombre: string | null;
  datos_anteriores: unknown | null;
  datos_nuevos: unknown | null;
  ocurrido_en: IsoDateTime;
}

export interface FiltroBitacora {
  tabla_afectada?: string;
  registro_id?: number;
  accion_auditoria_id?: number;
}

export interface NuevaBitacoraInput {
  tabla_afectada: string;
  registro_id: number;
  accion_auditoria_id: number;
  usuario_nombre?: string | null;
  datos_anteriores?: unknown | null;
  datos_nuevos?: unknown | null;
}

export interface AuthUser {
  id: number;
  nombre: string;
  email: string;
}

export interface AuthSession {
  access_token: string;
  token_type: "Bearer";
  expires_at: number;
  user: AuthUser;
}

export interface HealthResponse {
  status: string;
  /** Presente cuando responde el backend de demostración del frontend. */
  backend?: "rust" | "demo";
}
