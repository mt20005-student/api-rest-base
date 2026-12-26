use std::sync::Arc;
use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};

use crate::{
    application::use_cases::tipo_movimiento_use_case::TipoMovimientoUseCase,
    domain::{
        entities::tipos_movimiento::{ActualizarTipoMovimiento, NuevoTipoMovimiento, TipoMovimiento},
        errors::DomainError,
    },
    presentation::state::AppState,
};

#[axum::debug_handler(state = AppState)]
pub async fn listar_tipos_movimiento(
    State(use_case): State<Arc<TipoMovimientoUseCase>>,
) -> Result<Json<Vec<TipoMovimiento>>, DomainError> {
    Ok(Json(use_case.get_all().await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn obtener_tipo_movimiento(
    State(use_case): State<Arc<TipoMovimientoUseCase>>,
    Path(id): Path<i64>,
) -> Result<Json<TipoMovimiento>, DomainError> {
    Ok(Json(use_case.get_by_id(id).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn crear_tipo_movimiento(
    State(use_case): State<Arc<TipoMovimientoUseCase>>,
    Json(payload): Json<NuevoTipoMovimiento>,
) -> Result<(StatusCode, Json<TipoMovimiento>), DomainError> {
    Ok((StatusCode::CREATED, Json(use_case.create(payload).await?)))
}

#[axum::debug_handler(state = AppState)]
pub async fn actualizar_tipo_movimiento(
    State(use_case): State<Arc<TipoMovimientoUseCase>>,
    Path(id): Path<i64>,
    Json(payload): Json<ActualizarTipoMovimiento>,
) -> Result<Json<TipoMovimiento>, DomainError> {
    Ok(Json(use_case.update(id, payload).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn desactivar_tipo_movimiento(
    State(use_case): State<Arc<TipoMovimientoUseCase>>,
    Path(id): Path<i64>,
) -> Result<Json<TipoMovimiento>, DomainError> {
    Ok(Json(use_case.soft_delete(id).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn eliminar_tipo_movimiento(
    State(use_case): State<Arc<TipoMovimientoUseCase>>,
    Path(id): Path<i64>,
) -> Result<StatusCode, DomainError> {
    use_case.delete(id).await?;
    Ok(StatusCode::NO_CONTENT)
}
