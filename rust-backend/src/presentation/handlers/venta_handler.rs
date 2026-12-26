use std::sync::Arc;
use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};

use crate::{
    application::use_cases::venta_use_case::VentaUseCase,
    domain::{
        entities::ventas::{ActualizarVenta, NuevaVenta, Venta, VentaConDetalles},
        errors::DomainError,
    },
    presentation::state::AppState,
};

#[axum::debug_handler(state = AppState)]
pub async fn listar_ventas(
    State(use_case): State<Arc<VentaUseCase>>,
) -> Result<Json<Vec<Venta>>, DomainError> {
    Ok(Json(use_case.get_all().await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn obtener_venta(
    State(use_case): State<Arc<VentaUseCase>>,
    Path(id_venta): Path<i64>,
) -> Result<Json<VentaConDetalles>, DomainError> {
    Ok(Json(use_case.get_by_id(id_venta).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn crear_venta(
    State(use_case): State<Arc<VentaUseCase>>,
    Json(payload): Json<NuevaVenta>,
) -> Result<(StatusCode, Json<VentaConDetalles>), DomainError> {
    Ok((StatusCode::CREATED, Json(use_case.create(payload).await?)))
}

#[axum::debug_handler(state = AppState)]
pub async fn actualizar_venta(
    State(use_case): State<Arc<VentaUseCase>>,
    Path(id_venta): Path<i64>,
    Json(payload): Json<ActualizarVenta>,
) -> Result<Json<Venta>, DomainError> {
    Ok(Json(use_case.update(id_venta, payload).await?))
}

#[axum::debug_handler(state = AppState)]
pub async fn eliminar_venta(
    State(use_case): State<Arc<VentaUseCase>>,
    Path(id_venta): Path<i64>,
) -> Result<StatusCode, DomainError> {
    use_case.delete(id_venta).await?;
    Ok(StatusCode::NO_CONTENT)
}
