use async_trait::async_trait;

use crate::domain::{entities::auth_user::AuthUser, errors::DomainError};

#[async_trait]
pub trait AuthRepository: Send + Sync {
    async fn create_first(
        &self,
        nombre: &str,
        email: &str,
        password_hash: &str,
    ) -> Result<AuthUser, DomainError>;
    async fn find_by_email(&self, email: &str) -> Result<Option<AuthUser>, DomainError>;
    async fn find_by_id(&self, id: i64) -> Result<Option<AuthUser>, DomainError>;
}
