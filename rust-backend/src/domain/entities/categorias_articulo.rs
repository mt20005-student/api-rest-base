use serde::{Deserialize, Serialize};
use sqlx::{types::chrono::{DateTime, Utc}, FromRow};

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, PartialEq)]
pub struct CategoriaArticulo {
    pub id_categoria_articulo: i64,
    pub codigo: String,
    pub nombre: String,
    pub descripcion: Option<String>,
    pub activo: bool,
    pub creado_en: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct NuevaCategoriaArticulo {
    pub codigo: String,
    pub nombre: String,
    pub descripcion: Option<String>,
    #[serde(default = "default_activo")]
    pub activo: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ActualizarCategoriaArticulo {
    pub codigo: String,
    pub nombre: String,
    pub descripcion: Option<String>,
    pub activo: Option<bool>,
}

fn default_activo() -> bool {
    true
}
