use serde::{Deserialize, Serialize};
use sqlx::{types::chrono::{DateTime, Utc}, FromRow};

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, PartialEq)]
pub struct UnidadMedida {
    pub id_unidad_medida: i64,
    pub codigo: String,
    pub nombre: String,
    pub abreviatura: String,
    pub activo: bool,
    pub creado_en: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct NuevaUnidadMedida {
    pub codigo: String,
    pub nombre: String,
    pub abreviatura: String,
    #[serde(default = "default_activo")]
    pub activo: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ActualizarUnidadMedida {
    pub codigo: String,
    pub nombre: String,
    pub abreviatura: String,
    pub activo: Option<bool>,
}

fn default_activo() -> bool {
    true
}
