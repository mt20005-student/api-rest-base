use async_trait::async_trait;
use sqlx::PgPool;

use crate::{
    domain::{
        entities::tipos_documento::{ActualizarTipoDocumento, NuevoTipoDocumento, TipoDocumento},
        errors::DomainError,
        repositories::tipos_documento_repository::TipoDocumentoRepository,
    },
    infrastructure::persistence::map_sqlx_error,
};

pub struct TiposDocumentoRepository {
    pool: PgPool,
}

impl TiposDocumentoRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

#[async_trait]
impl TipoDocumentoRepository for TiposDocumentoRepository {
    async fn get_all(&self) -> Result<Vec<TipoDocumento>, DomainError> {
        sqlx::query_as::<_, TipoDocumento>(
            "SELECT id_tipo_documento, codigo, nombre, aplica_compras, aplica_ventas, activo, creado_en FROM tipos_documento ORDER BY id_tipo_documento",
        )
        .fetch_all(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "tipos_documento"))
    }

    async fn get_by_id(&self, id: i64) -> Result<Option<TipoDocumento>, DomainError> {
        sqlx::query_as::<_, TipoDocumento>(
            "SELECT id_tipo_documento, codigo, nombre, aplica_compras, aplica_ventas, activo, creado_en FROM tipos_documento WHERE id_tipo_documento = $1",
        )
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "tipos_documento"))
    }

    async fn create(&self, data: NuevoTipoDocumento) -> Result<TipoDocumento, DomainError> {
        sqlx::query_as::<_, TipoDocumento>(
            r#"
            INSERT INTO tipos_documento (codigo, nombre, aplica_compras, aplica_ventas, activo, creado_en)
            VALUES ($1, $2, $3, $4, $5, NOW())
            RETURNING id_tipo_documento, codigo, nombre, aplica_compras, aplica_ventas, activo, creado_en
            "#,
        )
        .bind(data.codigo)
        .bind(data.nombre)
        .bind(data.aplica_compras)
        .bind(data.aplica_ventas)
        .bind(data.activo)
        .fetch_one(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "tipos_documento"))
    }

    async fn update(
        &self,
        id: i64,
        data: ActualizarTipoDocumento,
    ) -> Result<Option<TipoDocumento>, DomainError> {
        sqlx::query_as::<_, TipoDocumento>(
            r#"
            UPDATE tipos_documento
            SET
                codigo = $1,
                nombre = $2,
                aplica_compras = COALESCE($3, aplica_compras),
                aplica_ventas = COALESCE($4, aplica_ventas),
                activo = COALESCE($5, activo)
            WHERE id_tipo_documento = $6
            RETURNING id_tipo_documento, codigo, nombre, aplica_compras, aplica_ventas, activo, creado_en
            "#,
        )
        .bind(data.codigo)
        .bind(data.nombre)
        .bind(data.aplica_compras)
        .bind(data.aplica_ventas)
        .bind(data.activo)
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "tipos_documento"))
    }

    async fn delete(&self, id: i64) -> Result<bool, DomainError> {
        let resultado = sqlx::query("DELETE FROM tipos_documento WHERE id_tipo_documento = $1")
            .bind(id)
            .execute(&self.pool)
            .await
            .map_err(|e| map_sqlx_error(e, "tipos_documento"))?;

        Ok(resultado.rows_affected() > 0)
    }

    async fn soft_delete(&self, id: i64) -> Result<Option<TipoDocumento>, DomainError> {
        sqlx::query_as::<_, TipoDocumento>(
            r#"
            UPDATE tipos_documento
            SET activo = false
            WHERE id_tipo_documento = $1
            RETURNING id_tipo_documento, codigo, nombre, aplica_compras, aplica_ventas, activo, creado_en
            "#,
        )
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "tipos_documento"))
    }
}
