use argon2::{Argon2, PasswordHash, PasswordHasher, PasswordVerifier, password_hash::SaltString};
use jsonwebtoken::{Algorithm, DecodingKey, EncodingKey, Header, Validation, decode, encode};
use password_hash::rand_core::OsRng;

use crate::domain::{
    errors::DomainError,
    services::auth_services::{PasswordService, TokenClaims, TokenService},
};

pub struct Argon2PasswordService;

impl PasswordService for Argon2PasswordService {
    fn hash(&self, password: &str) -> Result<String, DomainError> {
        let salt = SaltString::generate(&mut OsRng);
        Argon2::default()
            .hash_password(password.as_bytes(), &salt)
            .map(|hash| hash.to_string())
            .map_err(|error| {
                tracing::error!("No se pudo generar el hash de contraseña: {error}");
                DomainError::DatabaseError("No se pudo procesar la contraseña".into())
            })
    }

    fn verify(&self, password: &str, password_hash: &str) -> Result<bool, DomainError> {
        let parsed = PasswordHash::new(password_hash).map_err(|_| {
            DomainError::DatabaseError("Hash de contraseña almacenado inválido".into())
        })?;
        Ok(Argon2::default()
            .verify_password(password.as_bytes(), &parsed)
            .is_ok())
    }
}

pub struct JwtTokenService {
    secret: String,
    expiration_seconds: usize,
}

impl JwtTokenService {
    pub fn new(secret: String, expiration_seconds: usize) -> Self {
        Self {
            secret,
            expiration_seconds,
        }
    }
}

impl TokenService for JwtTokenService {
    fn issue(&self, user_id: i64) -> Result<(String, usize), DomainError> {
        let issued_at = chrono::Utc::now().timestamp() as usize;
        let expires_at = issued_at + self.expiration_seconds;
        let claims = TokenClaims {
            sub: user_id,
            iat: issued_at,
            exp: expires_at,
        };
        let token = encode(
            &Header::new(Algorithm::HS256),
            &claims,
            &EncodingKey::from_secret(self.secret.as_bytes()),
        )
        .map_err(|error| {
            tracing::error!("No se pudo firmar el JWT: {error}");
            DomainError::DatabaseError("No se pudo crear la sesión".into())
        })?;
        Ok((token, expires_at))
    }

    fn verify(&self, token: &str) -> Result<TokenClaims, DomainError> {
        let mut validation = Validation::new(Algorithm::HS256);
        validation.validate_exp = true;
        validation.leeway = 0;
        decode::<TokenClaims>(
            token,
            &DecodingKey::from_secret(self.secret.as_bytes()),
            &validation,
        )
        .map(|data| data.claims)
        .map_err(|_| DomainError::Unauthorized("Token inválido o expirado".into()))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn password_hash_is_salted_and_verified() {
        let service = Argon2PasswordService;
        let first = service.hash("ClaveSegura123!").expect("hash debe generarse");
        let second = service.hash("ClaveSegura123!").expect("hash debe generarse");

        assert_ne!(first, second);
        assert!(service.verify("ClaveSegura123!", &first).unwrap());
        assert!(!service.verify("otra-clave", &first).unwrap());
    }

    #[test]
    fn jwt_round_trip_and_invalid_token_rejection() {
        let service = JwtTokenService::new("secreto-de-prueba-de-al-menos-32-bytes".into(), 60);
        let (token, _) = service.issue(42).expect("token debe generarse");

        let claims = service.verify(&token).expect("token recién creado debe verificarse");
        assert_eq!(claims.sub, 42);
        assert!(service.verify("not-a-jwt").is_err());
    }
}
