use std::sync::Arc;
use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};

use crate::{
    application::use_cases::proveedor_use_case::ProveedorUseCase,
    domain::{
        entities::proveedores::{ActualizarProveedor, NuevoProveedor, Proveedor},
        errors::DomainError,
    },
    presentation::state::AppState,
};

#[axum::debug_handler(state = AppState)]
pub async fn listar_proveedores(
    State(use_case): State<Arc<ProveedorUseCase>>,
) -> Result<Json<Vec<Proveedor>>, DomainError> {
    let lista = use_case.get_all().await?;
    Ok(Json(lista))
}

#[axum::debug_handler(state = AppState)]
pub async fn obtener_proveedor(
    State(use_case): State<Arc<ProveedorUseCase>>,
    Path(id): Path<i64>,
) -> Result<Json<Proveedor>, DomainError> {
    let proveedor = use_case.get_by_id(id).await?;
    Ok(Json(proveedor))
}

#[axum::debug_handler(state = AppState)]
pub async fn crear_proveedor(
    State(use_case): State<Arc<ProveedorUseCase>>,
    Json(payload): Json<NuevoProveedor>,
) -> Result<(StatusCode, Json<Proveedor>), DomainError> {
    let creado = use_case.create(payload).await?;
    Ok((StatusCode::CREATED, Json(creado)))
}

#[axum::debug_handler(state = AppState)]
pub async fn actualizar_proveedor(
    State(use_case): State<Arc<ProveedorUseCase>>,
    Path(id): Path<i64>,
    Json(payload): Json<ActualizarProveedor>,
) -> Result<Json<Proveedor>, DomainError> {
    let actualizado = use_case.update(id, payload).await?;
    Ok(Json(actualizado))
}

#[axum::debug_handler(state = AppState)]
pub async fn desactivar_proveedor(
    State(use_case): State<Arc<ProveedorUseCase>>,
    Path(id): Path<i64>,
) -> Result<Json<Proveedor>, DomainError> {
    let desactivado = use_case.soft_delete(id).await?;
    Ok(Json(desactivado))
}

#[axum::debug_handler(state = AppState)]
pub async fn eliminar_proveedor(
    State(use_case): State<Arc<ProveedorUseCase>>,
    Path(id): Path<i64>,
) -> Result<StatusCode, DomainError> {
    use_case.delete(id).await?;
    Ok(StatusCode::NO_CONTENT)
}
