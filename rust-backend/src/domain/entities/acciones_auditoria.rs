use serde::{Deserialize, Serialize};
use sqlx::{types::chrono::{DateTime, Utc}, FromRow};

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, PartialEq)]
pub struct AccionAuditoria {
    pub id_accion_auditoria: i64,
    pub codigo: String,
    pub nombre: String,
    pub activo: bool,
    pub creado_en: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct NuevaAccionAuditoria {
    pub codigo: String,
    pub nombre: String,
    #[serde(default = "default_true")]
    pub activo: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ActualizarAccionAuditoria {
    pub codigo: String,
    pub nombre: String,
    pub activo: Option<bool>,
}

fn default_true() -> bool {
    true
}
