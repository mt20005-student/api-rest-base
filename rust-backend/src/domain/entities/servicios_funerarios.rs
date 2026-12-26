use serde::{Deserialize, Serialize};
use sqlx::{types::chrono::{DateTime, NaiveDate, Utc}, FromRow};

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, PartialEq)]
pub struct ServicioFunerario {
    pub id_servicio_funerario: i64,
    pub codigo_servicio: String,
    pub nombre_fallecido: String,
    pub nombre_responsable: String,
    pub telefono_contacto: Option<String>,
    pub fecha_fallecimiento: Option<NaiveDate>,
    pub fecha_velacion: Option<NaiveDate>,
    pub lugar_velacion: Option<String>,
    pub destino_final: Option<String>,
    pub estado_servicio_id: i64,
    pub observaciones: Option<String>,
    pub creado_en: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct NuevoServicioFunerario {
    pub codigo_servicio: String,
    pub nombre_fallecido: String,
    pub nombre_responsable: String,
    pub telefono_contacto: Option<String>,
    pub fecha_fallecimiento: Option<NaiveDate>,
    pub fecha_velacion: Option<NaiveDate>,
    pub lugar_velacion: Option<String>,
    pub destino_final: Option<String>,
    pub estado_servicio_id: i64,
    pub observaciones: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ActualizarServicioFunerario {
    pub codigo_servicio: String,
    pub nombre_fallecido: String,
    pub nombre_responsable: String,
    pub telefono_contacto: Option<String>,
    pub fecha_fallecimiento: Option<NaiveDate>,
    pub fecha_velacion: Option<NaiveDate>,
    pub lugar_velacion: Option<String>,
    pub destino_final: Option<String>,
    pub estado_servicio_id: Option<i64>,
    pub observaciones: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct CambiarEstadoServicio {
    pub estado_servicio_id: i64,
    pub observaciones: Option<String>,
}
