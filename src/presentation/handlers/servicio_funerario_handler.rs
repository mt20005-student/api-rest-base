use std::sync::Arc;
use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};

use crate::{
    application::use_cases::servicio_funerario_use_case::ServicioFunerarioUseCase,
    domain::{
        entities::servicios_funerarios::{
            ActualizarServicioFunerario, CambiarEstadoServicio, NuevoServicioFunerario,
            ServicioFunerario,
        },
        errors::DomainError,
    },
    presentation::state::AppState,
};

#[axum::debug_handler(state = AppState)]
pub async fn listar_servicios_funerarios(
    State(use_case): State<Arc<ServicioFunerarioUseCase>>,
) -> Result<Json<Vec<ServicioFunerario>>, DomainError> {
    Ok(Json(use_case.get_all().await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn obtener_servicio_funerario(
    State(use_case): State<Arc<ServicioFunerarioUseCase>>,
    Path(id): Path<i64>,
) -> Result<Json<ServicioFunerario>, DomainError> {
    Ok(Json(use_case.get_by_id(id).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn crear_servicio_funerario(
    State(use_case): State<Arc<ServicioFunerarioUseCase>>,
    Json(payload): Json<NuevoServicioFunerario>,
) -> Result<(StatusCode, Json<ServicioFunerario>), DomainError> {
    Ok((StatusCode::CREATED, Json(use_case.create(payload).await?)))
}

#[axum::debug_handler(state = AppState)]
pub async fn actualizar_servicio_funerario(
    State(use_case): State<Arc<ServicioFunerarioUseCase>>,
    Path(id): Path<i64>,
    Json(payload): Json<ActualizarServicioFunerario>,
) -> Result<Json<ServicioFunerario>, DomainError> {
    Ok(Json(use_case.update(id, payload).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn cambiar_estado_servicio(
    State(use_case): State<Arc<ServicioFunerarioUseCase>>,
    Path(id): Path<i64>,
    Json(payload): Json<CambiarEstadoServicio>,
) -> Result<Json<ServicioFunerario>, DomainError> {
    Ok(Json(use_case.cambiar_estado(id, payload).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn eliminar_servicio_funerario(
    State(use_case): State<Arc<ServicioFunerarioUseCase>>,
    Path(id): Path<i64>,
) -> Result<StatusCode, DomainError> {
    use_case.delete(id).await?;
    Ok(StatusCode::NO_CONTENT)
}
