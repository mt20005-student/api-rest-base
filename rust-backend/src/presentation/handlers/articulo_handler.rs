use std::sync::Arc;
use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};

use crate::{
    application::use_cases::articulo_use_case::ArticuloUseCase,
    domain::{
        entities::articulos::{
            ActualizarArticulo, Articulo, NuevoArticulo, VistaResumenExistencias,
        },
        errors::DomainError,
    },
    presentation::state::AppState,
};

#[axum::debug_handler(state = AppState)]
pub async fn listar_articulos(
    State(use_case): State<Arc<ArticuloUseCase>>,
) -> Result<Json<Vec<Articulo>>, DomainError> {
    Ok(Json(use_case.get_all().await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn obtener_articulo(
    State(use_case): State<Arc<ArticuloUseCase>>,
    Path(id): Path<i64>,
) -> Result<Json<Articulo>, DomainError> {
    Ok(Json(use_case.get_by_id(id).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn resumen_existencias(
    State(use_case): State<Arc<ArticuloUseCase>>,
) -> Result<Json<Vec<VistaResumenExistencias>>, DomainError> {
    Ok(Json(use_case.get_resumen_existencias().await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn alertas_stock_bajo(
    State(use_case): State<Arc<ArticuloUseCase>>,
) -> Result<Json<Vec<VistaResumenExistencias>>, DomainError> {
    Ok(Json(use_case.get_alertas_stock_bajo().await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn crear_articulo(
    State(use_case): State<Arc<ArticuloUseCase>>,
    Json(payload): Json<NuevoArticulo>,
) -> Result<(StatusCode, Json<Articulo>), DomainError> {
    Ok((StatusCode::CREATED, Json(use_case.create(payload).await?)))
}

#[axum::debug_handler(state = AppState)]
pub async fn actualizar_articulo(
    State(use_case): State<Arc<ArticuloUseCase>>,
    Path(id): Path<i64>,
    Json(payload): Json<ActualizarArticulo>,
) -> Result<Json<Articulo>, DomainError> {
    Ok(Json(use_case.update(id, payload).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn desactivar_articulo(
    State(use_case): State<Arc<ArticuloUseCase>>,
    Path(id): Path<i64>,
) -> Result<Json<Articulo>, DomainError> {
    Ok(Json(use_case.soft_delete(id).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn eliminar_articulo(
    State(use_case): State<Arc<ArticuloUseCase>>,
    Path(id): Path<i64>,
) -> Result<StatusCode, DomainError> {
    use_case.delete(id).await?;
    Ok(StatusCode::NO_CONTENT)
}
