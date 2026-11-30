use axum::{http::StatusCode, response::{IntoResponse, Response}, Json};
use serde_json::json;

use crate::domain::errors::DomainError;

pub struct ApiError(pub DomainError);

impl From<DomainError> for ApiError {
    fn from(err: DomainError) -> Self {
        Self(err)
    }    
}

impl IntoResponse for ApiError {
    fn into_response(self) -> Response {
        let (status, message) = match self.0 {
            DomainError::NotFound(msg) => (StatusCode::NOT_FOUND, msg),
            DomainError::Validation(msg) => (StatusCode::BAD_REQUEST, msg),
            DomainError::Conflicto(msg) => (StatusCode::CONFLICT, msg),  
            DomainError::Internal(msg) => {
                tracing::error!("Error interno: {msg}");
                (StatusCode::INTERNAL_SERVER_ERROR, "Error interno del servidor". into())
            }          
        };

        (status, Json(json!({"error": message}))).into_response()
    }    
}