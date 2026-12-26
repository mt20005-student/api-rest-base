use std::sync::Arc;
use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};

use crate::{
    application::use_cases::tipos_proveedor_use_case::TipoProveedorCase,
    domain::{
        entities::tipos_proveedor::{ActualizarTipoProveedor, NuevoTipoProveedor, TiposProveedor},
        errors::DomainError,
    },
    presentation::state::AppState,
};

#[axum::debug_handler(state = AppState)]
pub async fn listar_tipo_proveedor(
    State(use_case): State<Arc<TipoProveedorCase>>,
) -> Result<Json<Vec<TiposProveedor>>, DomainError> {
    let lista = use_case.get_all().await?;
    Ok(Json(lista))
}

#[axum::debug_handler(state = AppState)]
pub async fn obtener_tipo_proveedor(
    State(use_case): State<Arc<TipoProveedorCase>>,
    Path(id_tipo_proveedor): Path<i64>,
) -> Result<Json<TiposProveedor>, DomainError> {
    let tipo_proveedor = use_case.get_by_id(id_tipo_proveedor).await?;
    Ok(Json(tipo_proveedor))
}

#[axum::debug_handler(state = AppState)]
pub async fn crear_tipo_proveedor(
    State(use_case): State<Arc<TipoProveedorCase>>,
    Json(payload): Json<NuevoTipoProveedor>,
) -> Result<(StatusCode, Json<TiposProveedor>), DomainError> {
    let creado = use_case.create(payload).await?;
    Ok((StatusCode::CREATED, Json(creado)))
}

#[axum::debug_handler(state = AppState)]
pub async fn actualizar_tipo_proveedor(
    State(use_case): State<Arc<TipoProveedorCase>>,
    Path(id_tipo_proveedor): Path<i64>,
    Json(payload): Json<ActualizarTipoProveedor>,
) -> Result<Json<TiposProveedor>, DomainError> {
    let actualizado = use_case.update(id_tipo_proveedor, payload).await?;
    Ok(Json(actualizado))
}

#[axum::debug_handler(state = AppState)]
pub async fn desactivar_tipo_proveedor(
    State(use_case): State<Arc<TipoProveedorCase>>,
    Path(id_tipo_proveedor): Path<i64>,
) -> Result<Json<TiposProveedor>, DomainError> {
    let desactivado = use_case.soft_delete(id_tipo_proveedor).await?;
    Ok(Json(desactivado))
}

#[axum::debug_handler(state = AppState)]
pub async fn eliminar_tipo_proveedor(
    State(use_case): State<Arc<TipoProveedorCase>>,
    Path(id_tipo_proveedor): Path<i64>,
) -> Result<StatusCode, DomainError> {
    use_case.delete(id_tipo_proveedor).await?;
    Ok(StatusCode::NO_CONTENT)
}
