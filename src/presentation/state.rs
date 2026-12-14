use std::sync::Arc;
use axum::extract::FromRef;

use crate::application::use_cases::{
    proveedor_use_case::ProveedorUseCase,
    user_use_case::UserUseCase,
};

#[derive(Clone, FromRef)]
pub struct AppState {
    pub user_use_case: Arc<UserUseCase>,
    pub proveedor_use_case: Arc<ProveedorUseCase>,
}