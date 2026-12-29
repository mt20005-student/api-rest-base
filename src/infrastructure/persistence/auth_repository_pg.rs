use async_trait::async_trait;
use sqlx::PgPool;

use crate::domain::{
    entities::auth_user::AuthUser, errors::DomainError,
    repositories::auth_repository::AuthRepository,
};

use super::map_sqlx_error;

pub struct AuthRepositoryPg {
    pool: PgPool,
}

impl AuthRepositoryPg {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

#[async_trait]
impl AuthRepository for AuthRepositoryPg {
    async fn create_first(
        &self,
        nombre: &str,
        email: &str,
        password_hash: &str,
    ) -> Result<AuthUser, DomainError> {
        let mut tx = self
            .pool
            .begin()
            .await
            .map_err(|error| map_sqlx_error(error, "usuarios_acceso"))?;
        sqlx::query("SELECT pg_advisory_xact_lock(4815162342)")
            .execute(&mut *tx)
            .await
            .map_err(|error| map_sqlx_error(error, "usuarios_acceso"))?;
        let existing: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM usuarios_acceso")
            .fetch_one(&mut *tx)
            .await
            .map_err(|error| map_sqlx_error(error, "usuarios_acceso"))?;
        if existing > 0 {
            return Err(DomainError::Conflicto(
                "La cuenta inicial ya fue creada; el bootstrap está cerrado".into(),
            ));
        }
        let user = sqlx::query_as::<_, (i64, String, String, String, bool)>(
            "INSERT INTO usuarios_acceso (nombre, email, password_hash) VALUES ($1, $2, $3) RETURNING id_usuario, nombre, email, password_hash, activo",
        )
        .bind(nombre)
        .bind(email)
        .bind(password_hash)
        .fetch_one(&mut *tx)
        .await
        .map_err(|error| map_sqlx_error(error, "usuarios_acceso"))?;
        tx.commit()
            .await
            .map_err(|error| map_sqlx_error(error, "usuarios_acceso"))?;
        Ok(map_user(user))
    }

    async fn find_by_email(&self, email: &str) -> Result<Option<AuthUser>, DomainError> {
        let user = sqlx::query_as::<_, (i64, String, String, String, bool)>(
            "SELECT id_usuario, nombre, email, password_hash, activo FROM usuarios_acceso WHERE email = $1",
        )
        .bind(email)
        .fetch_optional(&self.pool)
        .await
        .map_err(|error| map_sqlx_error(error, "usuarios_acceso"))?;
        Ok(user.map(map_user))
    }

    async fn find_by_id(&self, id: i64) -> Result<Option<AuthUser>, DomainError> {
        let user = sqlx::query_as::<_, (i64, String, String, String, bool)>(
            "SELECT id_usuario, nombre, email, password_hash, activo FROM usuarios_acceso WHERE id_usuario = $1",
        )
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|error| map_sqlx_error(error, "usuarios_acceso"))?;
        Ok(user.map(map_user))
    }
}

fn map_user(row: (i64, String, String, String, bool)) -> AuthUser {
    AuthUser {
        id: row.0,
        nombre: row.1,
        email: row.2,
        password_hash: row.3,
        activo: row.4,
    }
}
