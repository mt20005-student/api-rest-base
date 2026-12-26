use serde::{Deserialize, Serialize};
use sqlx::{types::chrono::{DateTime, Utc}, FromRow};

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, PartialEq)]
pub struct TipoDocumento {
    pub id_tipo_documento: i64,
    pub codigo: String,
    pub nombre: String,
    pub aplica_compras: bool,
    pub aplica_ventas: bool,
    pub activo: bool,
    pub creado_en: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct NuevoTipoDocumento {
    pub codigo: String,
    pub nombre: String,
    #[serde(default = "default_true")]
    pub aplica_compras: bool,
    #[serde(default = "default_true")]
    pub aplica_ventas: bool,
    #[serde(default = "default_true")]
    pub activo: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ActualizarTipoDocumento {
    pub codigo: String,
    pub nombre: String,
    pub aplica_compras: Option<bool>,
    pub aplica_ventas: Option<bool>,
    pub activo: Option<bool>,
}

fn default_true() -> bool {
    true
}
