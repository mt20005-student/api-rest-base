use rust_decimal::Decimal;
use serde::{Deserialize, Serialize};
use sqlx::{types::chrono::{DateTime, NaiveDate, Utc}, FromRow};

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, PartialEq)]
pub struct Compra {
    pub id_compra: i64,
    pub tipo_documento_id: i64,
    pub numero_documento: String,
    pub fecha_compra: NaiveDate,
    pub proveedor_id: i64,
    pub observaciones: Option<String>,
    pub total_compra: Decimal,
    pub creado_en: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, PartialEq)]
pub struct DetalleCompra {
    pub id_detalle_compra: i64,
    pub compra_id: i64,
    pub articulo_id: i64,
    pub unidad_medida_id: i64,
    pub cantidad: Decimal,
    pub costo_unitario: Decimal,
    pub subtotal: Decimal,
    pub notas: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct NuevoDetalleCompra {
    pub articulo_id: i64,
    pub unidad_medida_id: i64,
    pub cantidad: Decimal,
    pub costo_unitario: Decimal,
    pub notas: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct NuevaCompra {
    pub tipo_documento_id: i64,
    pub numero_documento: String,
    pub fecha_compra: NaiveDate,
    pub proveedor_id: i64,
    pub observaciones: Option<String>,
    pub total_compra: Option<Decimal>,
    #[serde(default)]
    pub detalles: Vec<NuevoDetalleCompra>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ActualizarCompra {
    pub tipo_documento_id: Option<i64>,
    pub numero_documento: String,
    pub fecha_compra: Option<NaiveDate>,
    pub proveedor_id: Option<i64>,
    pub observaciones: Option<String>,
    pub total_compra: Option<Decimal>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct CompraConDetalles {
    pub compra: Compra,
    pub detalles: Vec<DetalleCompra>,
}
