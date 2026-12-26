use std::sync::Arc;
use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};

use crate::{
    application::use_cases::categoria_articulo_use_case::CategoriaArticuloUseCase,
    domain::{
        entities::categorias_articulo::{
            ActualizarCategoriaArticulo, CategoriaArticulo, NuevaCategoriaArticulo,
        },
        errors::DomainError,
    },
    presentation::state::AppState,
};

#[axum::debug_handler(state = AppState)]
pub async fn listar_categorias_articulo(
    State(use_case): State<Arc<CategoriaArticuloUseCase>>,
) -> Result<Json<Vec<CategoriaArticulo>>, DomainError> {
    Ok(Json(use_case.get_all().await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn obtener_categoria_articulo(
    State(use_case): State<Arc<CategoriaArticuloUseCase>>,
    Path(id): Path<i64>,
) -> Result<Json<CategoriaArticulo>, DomainError> {
    Ok(Json(use_case.get_by_id(id).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn crear_categoria_articulo(
    State(use_case): State<Arc<CategoriaArticuloUseCase>>,
    Json(payload): Json<NuevaCategoriaArticulo>,
) -> Result<(StatusCode, Json<CategoriaArticulo>), DomainError> {
    Ok((StatusCode::CREATED, Json(use_case.create(payload).await?)))
}

#[axum::debug_handler(state = AppState)]
pub async fn actualizar_categoria_articulo(
    State(use_case): State<Arc<CategoriaArticuloUseCase>>,
    Path(id): Path<i64>,
    Json(payload): Json<ActualizarCategoriaArticulo>,
) -> Result<Json<CategoriaArticulo>, DomainError> {
    Ok(Json(use_case.update(id, payload).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn desactivar_categoria_articulo(
    State(use_case): State<Arc<CategoriaArticuloUseCase>>,
    Path(id): Path<i64>,
) -> Result<Json<CategoriaArticulo>, DomainError> {
    Ok(Json(use_case.soft_delete(id).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn eliminar_categoria_articulo(
    State(use_case): State<Arc<CategoriaArticuloUseCase>>,
    Path(id): Path<i64>,
) -> Result<StatusCode, DomainError> {
    use_case.delete(id).await?;
    Ok(StatusCode::NO_CONTENT)
}
