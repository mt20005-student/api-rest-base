use rust_decimal::Decimal;
use serde::{Deserialize, Serialize};
use sqlx::{types::chrono::{DateTime, NaiveDate, Utc}, FromRow};

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, PartialEq)]
pub struct ConteoFisico {
    pub id_conteo_fisico: i64,
    pub fecha_conteo: NaiveDate,
    pub responsable: Option<String>,
    pub observaciones: Option<String>,
    pub creado_en: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, PartialEq)]
pub struct DetalleConteoFisico {
    pub id_detalle_conteo_fisico: i64,
    pub conteo_id: i64,
    pub articulo_id: i64,
    pub existencia_sistema: Decimal,
    pub conteo_fisico: Decimal,
    pub diferencia: Decimal,
    pub ajuste_aplicado: bool,
    pub motivo_diferencia: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct NuevoDetalleConteoFisico {
    pub articulo_id: i64,
    pub conteo_fisico: Decimal,
    pub motivo_diferencia: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct NuevoConteoFisico {
    pub fecha_conteo: NaiveDate,
    pub responsable: Option<String>,
    pub observaciones: Option<String>,
    pub detalles: Vec<NuevoDetalleConteoFisico>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ConteoFisicoConDetalles {
    pub conteo: ConteoFisico,
    pub detalles: Vec<DetalleConteoFisico>,
}
