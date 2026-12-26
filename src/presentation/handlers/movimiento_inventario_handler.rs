use std::sync::Arc;
use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};

use crate::{
    application::use_cases::movimiento_inventario_use_case::MovimientoInventarioUseCase,
    domain::{
        entities::movimientos_inventario::{MovimientoInventario, NuevoMovimientoInventario},
        errors::DomainError,
    },
    presentation::state::AppState,
};

#[axum::debug_handler(state = AppState)]
pub async fn listar_movimientos(
    State(use_case): State<Arc<MovimientoInventarioUseCase>>,
) -> Result<Json<Vec<MovimientoInventario>>, DomainError> {
    Ok(Json(use_case.get_all().await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn listar_kardex_articulo(
    State(use_case): State<Arc<MovimientoInventarioUseCase>>,
    Path(articulo_id): Path<i64>,
) -> Result<Json<Vec<MovimientoInventario>>, DomainError> {
    Ok(Json(use_case.get_by_articulo(articulo_id).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn obtener_movimiento(
    State(use_case): State<Arc<MovimientoInventarioUseCase>>,
    Path(id): Path<i64>,
) -> Result<Json<MovimientoInventario>, DomainError> {
    Ok(Json(use_case.get_by_id(id).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn crear_movimiento(
    State(use_case): State<Arc<MovimientoInventarioUseCase>>,
    Json(payload): Json<NuevoMovimientoInventario>,
) -> Result<(StatusCode, Json<MovimientoInventario>), DomainError> {
    Ok((StatusCode::CREATED, Json(use_case.create(payload).await?)))
}
