use async_trait::async_trait;
use sqlx::PgPool;

use crate::{
    domain::{
        entities::tipos_movimiento::{ActualizarTipoMovimiento, NuevoTipoMovimiento, TipoMovimiento},
        errors::DomainError,
        repositories::tipos_movimiento_repository::TipoMovimientoRepository,
    },
    infrastructure::persistence::map_sqlx_error,
};

pub struct TiposMovimientoRepository {
    pool: PgPool,
}

impl TiposMovimientoRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

#[async_trait]
impl TipoMovimientoRepository for TiposMovimientoRepository {
    async fn get_all(&self) -> Result<Vec<TipoMovimiento>, DomainError> {
        sqlx::query_as::<_, TipoMovimiento>(
            "SELECT id_tipo_movimiento, codigo, nombre, naturaleza, es_sistema, activo, creado_en FROM tipos_movimiento ORDER BY id_tipo_movimiento",
        )
        .fetch_all(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "tipos_movimiento"))
    }

    async fn get_by_id(&self, id: i64) -> Result<Option<TipoMovimiento>, DomainError> {
        sqlx::query_as::<_, TipoMovimiento>(
            "SELECT id_tipo_movimiento, codigo, nombre, naturaleza, es_sistema, activo, creado_en FROM tipos_movimiento WHERE id_tipo_movimiento = $1",
        )
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "tipos_movimiento"))
    }

    async fn create(&self, data: NuevoTipoMovimiento) -> Result<TipoMovimiento, DomainError> {
        sqlx::query_as::<_, TipoMovimiento>(
            r#"
            INSERT INTO tipos_movimiento (codigo, nombre, naturaleza, es_sistema, activo, creado_en)
            VALUES ($1, $2, $3, $4, $5, NOW())
            RETURNING id_tipo_movimiento, codigo, nombre, naturaleza, es_sistema, activo, creado_en
            "#,
        )
        .bind(data.codigo)
        .bind(data.nombre)
        .bind(data.naturaleza)
        .bind(data.es_sistema)
        .bind(data.activo)
        .fetch_one(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "tipos_movimiento"))
    }

    async fn update(
        &self,
        id: i64,
        data: ActualizarTipoMovimiento,
    ) -> Result<Option<TipoMovimiento>, DomainError> {
        sqlx::query_as::<_, TipoMovimiento>(
            r#"
            UPDATE tipos_movimiento
            SET
                codigo = $1,
                nombre = $2,
                naturaleza = $3,
                es_sistema = COALESCE($4, es_sistema),
                activo = COALESCE($5, activo)
            WHERE id_tipo_movimiento = $6
            RETURNING id_tipo_movimiento, codigo, nombre, naturaleza, es_sistema, activo, creado_en
            "#,
        )
        .bind(data.codigo)
        .bind(data.nombre)
        .bind(data.naturaleza)
        .bind(data.es_sistema)
        .bind(data.activo)
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "tipos_movimiento"))
    }

    async fn delete(&self, id: i64) -> Result<bool, DomainError> {
        let resultado = sqlx::query("DELETE FROM tipos_movimiento WHERE id_tipo_movimiento = $1")
            .bind(id)
            .execute(&self.pool)
            .await
            .map_err(|e| map_sqlx_error(e, "tipos_movimiento"))?;

        Ok(resultado.rows_affected() > 0)
    }

    async fn soft_delete(&self, id: i64) -> Result<Option<TipoMovimiento>, DomainError> {
        sqlx::query_as::<_, TipoMovimiento>(
            r#"
            UPDATE tipos_movimiento
            SET activo = false
            WHERE id_tipo_movimiento = $1
            RETURNING id_tipo_movimiento, codigo, nombre, naturaleza, es_sistema, activo, creado_en
            "#,
        )
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "tipos_movimiento"))
    }
}
