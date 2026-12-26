use std::sync::Arc;
use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};

use crate::{
    application::use_cases::conteo_fisico_use_case::ConteoFisicoUseCase,
    domain::{
        entities::conteos_fisicos::{ConteoFisico, ConteoFisicoConDetalles, NuevoConteoFisico},
        errors::DomainError,
    },
    presentation::state::AppState,
};

#[axum::debug_handler(state = AppState)]
pub async fn listar_conteos_fisicos(
    State(use_case): State<Arc<ConteoFisicoUseCase>>,
) -> Result<Json<Vec<ConteoFisico>>, DomainError> {
    Ok(Json(use_case.get_all().await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn obtener_conteo_fisico(
    State(use_case): State<Arc<ConteoFisicoUseCase>>,
    Path(id): Path<i64>,
) -> Result<Json<ConteoFisicoConDetalles>, DomainError> {
    Ok(Json(use_case.get_by_id(id).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn crear_conteo_fisico(
    State(use_case): State<Arc<ConteoFisicoUseCase>>,
    Json(payload): Json<NuevoConteoFisico>,
) -> Result<(StatusCode, Json<ConteoFisicoConDetalles>), DomainError> {
    Ok((StatusCode::CREATED, Json(use_case.create(payload).await?)))
}

#[axum::debug_handler(state = AppState)]
pub async fn aplicar_ajustes_conteo(
    State(use_case): State<Arc<ConteoFisicoUseCase>>,
    Path(id): Path<i64>,
) -> Result<Json<ConteoFisicoConDetalles>, DomainError> {
    Ok(Json(use_case.aplicar_ajustes(id).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn eliminar_conteo_fisico(
    State(use_case): State<Arc<ConteoFisicoUseCase>>,
    Path(id): Path<i64>,
) -> Result<StatusCode, DomainError> {
    use_case.delete(id).await?;
    Ok(StatusCode::NO_CONTENT)
}
