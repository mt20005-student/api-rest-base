use rust_decimal::Decimal;
use serde::{Deserialize, Serialize};
use sqlx::{types::chrono::{DateTime, Utc}, FromRow};

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, PartialEq)]
pub struct Paquete {
    pub id_paquete: i64,
    pub codigo: String,
    pub nombre: String,
    pub descripcion: Option<String>,
    pub precio_total: Decimal,
    pub activo: bool,
    pub creado_en: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, PartialEq)]
pub struct DetallePaquete {
    pub id_detalle_paquete: i64,
    pub paquete_id: i64,
    pub articulo_id: i64,
    pub cantidad: Decimal,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct NuevoDetallePaquete {
    pub articulo_id: i64,
    pub cantidad: Decimal,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct NuevoPaquete {
    pub codigo: String,
    pub nombre: String,
    pub descripcion: Option<String>,
    pub precio_total: Decimal,
    #[serde(default = "default_true")]
    pub activo: bool,
    #[serde(default)]
    pub detalles: Vec<NuevoDetallePaquete>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ActualizarPaquete {
    pub codigo: String,
    pub nombre: String,
    pub descripcion: Option<String>,
    pub precio_total: Option<Decimal>,
    pub activo: Option<bool>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct PaqueteConDetalles {
    pub paquete: Paquete,
    pub detalles: Vec<DetallePaquete>,
}

fn default_true() -> bool {
    true
}
