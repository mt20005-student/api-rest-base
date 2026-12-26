use std::sync::Arc;
use axum::{
    extract::{Path, Query, State},
    http::StatusCode,
    Json,
};

use crate::{
    application::use_cases::bitacora_auditoria_use_case::BitacoraAuditoriaUseCase,
    domain::{
        entities::bitacora_auditoria::{BitacoraAuditoria, FiltroBitacora, NuevaBitacoraAuditoria},
        errors::DomainError,
    },
    presentation::state::AppState,
};

#[axum::debug_handler(state = AppState)]
pub async fn listar_bitacora(
    State(use_case): State<Arc<BitacoraAuditoriaUseCase>>,
    Query(filtro): Query<FiltroBitacora>,
) -> Result<Json<Vec<BitacoraAuditoria>>, DomainError> {
    Ok(Json(use_case.get_all(filtro).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn obtener_bitacora(
    State(use_case): State<Arc<BitacoraAuditoriaUseCase>>,
    Path(id): Path<i64>,
) -> Result<Json<BitacoraAuditoria>, DomainError> {
    Ok(Json(use_case.get_by_id(id).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn registrar_bitacora(
    State(use_case): State<Arc<BitacoraAuditoriaUseCase>>,
    Json(payload): Json<NuevaBitacoraAuditoria>,
) -> Result<(StatusCode, Json<BitacoraAuditoria>), DomainError> {
    Ok((StatusCode::CREATED, Json(use_case.create(payload).await?)))
}
