use serde::{Deserialize, Serialize};
use sqlx::{types::chrono::{DateTime, Utc}, FromRow};

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, PartialEq)]
pub struct TipoMovimiento {
    pub id_tipo_movimiento: i64,
    pub codigo: String,
    pub nombre: String,
    pub naturaleza: String,
    pub es_sistema: bool,
    pub activo: bool,
    pub creado_en: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct NuevoTipoMovimiento {
    pub codigo: String,
    pub nombre: String,
    pub naturaleza: String,
    #[serde(default)]
    pub es_sistema: bool,
    #[serde(default = "default_true")]
    pub activo: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ActualizarTipoMovimiento {
    pub codigo: String,
    pub nombre: String,
    pub naturaleza: String,
    pub es_sistema: Option<bool>,
    pub activo: Option<bool>,
}

fn default_true() -> bool {
    true
}
