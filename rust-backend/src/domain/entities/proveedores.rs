use serde::{Deserialize, Serialize};
use sqlx::{types::chrono::{DateTime, Utc}, FromRow};

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, PartialEq)]
pub struct Proveedor {
    pub id_proveedor: i64,
    pub nrc: String,
    pub nombre: String,
    pub tipo_proveedor_id: i64,
    pub telefono: Option<String>,
    pub correo: Option<String>,
    pub direccion: Option<String>,
    pub activo: bool,
    pub creado_en: DateTime<Utc>,
    pub actualizado_en: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct NuevoProveedor {
    pub nrc: String,
    pub nombre: String,
    pub tipo_proveedor_id: i64,
    pub telefono: Option<String>,
    pub correo: Option<String>,
    pub direccion: Option<String>,
    #[serde(default = "default_activo")]
    pub activo: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ActualizarProveedor {
    pub nrc: String,
    pub nombre: String,
    pub tipo_proveedor_id: Option<i64>,
    pub telefono: Option<String>,
    pub correo: Option<String>,
    pub direccion: Option<String>,
    pub activo: Option<bool>,
}

fn default_activo() -> bool {
    true
}
