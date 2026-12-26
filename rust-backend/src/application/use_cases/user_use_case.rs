use std::sync::Arc;
use uuid::Uuid;

use crate::domain::{
    entities::user::User,
    errors::DomainError,
    repositories::user_repository::UserRepository,
};

pub struct UserUseCase {
    repo: Arc<dyn UserRepository>,
}

impl UserUseCase {
    pub fn new(repo: Arc<dyn UserRepository>) -> Self {
        Self { repo }
    }

    pub async fn create_user(&self, name: String, email: String) -> Result<User, DomainError> {
        if name.trim().is_empty() || !email.contains('@') {
            return Err(DomainError::Validation("Nombre o email inválido".into()));
        }

        let user = User {
            id: Uuid::new_v4(),
            name: name.trim().to_string(),
            email: email.trim().to_string(),
        };

        self.repo.create(user).await
    }

    pub async fn get_user(&self, id: Uuid) -> Result<User, DomainError> {
        self.repo
            .find_by_id(id)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Usuario {id} no existe")))
    }
}
