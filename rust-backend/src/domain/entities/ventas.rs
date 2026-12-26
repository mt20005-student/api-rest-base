use rust_decimal::Decimal;
use serde::{Deserialize, Serialize};
use sqlx::{types::chrono::{DateTime, NaiveDate, Utc}, FromRow};

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, PartialEq)]
pub struct Venta {
    pub id_venta: i64,
    pub tipo_documento_id: i64,
    pub numero_documento: String,
    pub fecha_venta: NaiveDate,
    pub cliente_nombre: Option<String>,
    pub servicio_id: Option<i64>,
    pub observaciones: Option<String>,
    pub total_venta: Decimal,
    pub creado_en: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, PartialEq)]
pub struct DetalleVenta {
    pub id_detalle_venta: i64,
    pub venta_id: i64,
    pub articulo_id: i64,
    pub unidad_medida_id: i64,
    pub cantidad: Decimal,
    pub precio_unitario: Decimal,
    pub subtotal: Decimal,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct NuevoDetalleVenta {
    pub articulo_id: i64,
    pub unidad_medida_id: i64,
    pub cantidad: Decimal,
    pub precio_unitario: Decimal,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct NuevaVenta {
    pub tipo_documento_id: i64,
    pub numero_documento: String,
    pub fecha_venta: NaiveDate,
    pub cliente_nombre: Option<String>,
    pub servicio_id: Option<i64>,
    pub observaciones: Option<String>,
    pub total_venta: Option<Decimal>,
    pub detalles: Vec<NuevoDetalleVenta>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ActualizarVenta {
    pub tipo_documento_id: Option<i64>,
    pub numero_documento: String,
    pub fecha_venta: Option<NaiveDate>,
    pub cliente_nombre: Option<String>,
    pub servicio_id: Option<i64>,
    pub observaciones: Option<String>,
    pub total_venta: Option<Decimal>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct VentaConDetalles {
    pub venta: Venta,
    pub detalles: Vec<DetalleVenta>,
}
