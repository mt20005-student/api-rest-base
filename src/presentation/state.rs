use std::sync::Arc;
use crate::application::use_cases::user_use_case::UserUseCase;

#[derive(Clone)]
pub struct AppState {
    pub user_use_case: Arc<UserUseCase>,
}