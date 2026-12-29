use axum::{
    Json,
    extract::State,
    http::Request,
    middleware::Next,
    response::{IntoResponse, Response},
};
use serde_json::json;

use crate::{domain::services::auth_services::TokenClaims, presentation::state::AppState};

pub async fn require_auth(
    State(state): State<AppState>,
    mut request: Request<axum::body::Body>,
    next: Next,
) -> Response {
    let token = request
        .headers()
        .get(axum::http::header::AUTHORIZATION)
        .and_then(|value| value.to_str().ok())
        .and_then(|value| value.strip_prefix("Bearer "));

    let Some(token) = token else {
        return (
            axum::http::StatusCode::UNAUTHORIZED,
            Json(json!({ "error": "Se requiere un token Bearer" })),
        )
            .into_response();
    };

    match state.auth_use_case.verify_token(token).await {
        Ok(claims) => {
            request.extensions_mut().insert::<TokenClaims>(claims);
            next.run(request).await
        }
        Err(error) => error.into_response(),
    }
}
