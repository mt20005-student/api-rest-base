use rust_decimal::Decimal;
use serde::{Deserialize, Serialize};
use sqlx::{types::chrono::{DateTime, NaiveDate, Utc}, FromRow};

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, PartialEq)]
pub struct MovimientoInventario {
    pub id_movimiento_inventario: i64,
    pub articulo_id: i64,
    pub tipo_movimiento_id: i64,
    pub fecha_movimiento: NaiveDate,
    pub cantidad_entrada: Decimal,
    pub cantidad_salida: Decimal,
    pub costo_unitario: Decimal,
    pub saldo_posterior: Decimal,
    pub referencia_tabla: Option<String>,
    pub referencia_id: Option<i64>,
    pub notas: Option<String>,
    pub creado_en: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct NuevoMovimientoInventario {
    pub articulo_id: i64,
    pub tipo_movimiento_id: i64,
    pub fecha_movimiento: NaiveDate,
    pub cantidad_entrada: Decimal,
    pub cantidad_salida: Decimal,
    pub costo_unitario: Decimal,
    pub referencia_tabla: Option<String>,
    pub referencia_id: Option<i64>,
    pub notas: Option<String>,
}
