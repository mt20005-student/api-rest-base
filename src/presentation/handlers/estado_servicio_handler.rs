use std::sync::Arc;
use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};

use crate::{
    application::use_cases::estado_servicio_use_case::EstadoServicioUseCase,
    domain::{
        entities::estados_servicio::{ActualizarEstadoServicio, EstadoServicio, NuevoEstadoServicio},
        errors::DomainError,
    },
    presentation::state::AppState,
};

#[axum::debug_handler(state = AppState)]
pub async fn listar_estados_servicio(
    State(use_case): State<Arc<EstadoServicioUseCase>>,
) -> Result<Json<Vec<EstadoServicio>>, DomainError> {
    Ok(Json(use_case.get_all().await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn obtener_estado_servicio(
    State(use_case): State<Arc<EstadoServicioUseCase>>,
    Path(id): Path<i64>,
) -> Result<Json<EstadoServicio>, DomainError> {
    Ok(Json(use_case.get_by_id(id).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn crear_estado_servicio(
    State(use_case): State<Arc<EstadoServicioUseCase>>,
    Json(payload): Json<NuevoEstadoServicio>,
) -> Result<(StatusCode, Json<EstadoServicio>), DomainError> {
    Ok((StatusCode::CREATED, Json(use_case.create(payload).await?)))
}

#[axum::debug_handler(state = AppState)]
pub async fn actualizar_estado_servicio(
    State(use_case): State<Arc<EstadoServicioUseCase>>,
    Path(id): Path<i64>,
    Json(payload): Json<ActualizarEstadoServicio>,
) -> Result<Json<EstadoServicio>, DomainError> {
    Ok(Json(use_case.update(id, payload).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn desactivar_estado_servicio(
    State(use_case): State<Arc<EstadoServicioUseCase>>,
    Path(id): Path<i64>,
) -> Result<Json<EstadoServicio>, DomainError> {
    Ok(Json(use_case.soft_delete(id).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn eliminar_estado_servicio(
    State(use_case): State<Arc<EstadoServicioUseCase>>,
    Path(id): Path<i64>,
) -> Result<StatusCode, DomainError> {
    use_case.delete(id).await?;
    Ok(StatusCode::NO_CONTENT)
}
