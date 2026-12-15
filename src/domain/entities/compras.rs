use serde::{Deserialize, Serialize};
use sqlx::{FromRow, types::chrono::{DateTime, Utc}};
use rust_decimal::Decimal;


#[derive(Debug, Clone, Serialize, Deserialize, FromRow, PartialEq)]
pub struct Compras{
    pub id_compra: i64,
    pub numero_ccf: String,
    pub fecha_compra: DateTime<Utc>,
    pub proveedor_id: i64,
    pub tipo_proveedor: String,
    pub observaciones: Option<String>,
    pub total_compra: Decimal,
    pub creado_en: DateTime<Utc>
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, PartialEq)]
pub struct NuevaCompra{
    pub numero_ccf: String,
    pub fecha_compra: DateTime<Utc>,
    pub proveedor_id: i64,
    pub tipo_proveedor: String,
    pub observaciones: Option<String>,
    pub total_compra: Decimal,
    pub creado_en: DateTime<Utc>
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, PartialEq)]
pub struct ActualizarCompra{
    pub numero_ccf: String,
    pub fecha_compra: DateTime<Utc>,
    pub proveedor_id: i64,
    pub tipo_proveedor: String,
    pub observaciones: Option<String>,
    pub total_compra: Decimal,
}