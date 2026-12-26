use async_trait::async_trait;
use sqlx::PgPool;

use crate::{
    domain::{
        entities::bitacora_auditoria::{BitacoraAuditoria, FiltroBitacora, NuevaBitacoraAuditoria},
        errors::DomainError,
        repositories::bitacora_auditoria_repository::BitacoraAuditoriaRepository,
    },
    infrastructure::persistence::map_sqlx_error,
};

pub struct BitacoraAuditoriaRepositoryPg {
    pool: PgPool,
}

impl BitacoraAuditoriaRepositoryPg {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

#[async_trait]
impl BitacoraAuditoriaRepository for BitacoraAuditoriaRepositoryPg {
    async fn get_all(
        &self,
        filtro: FiltroBitacora,
    ) -> Result<Vec<BitacoraAuditoria>, DomainError> {
        sqlx::query_as::<_, BitacoraAuditoria>(
            r#"
            SELECT
                id_bitacora_auditoria, tabla_afectada, registro_id,
                accion_auditoria_id, usuario_nombre, datos_anteriores,
                datos_nuevos, ocurrido_en
            FROM bitacora_auditoria
            WHERE ($1::TEXT IS NULL OR tabla_afectada = $1)
              AND ($2::BIGINT IS NULL OR registro_id = $2)
              AND ($3::BIGINT IS NULL OR accion_auditoria_id = $3)
            ORDER BY ocurrido_en DESC, id_bitacora_auditoria DESC
            LIMIT 200
            "#,
        )
        .bind(filtro.tabla_afectada)
        .bind(filtro.registro_id)
        .bind(filtro.accion_auditoria_id)
        .fetch_all(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "bitacora_auditoria"))
    }

    async fn get_by_id(&self, id: i64) -> Result<Option<BitacoraAuditoria>, DomainError> {
        sqlx::query_as::<_, BitacoraAuditoria>(
            r#"
            SELECT
                id_bitacora_auditoria, tabla_afectada, registro_id,
                accion_auditoria_id, usuario_nombre, datos_anteriores,
                datos_nuevos, ocurrido_en
            FROM bitacora_auditoria
            WHERE id_bitacora_auditoria = $1
            "#,
        )
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "bitacora_auditoria"))
    }

    async fn create(&self, data: NuevaBitacoraAuditoria) -> Result<BitacoraAuditoria, DomainError> {
        sqlx::query_as::<_, BitacoraAuditoria>(
            r#"
            INSERT INTO bitacora_auditoria (
                tabla_afectada, registro_id, accion_auditoria_id,
                usuario_nombre, datos_anteriores, datos_nuevos, ocurrido_en
            )
            VALUES ($1, $2, $3, $4, $5, $6, NOW())
            RETURNING
                id_bitacora_auditoria, tabla_afectada, registro_id,
                accion_auditoria_id, usuario_nombre, datos_anteriores,
                datos_nuevos, ocurrido_en
            "#,
        )
        .bind(data.tabla_afectada)
        .bind(data.registro_id)
        .bind(data.accion_auditoria_id)
        .bind(data.usuario_nombre)
        .bind(data.datos_anteriores)
        .bind(data.datos_nuevos)
        .fetch_one(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "bitacora_auditoria"))
    }
}
