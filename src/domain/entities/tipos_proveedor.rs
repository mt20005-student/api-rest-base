use serde::{Deserialize, Serialize};
use sqlx::{types::chrono::{DateTime, Utc}, FromRow};

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, PartialEq)]
pub struct TiposProveedor {
    pub id_tipo_proveedor: i64,
    pub codigo: String,
    pub nombre: String,
    pub descripcion: Option<String>,
    pub activo: bool,
    pub creado_en: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct NuevoTipoProveedor {
    pub codigo: String,
    pub nombre: String,
    pub descripcion: Option<String>,
    #[serde(default = "default_activo")]
    pub activo: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ActualizarTipoProveedor {
    pub codigo: String,
    pub nombre: String,
    pub descripcion: Option<String>,
    pub activo: Option<bool>,
}

fn default_activo() -> bool {
    true
}
