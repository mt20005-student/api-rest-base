use async_trait::async_trait;
use uuid::Uuid;

use crate::domain::{entities::user::{self, User}, errors::DomainError};

#[async_trait]
pub trait UserRepository: Send + Sync {
    async fn create(&self, user: User) -> Result<User, DomainError>;
    async fn find_by_id(&self, id: Uuid) -> Result<Option<User>, DomainError>;
}