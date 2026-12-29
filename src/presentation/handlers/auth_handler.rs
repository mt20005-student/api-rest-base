use axum::{
    Extension, Json,
    extract::State,
    http::{HeaderMap, StatusCode},
};
use serde::{Deserialize, Serialize};

use crate::{
    application::use_cases::auth_use_case::AuthSession,
    domain::{
        entities::auth_user::AuthUserIdentity, errors::DomainError,
        services::auth_services::TokenClaims,
    },
    presentation::state::AppState,
};

#[derive(Deserialize)]
pub struct LoginRequest {
    pub email: String,
    pub password: String,
}

#[derive(Deserialize)]
pub struct BootstrapRequest {
    pub nombre: String,
    pub email: String,
    pub password: String,
}

#[derive(Serialize)]
pub struct LoginResponse {
    pub access_token: String,
    pub token_type: &'static str,
    pub expires_at: usize,
    pub user: AuthUserIdentity,
}

impl From<AuthSession> for LoginResponse {
    fn from(session: AuthSession) -> Self {
        Self {
            access_token: session.access_token,
            token_type: session.token_type,
            expires_at: session.expires_at,
            user: session.user,
        }
    }
}

pub async fn login(
    State(state): State<AppState>,
    Json(payload): Json<LoginRequest>,
) -> Result<Json<LoginResponse>, DomainError> {
    let session = state
        .auth_use_case
        .login(payload.email, payload.password)
        .await?;
    Ok(Json(session.into()))
}

pub async fn bootstrap(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<BootstrapRequest>,
) -> Result<(StatusCode, Json<AuthUserIdentity>), DomainError> {
    let key = headers
        .get("x-bootstrap-key")
        .and_then(|value| value.to_str().ok())
        .unwrap_or_default();
    let user = state
        .auth_use_case
        .bootstrap(key, payload.nombre, payload.email, payload.password)
        .await?;
    Ok((StatusCode::CREATED, Json(user)))
}

pub async fn me(
    State(state): State<AppState>,
    Extension(claims): Extension<TokenClaims>,
) -> Result<Json<AuthUserIdentity>, DomainError> {
    let user = state.auth_use_case.current_user(claims.sub).await?;
    Ok(Json(user))
}
