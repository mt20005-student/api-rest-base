use serde::{Deserialize, Serialize};
use serde_json::Value;
use sqlx::{types::chrono::{DateTime, Utc}, FromRow};

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, PartialEq)]
pub struct BitacoraAuditoria {
    pub id_bitacora_auditoria: i64,
    pub tabla_afectada: String,
    pub registro_id: i64,
    pub accion_auditoria_id: i64,
    pub usuario_nombre: Option<String>,
    pub datos_anteriores: Option<Value>,
    pub datos_nuevos: Option<Value>,
    pub ocurrido_en: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct NuevaBitacoraAuditoria {
    pub tabla_afectada: String,
    pub registro_id: i64,
    pub accion_auditoria_id: i64,
    pub usuario_nombre: Option<String>,
    pub datos_anteriores: Option<Value>,
    pub datos_nuevos: Option<Value>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct FiltroBitacora {
    pub tabla_afectada: Option<String>,
    pub registro_id: Option<i64>,
    pub accion_auditoria_id: Option<i64>,
}
