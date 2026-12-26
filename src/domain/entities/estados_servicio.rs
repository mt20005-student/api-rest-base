use serde::{Deserialize, Serialize};
use sqlx::{types::chrono::{DateTime, Utc}, FromRow};

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, PartialEq)]
pub struct EstadoServicio {
    pub id_estado_servicio: i64,
    pub codigo: String,
    pub nombre: String,
    pub orden_flujo: i16,
    pub es_final: bool,
    pub activo: bool,
    pub creado_en: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct NuevoEstadoServicio {
    pub codigo: String,
    pub nombre: String,
    #[serde(default = "default_orden")]
    pub orden_flujo: i16,
    #[serde(default)]
    pub es_final: bool,
    #[serde(default = "default_true")]
    pub activo: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ActualizarEstadoServicio {
    pub codigo: String,
    pub nombre: String,
    pub orden_flujo: Option<i16>,
    pub es_final: Option<bool>,
    pub activo: Option<bool>,
}

fn default_orden() -> i16 {
    1
}

fn default_true() -> bool {
    true
}
