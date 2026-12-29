use crate::domain::errors::DomainError;

#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct TokenClaims {
    pub sub: i64,
    pub exp: usize,
    pub iat: usize,
}

pub trait PasswordService: Send + Sync {
    fn hash(&self, password: &str) -> Result<String, DomainError>;
    fn verify(&self, password: &str, password_hash: &str) -> Result<bool, DomainError>;
}

pub trait TokenService: Send + Sync {
    fn issue(&self, user_id: i64) -> Result<(String, usize), DomainError>;
    fn verify(&self, token: &str) -> Result<TokenClaims, DomainError>;
}
