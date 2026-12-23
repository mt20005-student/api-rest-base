use axum::{
    routing::{get, patch, post},
    Json, Router,
};
use serde_json::json;
use tower_http::{cors::CorsLayer, trace::TraceLayer};

use crate::presentation::{
    handlers::{proveedor_handler, user_handler, compra_handler, tipo_proveedor_handler},
    state::AppState,
};

pub fn create_router(state: AppState) -> Router {
    let user_routes = Router::new()
        .route("/", post(user_handler::create_user))
        .route("/{id}", get(user_handler::get_user));

    let proveedor_routes = Router::new()
        .route(
            "/",
            get(proveedor_handler::listar_proveedores)
                .post(proveedor_handler::crear_proveedor),
        )
        .route(
            "/{id}",
            get(proveedor_handler::obtener_proveedor)
                .patch(proveedor_handler::actualizar_proveedor),
        );

    let compra_routes = Router::new()
        .route(
            "/", 
            get(compra_handler::listar_compras)
            .post(compra_handler::crear_compra),
        )
        .route(
            "/{id}",
            get(compra_handler::obtener_compra) 
            .patch(compra_handler::actualizar_compra),
        );

    let tipo_proveedor = Router::new()
        .route(
            "/",
            get(tipo_proveedor_handler::listar_tipo_proveedor)
            .post(tipo_proveedor_handler::crear_tipo_proveedor),
        )
        .route(
            "/{id}",
            get(tipo_proveedor_handler::obtener_tipo_proveedor)
            .patch(tipo_proveedor_handler::actualizar_tipo_proveedor)
        );

    let api_v1 = Router::new()
        .nest("/users", user_routes)
        .nest("/proveedores", proveedor_routes)
        .nest("/compras", compra_routes)
        .nest("/tipos_proveedor", tipo_proveedor);

    Router::new()
        .route("/health", get(|| async { Json(json!({"status": "ok"})) }))
        .nest("/api/v1", api_v1)
        .layer(TraceLayer::new_for_http())
        .layer(CorsLayer::permissive())
        .with_state(state)
}