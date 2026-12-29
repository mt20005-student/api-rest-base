use std::{println, sync::Arc};

use crate::domain::{
    entities::auth_user::AuthUserIdentity,
    errors::DomainError,
    repositories::auth_repository::AuthRepository,
    services::auth_services::{PasswordService, TokenClaims, TokenService},
};

pub struct AuthSession {
    pub access_token: String,
    pub token_type: &'static str,
    pub expires_at: usize,
    pub user: AuthUserIdentity,
}

pub struct AuthUseCase {
    repo: Arc<dyn AuthRepository>,
    passwords: Arc<dyn PasswordService>,
    tokens: Arc<dyn TokenService>,
    bootstrap_key: Option<String>,
}

impl AuthUseCase {
    pub fn new(
        repo: Arc<dyn AuthRepository>,
        passwords: Arc<dyn PasswordService>,
        tokens: Arc<dyn TokenService>,
        bootstrap_key: Option<String>,
    ) -> Self {
        Self {
            repo,
            passwords,
            tokens,
            bootstrap_key,
        }
    }

    pub async fn bootstrap(
        &self,
        key: &str,
        nombre: String,
        email: String,
        password: String,
    ) -> Result<AuthUserIdentity, DomainError> {
        let expected = self.bootstrap_key.as_deref().ok_or_else(|| {
            DomainError::Unauthorized("La creación inicial de cuentas no está habilitada".into())
        })?;
        if key.is_empty() || key != expected {
            println!("Key esperada{expected} \n");
            println!("Key recibida{key} \n");

            return Err(DomainError::Unauthorized(
                "Clave de bootstrap inválida".into(),
            ));
        }
        let nombre = nombre.trim();
        let email = email.trim().to_lowercase();
        validate_identity(nombre, &email)?;
        validate_password(&password)?;
        let password_hash = self.passwords.hash(&password)?;
        let user = self
            .repo
            .create_first(nombre, &email, &password_hash)
            .await?;
        Ok(AuthUserIdentity::from(&user))
    }

    pub async fn login(&self, email: String, password: String) -> Result<AuthSession, DomainError> {
        let email = email.trim().to_lowercase();
        if email.is_empty() || password.is_empty() {
            return Err(invalid_credentials());
        }
        let user = self.repo.find_by_email(&email).await?;
        let Some(user) = user else {
            return Err(invalid_credentials());
        };
        if !user.activo || !self.passwords.verify(&password, &user.password_hash)? {
            return Err(invalid_credentials());
        }
        let (access_token, expires_at) = self.tokens.issue(user.id)?;
        Ok(AuthSession {
            access_token,
            token_type: "Bearer",
            expires_at,
            user: AuthUserIdentity::from(&user),
        })
    }

    pub async fn verify_token(&self, token: &str) -> Result<TokenClaims, DomainError> {
        let claims = self.tokens.verify(token)?;
        let user = self.repo.find_by_id(claims.sub).await?;
        if !user.is_some_and(|user| user.activo) {
            return Err(DomainError::Unauthorized("La cuenta no está activa".into()));
        }
        Ok(claims)
    }

    pub async fn current_user(&self, id: i64) -> Result<AuthUserIdentity, DomainError> {
        let user = self.repo.find_by_id(id).await?;
        let user = user
            .filter(|user| user.activo)
            .ok_or_else(|| DomainError::Unauthorized("La cuenta no está activa".into()))?;
        Ok(AuthUserIdentity::from(&user))
    }
}

fn validate_identity(nombre: &str, email: &str) -> Result<(), DomainError> {
    if nombre.chars().count() < 2 || nombre.chars().count() > 120 {
        return Err(DomainError::Validation(
            "El nombre debe tener entre 2 y 120 caracteres".into(),
        ));
    }
    if email.len() > 254 || !email.contains('@') || email.starts_with('@') || email.ends_with('@') {
        return Err(DomainError::Validation(
            "Correo electrónico inválido".into(),
        ));
    }
    Ok(())
}

fn validate_password(password: &str) -> Result<(), DomainError> {
    if password.chars().count() < 8 || password.len() > 128 {
        return Err(DomainError::Validation(
            "La contraseña debe tener entre 8 y 128 caracteres".into(),
        ));
    }
    Ok(())
}

fn invalid_credentials() -> DomainError {
    DomainError::Unauthorized("Correo o contraseña incorrectos".into())
}
