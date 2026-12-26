use std::sync::Arc;
use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};

use crate::{
    application::use_cases::paquete_use_case::PaqueteUseCase,
    domain::{
        entities::paquetes::{
            ActualizarPaquete, DetallePaquete, NuevoDetallePaquete, NuevoPaquete, Paquete,
            PaqueteConDetalles,
        },
        errors::DomainError,
    },
    presentation::state::AppState,
};

#[axum::debug_handler(state = AppState)]
pub async fn listar_paquetes(
    State(use_case): State<Arc<PaqueteUseCase>>,
) -> Result<Json<Vec<Paquete>>, DomainError> {
    Ok(Json(use_case.get_all().await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn obtener_paquete(
    State(use_case): State<Arc<PaqueteUseCase>>,
    Path(id): Path<i64>,
) -> Result<Json<PaqueteConDetalles>, DomainError> {
    Ok(Json(use_case.get_by_id(id).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn crear_paquete(
    State(use_case): State<Arc<PaqueteUseCase>>,
    Json(payload): Json<NuevoPaquete>,
) -> Result<(StatusCode, Json<PaqueteConDetalles>), DomainError> {
    Ok((StatusCode::CREATED, Json(use_case.create(payload).await?)))
}

#[axum::debug_handler(state = AppState)]
pub async fn actualizar_paquete(
    State(use_case): State<Arc<PaqueteUseCase>>,
    Path(id): Path<i64>,
    Json(payload): Json<ActualizarPaquete>,
) -> Result<Json<Paquete>, DomainError> {
    Ok(Json(use_case.update(id, payload).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn agregar_detalle_paquete(
    State(use_case): State<Arc<PaqueteUseCase>>,
    Path(id): Path<i64>,
    Json(payload): Json<NuevoDetallePaquete>,
) -> Result<(StatusCode, Json<DetallePaquete>), DomainError> {
    Ok((StatusCode::CREATED, Json(use_case.add_detalle(id, payload).await?)))
}

#[axum::debug_handler(state = AppState)]
pub async fn eliminar_detalle_paquete(
    State(use_case): State<Arc<PaqueteUseCase>>,
    Path((id, detalle_id)): Path<(i64, i64)>,
) -> Result<StatusCode, DomainError> {
    use_case.remove_detalle(id, detalle_id).await?;
    Ok(StatusCode::NO_CONTENT)
}

#[axum::debug_handler(state = AppState)]
pub async fn desactivar_paquete(
    State(use_case): State<Arc<PaqueteUseCase>>,
    Path(id): Path<i64>,
) -> Result<Json<Paquete>, DomainError> {
    Ok(Json(use_case.soft_delete(id).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn eliminar_paquete(
    State(use_case): State<Arc<PaqueteUseCase>>,
    Path(id): Path<i64>,
) -> Result<StatusCode, DomainError> {
    use_case.delete(id).await?;
    Ok(StatusCode::NO_CONTENT)
}
