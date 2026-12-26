use rust_decimal::Decimal;
use serde::{Deserialize, Serialize};
use sqlx::{types::chrono::{DateTime, Utc}, FromRow};

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, PartialEq)]
pub struct Articulo {
    pub id_articulo: i64,
    pub codigo: String,
    pub nombre: String,
    pub categoria_articulo_id: i64,
    pub unidad_medida_id: i64,
    pub costo_unitario: Decimal,
    pub precio_venta: Decimal,
    pub inventario_inicial: Decimal,
    pub existencia_actual: Decimal,
    pub stock_minimo: Decimal,
    pub es_retornable: bool,
    pub activo: bool,
    pub creado_en: DateTime<Utc>,
    pub actualizado_en: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct NuevoArticulo {
    pub codigo: String,
    pub nombre: String,
    pub categoria_articulo_id: i64,
    pub unidad_medida_id: i64,
    pub costo_unitario: Decimal,
    pub precio_venta: Decimal,
    pub inventario_inicial: Decimal,
    pub stock_minimo: Decimal,
    #[serde(default)]
    pub es_retornable: bool,
    #[serde(default = "default_true")]
    pub activo: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ActualizarArticulo {
    pub codigo: String,
    pub nombre: String,
    pub categoria_articulo_id: Option<i64>,
    pub unidad_medida_id: Option<i64>,
    pub costo_unitario: Option<Decimal>,
    pub precio_venta: Option<Decimal>,
    pub stock_minimo: Option<Decimal>,
    pub es_retornable: Option<bool>,
    pub activo: Option<bool>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, PartialEq)]
pub struct VistaResumenExistencias {
    pub id_articulo: i64,
    pub codigo: String,
    pub articulo: String,
    pub categoria: String,
    pub unidad_medida: String,
    pub unidad_abrev: String,
    pub costo_unitario: Decimal,
    pub inventario_inicial: Decimal,
    pub entradas: Decimal,
    pub salidas: Decimal,
    pub existencia: Decimal,
    pub valor_total_dolares: Decimal,
    pub stock_minimo: Decimal,
    pub alerta_stock_bajo: bool,
}

fn default_true() -> bool {
    true
}
