use async_trait::async_trait;
use sqlx::PgPool;

use crate::{
    domain::{
        entities::acciones_auditoria::{
            AccionAuditoria, ActualizarAccionAuditoria, NuevaAccionAuditoria,
        },
        errors::DomainError,
        repositories::acciones_auditoria_repository::AccionAuditoriaRepository,
    },
    infrastructure::persistence::map_sqlx_error,
};

pub struct AccionesAuditoriaRepository {
    pool: PgPool,
}

impl AccionesAuditoriaRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

#[async_trait]
impl AccionAuditoriaRepository for AccionesAuditoriaRepository {
    async fn get_all(&self) -> Result<Vec<AccionAuditoria>, DomainError> {
        sqlx::query_as::<_, AccionAuditoria>(
            "SELECT id_accion_auditoria, codigo, nombre, activo, creado_en FROM acciones_auditoria ORDER BY id_accion_auditoria",
        )
        .fetch_all(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "acciones_auditoria"))
    }

    async fn get_by_id(&self, id: i64) -> Result<Option<AccionAuditoria>, DomainError> {
        sqlx::query_as::<_, AccionAuditoria>(
            "SELECT id_accion_auditoria, codigo, nombre, activo, creado_en FROM acciones_auditoria WHERE id_accion_auditoria = $1",
        )
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "acciones_auditoria"))
    }

    async fn create(&self, data: NuevaAccionAuditoria) -> Result<AccionAuditoria, DomainError> {
        sqlx::query_as::<_, AccionAuditoria>(
            r#"
            INSERT INTO acciones_auditoria (codigo, nombre, activo, creado_en)
            VALUES ($1, $2, $3, NOW())
            RETURNING id_accion_auditoria, codigo, nombre, activo, creado_en
            "#,
        )
        .bind(data.codigo)
        .bind(data.nombre)
        .bind(data.activo)
        .fetch_one(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "acciones_auditoria"))
    }

    async fn update(
        &self,
        id: i64,
        data: ActualizarAccionAuditoria,
    ) -> Result<Option<AccionAuditoria>, DomainError> {
        sqlx::query_as::<_, AccionAuditoria>(
            r#"
            UPDATE acciones_auditoria
            SET
                codigo = $1,
                nombre = $2,
                activo = COALESCE($3, activo)
            WHERE id_accion_auditoria = $4
            RETURNING id_accion_auditoria, codigo, nombre, activo, creado_en
            "#,
        )
        .bind(data.codigo)
        .bind(data.nombre)
        .bind(data.activo)
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "acciones_auditoria"))
    }

    async fn delete(&self, id: i64) -> Result<bool, DomainError> {
        let resultado =
            sqlx::query("DELETE FROM acciones_auditoria WHERE id_accion_auditoria = $1")
                .bind(id)
                .execute(&self.pool)
                .await
                .map_err(|e| map_sqlx_error(e, "acciones_auditoria"))?;

        Ok(resultado.rows_affected() > 0)
    }

    async fn soft_delete(&self, id: i64) -> Result<Option<AccionAuditoria>, DomainError> {
        sqlx::query_as::<_, AccionAuditoria>(
            r#"
            UPDATE acciones_auditoria
            SET activo = false
            WHERE id_accion_auditoria = $1
            RETURNING id_accion_auditoria, codigo, nombre, activo, creado_en
            "#,
        )
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "acciones_auditoria"))
    }
}
