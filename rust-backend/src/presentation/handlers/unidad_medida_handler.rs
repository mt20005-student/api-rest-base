use std::sync::Arc;
use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};

use crate::{
    application::use_cases::unidad_medida_use_case::UnidadMedidaUseCase,
    domain::{
        entities::unidades_medida::{ActualizarUnidadMedida, NuevaUnidadMedida, UnidadMedida},
        errors::DomainError,
    },
    presentation::state::AppState,
};

#[axum::debug_handler(state = AppState)]
pub async fn listar_unidades_medida(
    State(use_case): State<Arc<UnidadMedidaUseCase>>,
) -> Result<Json<Vec<UnidadMedida>>, DomainError> {
    Ok(Json(use_case.get_all().await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn obtener_unidad_medida(
    State(use_case): State<Arc<UnidadMedidaUseCase>>,
    Path(id): Path<i64>,
) -> Result<Json<UnidadMedida>, DomainError> {
    Ok(Json(use_case.get_by_id(id).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn crear_unidad_medida(
    State(use_case): State<Arc<UnidadMedidaUseCase>>,
    Json(payload): Json<NuevaUnidadMedida>,
) -> Result<(StatusCode, Json<UnidadMedida>), DomainError> {
    Ok((StatusCode::CREATED, Json(use_case.create(payload).await?)))
}

#[axum::debug_handler(state = AppState)]
pub async fn actualizar_unidad_medida(
    State(use_case): State<Arc<UnidadMedidaUseCase>>,
    Path(id): Path<i64>,
    Json(payload): Json<ActualizarUnidadMedida>,
) -> Result<Json<UnidadMedida>, DomainError> {
    Ok(Json(use_case.update(id, payload).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn desactivar_unidad_medida(
    State(use_case): State<Arc<UnidadMedidaUseCase>>,
    Path(id): Path<i64>,
) -> Result<Json<UnidadMedida>, DomainError> {
    Ok(Json(use_case.soft_delete(id).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn eliminar_unidad_medida(
    State(use_case): State<Arc<UnidadMedidaUseCase>>,
    Path(id): Path<i64>,
) -> Result<StatusCode, DomainError> {
    use_case.delete(id).await?;
    Ok(StatusCode::NO_CONTENT)
}
