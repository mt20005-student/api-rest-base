export interface User {
  id: string;
  name: string;
  email: string;
}

export interface Proveedor {
  id_proveedor: number;
  nrc: string;
  nombre: string;
  tipo_proveedor_id: number;
  telefono: string | null;
  correo: string | null;
  direccion: string | null;
  activo: boolean;
  creado_en: string;
  actualizado_en: string;
}

export interface NuevoProveedor {
  nrc: string;
  nombre: string;
  tipo_proveedor_id: number;
  telefono?: string | null;
  correo?: string | null;
  direccion?: string | null;
  activo?: boolean;
}

export interface ActualizarProveedor {
  nrc: string;
  nombre: string;
  tipo_proveedor_id?: number;
  telefono?: string | null;
  correo?: string | null;
  direccion?: string | null;
  activo?: boolean;
}

export interface Compra {
  id_compra: number;
  numero_ccf: string;
  fecha_compra: string; // YYYY-MM-DD
  proveedor_id: number;
  tipo_proveedor: string;
  observaciones: string | null;
  total_compra: number;
  creado_en: string;
}

export interface NuevaCompra {
  numero_ccf: string;
  fecha_compra: string; // YYYY-MM-DD
  proveedor_id: number;
  tipo_proveedor?: string;
  observaciones?: string | null;
  total_compra: number | string;
  creado_en?: string;
}

export interface ActualizarCompra {
  numero_ccf: string;
  fecha_compra?: string;
  proveedor_id?: number;
  tipo_proveedor?: string;
  observaciones?: string | null;
  total_compra?: number | string;
}

export interface TipoProveedor {
  id_tipo_proveedor: number;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  activo: boolean;
  creado_en: string;
}

export interface NuevoTipoProveedor {
  codigo: string;
  nombre: string;
  descripcion?: string | null;
  activo?: boolean;
  creado_en?: string;
}

export interface ActualizarTipoProveedor {
  codigo: string;
  nombre: string;
  descripcion?: string | null;
  activo?: boolean;
}
