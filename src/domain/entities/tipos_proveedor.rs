use serde::{Deserialize, Serialize};
use sqlx::{FromRow, types::chrono::{DateTime, Utc}};


#[derive(Debug, Clone, Serialize, Deserialize, FromRow, PartialEq)]
pub struct TiposProveedor{
    pub id_tipo_proveedor: i64,
    pub codigo: String,
    pub nombre: String,
    pub descripcion: Option<String>,
    pub activo: bool,
    pub creado_en: DateTime<Utc>
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, PartialEq)]
pub struct NuevoTipoProveedor{
    pub codigo: String,
    pub nombre: String,
    pub descripcion: Option<String>,
    pub activo: bool,
    pub creado_en: DateTime<Utc>
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, PartialEq)]
pub struct ActualizarTipoProveedor{
    pub codigo: String,
    pub nombre: String,
    pub descripcion: Option<String>,
    pub activo: bool,
}