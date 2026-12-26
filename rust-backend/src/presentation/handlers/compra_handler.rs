use std::sync::Arc;
use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};

use crate::{
    application::use_cases::compra_use_case::CompraUseCase,
    domain::{
        entities::compras::{ActualizarCompra, Compra, CompraConDetalles, NuevaCompra},
        errors::DomainError,
    },
    presentation::state::AppState,
};

#[axum::debug_handler(state = AppState)]
pub async fn listar_compras(
    State(use_case): State<Arc<CompraUseCase>>,
) -> Result<Json<Vec<Compra>>, DomainError> {
    Ok(Json(use_case.get_all().await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn obtener_compra(
    State(use_case): State<Arc<CompraUseCase>>,
    Path(id_compra): Path<i64>,
) -> Result<Json<CompraConDetalles>, DomainError> {
    Ok(Json(use_case.get_by_id(id_compra).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn crear_compra(
    State(use_case): State<Arc<CompraUseCase>>,
    Json(payload): Json<NuevaCompra>,
) -> Result<(StatusCode, Json<CompraConDetalles>), DomainError> {
    Ok((StatusCode::CREATED, Json(use_case.create(payload).await?)))
}

#[axum::debug_handler(state = AppState)]
pub async fn actualizar_compra(
    State(use_case): State<Arc<CompraUseCase>>,
    Path(id_compra): Path<i64>,
    Json(payload): Json<ActualizarCompra>,
) -> Result<Json<Compra>, DomainError> {
    Ok(Json(use_case.update(id_compra, payload).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn eliminar_compra(
    State(use_case): State<Arc<CompraUseCase>>,
    Path(id_compra): Path<i64>,
) -> Result<StatusCode, DomainError> {
    use_case.delete(id_compra).await?;
    Ok(StatusCode::NO_CONTENT)
}
