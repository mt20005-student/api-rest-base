use std::sync::Arc;
use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};

use crate::{
    application::use_cases::accion_auditoria_use_case::AccionAuditoriaUseCase,
    domain::{
        entities::acciones_auditoria::{
            AccionAuditoria, ActualizarAccionAuditoria, NuevaAccionAuditoria,
        },
        errors::DomainError,
    },
    presentation::state::AppState,
};

#[axum::debug_handler(state = AppState)]
pub async fn listar_acciones_auditoria(
    State(use_case): State<Arc<AccionAuditoriaUseCase>>,
) -> Result<Json<Vec<AccionAuditoria>>, DomainError> {
    Ok(Json(use_case.get_all().await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn obtener_accion_auditoria(
    State(use_case): State<Arc<AccionAuditoriaUseCase>>,
    Path(id): Path<i64>,
) -> Result<Json<AccionAuditoria>, DomainError> {
    Ok(Json(use_case.get_by_id(id).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn crear_accion_auditoria(
    State(use_case): State<Arc<AccionAuditoriaUseCase>>,
    Json(payload): Json<NuevaAccionAuditoria>,
) -> Result<(StatusCode, Json<AccionAuditoria>), DomainError> {
    Ok((StatusCode::CREATED, Json(use_case.create(payload).await?)))
}

#[axum::debug_handler(state = AppState)]
pub async fn actualizar_accion_auditoria(
    State(use_case): State<Arc<AccionAuditoriaUseCase>>,
    Path(id): Path<i64>,
    Json(payload): Json<ActualizarAccionAuditoria>,
) -> Result<Json<AccionAuditoria>, DomainError> {
    Ok(Json(use_case.update(id, payload).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn desactivar_accion_auditoria(
    State(use_case): State<Arc<AccionAuditoriaUseCase>>,
    Path(id): Path<i64>,
) -> Result<Json<AccionAuditoria>, DomainError> {
    Ok(Json(use_case.soft_delete(id).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn eliminar_accion_auditoria(
    State(use_case): State<Arc<AccionAuditoriaUseCase>>,
    Path(id): Path<i64>,
) -> Result<StatusCode, DomainError> {
    use_case.delete(id).await?;
    Ok(StatusCode::NO_CONTENT)
}
