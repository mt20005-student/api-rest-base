use std::sync::Arc;
use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};

use crate::{
    application::use_cases::tipo_documento_use_case::TipoDocumentoUseCase,
    domain::{
        entities::tipos_documento::{ActualizarTipoDocumento, NuevoTipoDocumento, TipoDocumento},
        errors::DomainError,
    },
    presentation::state::AppState,
};

#[axum::debug_handler(state = AppState)]
pub async fn listar_tipos_documento(
    State(use_case): State<Arc<TipoDocumentoUseCase>>,
) -> Result<Json<Vec<TipoDocumento>>, DomainError> {
    Ok(Json(use_case.get_all().await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn obtener_tipo_documento(
    State(use_case): State<Arc<TipoDocumentoUseCase>>,
    Path(id): Path<i64>,
) -> Result<Json<TipoDocumento>, DomainError> {
    Ok(Json(use_case.get_by_id(id).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn crear_tipo_documento(
    State(use_case): State<Arc<TipoDocumentoUseCase>>,
    Json(payload): Json<NuevoTipoDocumento>,
) -> Result<(StatusCode, Json<TipoDocumento>), DomainError> {
    Ok((StatusCode::CREATED, Json(use_case.create(payload).await?)))
}

#[axum::debug_handler(state = AppState)]
pub async fn actualizar_tipo_documento(
    State(use_case): State<Arc<TipoDocumentoUseCase>>,
    Path(id): Path<i64>,
    Json(payload): Json<ActualizarTipoDocumento>,
) -> Result<Json<TipoDocumento>, DomainError> {
    Ok(Json(use_case.update(id, payload).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn desactivar_tipo_documento(
    State(use_case): State<Arc<TipoDocumentoUseCase>>,
    Path(id): Path<i64>,
) -> Result<Json<TipoDocumento>, DomainError> {
    Ok(Json(use_case.soft_delete(id).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn eliminar_tipo_documento(
    State(use_case): State<Arc<TipoDocumentoUseCase>>,
    Path(id): Path<i64>,
) -> Result<StatusCode, DomainError> {
    use_case.delete(id).await?;
    Ok(StatusCode::NO_CONTENT)
}
