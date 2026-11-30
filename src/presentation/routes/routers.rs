use axum::{routing::{get, post}, Json, Router};
use serde_json::json;
use tower_http::{cors::CorsLayer, trace::TraceLayer};

use crate::{domain::entities::user, presentation::{handlers::user_handler, state::{self, AppState}}};

pub fn create_router(state: AppState) -> Router {
    let user_routes = Router::new()
        .route("/", post(user_handler::create_user))
        .route("/{id}", get(user_handler::get_user));

    let api_v1 = Router::new().nest("/users", user_routes);

    Router::new()
        .route("/health", get(|| async { Json(json!({"status": "ok"}))}))
        .nest("/api/v1", api_v1)
        .layer(TraceLayer::new_for_http())
        .layer(CorsLayer::permissive())
        .with_state(state)

}