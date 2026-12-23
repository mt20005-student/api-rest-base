use serde::{Deserialize, Serialize};
use sqlx::{FromRow, types::chrono::{DateTime, Utc}};
use chrono::NaiveDate;


#[derive(Debug, Clone, Serialize, Deserialize, FromRow, PartialEq)]
pub struct proveedores{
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


#[derive(Debug, Clone, Serialize, Deserialize, FromRow, PartialEq )]
pub struct NuevoProveedor {
    pub nrc: String,
    pub nombre: String,
    pub tipo_proveedor_id: i64,
    pub telefono: Option<String>,
    pub correo: Option<String>,
    pub direccion: Option<String>,
    pub activo: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, PartialEq )]
pub struct actualizarProveedor {
    pub nrc: String,
    pub nombre: String,
    pub tipo_proveedor_id: i64,
    pub telefono: Option<String>,
    pub correo: Option<String>,
    pub direccion: Option<String>,
    pub activo: bool,
}