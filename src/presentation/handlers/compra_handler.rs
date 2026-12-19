use std::sync::Arc;
use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};


use crate::{
    application::use_cases::{self, compra_use_case::CompraUseCase}, domain::{
        entities::compras::{ActualizarCompra, Compras, NuevaCompra}, errors::DomainError,
    },
    presentation::state::AppState,
};

#[axum::debug_handler(state = AppState)]
pub async fn listar_compras(
    State(use_case): State<Arc<CompraUseCase>>,
) -> Result<Json<Vec<Compras>>, DomainError>{
    let lista = use_case.get_all().await?;
    Ok(Json(lista))
}

pub async fn obtener_compra(
    State(use_case): State<Arc<CompraUseCase>>,
    Path(id_compra): Path<i64>,
) -> Result<Json<Compras>, DomainError>{
    let compra=use_case.get_by_id(id_compra).await?;
    Ok(Json(compra))
}

pub async fn crear_compra(
    State(use_case): State<Arc<CompraUseCase>>,
    Json(payload): Json<NuevaCompra>,
) -> Result<(StatusCode, Json<NuevaCompra>), DomainError>{
    let creado=use_case.create(payload).await?;
    Ok((StatusCode::CREATED, Json(creado)))
}

pub async fn actualizar_compra(
    State(use_case): State<Arc<CompraUseCase>>,
    Path(id_compra): Path<i64>,
    Json(payload): Json<ActualizarCompra>,
) -> Result<Json<ActualizarCompra>, DomainError> {
    let actualizado = use_case.update(id_compra, payload).await?;
    Ok(Json(actualizado))
}

pub async fn eliminar_compra(
    State(use_case): State<Arc<CompraUseCase>>,
    Path(id_compra): Path<i64>,
) -> Result<StatusCode, DomainError>{
    use_case.delete(id_compra).await?;
    Ok(StatusCode::NO_CONTENT)
}



