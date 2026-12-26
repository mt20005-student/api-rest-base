use async_trait::async_trait;
use sqlx::PgPool;

use crate::{
    domain::{
        entities::estados_servicio::{ActualizarEstadoServicio, EstadoServicio, NuevoEstadoServicio},
        errors::DomainError,
        repositories::estados_servicio_repository::EstadoServicioRepository,
    },
    infrastructure::persistence::map_sqlx_error,
};

pub struct EstadosServicioRepository {
    pool: PgPool,
}

impl EstadosServicioRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

#[async_trait]
impl EstadoServicioRepository for EstadosServicioRepository {
    async fn get_all(&self) -> Result<Vec<EstadoServicio>, DomainError> {
        sqlx::query_as::<_, EstadoServicio>(
            "SELECT id_estado_servicio, codigo, nombre, orden_flujo, es_final, activo, creado_en FROM estados_servicio ORDER BY orden_flujo, id_estado_servicio",
        )
        .fetch_all(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "estados_servicio"))
    }

    async fn get_by_id(&self, id: i64) -> Result<Option<EstadoServicio>, DomainError> {
        sqlx::query_as::<_, EstadoServicio>(
            "SELECT id_estado_servicio, codigo, nombre, orden_flujo, es_final, activo, creado_en FROM estados_servicio WHERE id_estado_servicio = $1",
        )
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "estados_servicio"))
    }

    async fn create(&self, data: NuevoEstadoServicio) -> Result<EstadoServicio, DomainError> {
        sqlx::query_as::<_, EstadoServicio>(
            r#"
            INSERT INTO estados_servicio (codigo, nombre, orden_flujo, es_final, activo, creado_en)
            VALUES ($1, $2, $3, $4, $5, NOW())
            RETURNING id_estado_servicio, codigo, nombre, orden_flujo, es_final, activo, creado_en
            "#,
        )
        .bind(data.codigo)
        .bind(data.nombre)
        .bind(data.orden_flujo)
        .bind(data.es_final)
        .bind(data.activo)
        .fetch_one(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "estados_servicio"))
    }

    async fn update(
        &self,
        id: i64,
        data: ActualizarEstadoServicio,
    ) -> Result<Option<EstadoServicio>, DomainError> {
        sqlx::query_as::<_, EstadoServicio>(
            r#"
            UPDATE estados_servicio
            SET
                codigo = $1,
                nombre = $2,
                orden_flujo = COALESCE($3, orden_flujo),
                es_final = COALESCE($4, es_final),
                activo = COALESCE($5, activo)
            WHERE id_estado_servicio = $6
            RETURNING id_estado_servicio, codigo, nombre, orden_flujo, es_final, activo, creado_en
            "#,
        )
        .bind(data.codigo)
        .bind(data.nombre)
        .bind(data.orden_flujo)
        .bind(data.es_final)
        .bind(data.activo)
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "estados_servicio"))
    }

    async fn delete(&self, id: i64) -> Result<bool, DomainError> {
        let resultado = sqlx::query("DELETE FROM estados_servicio WHERE id_estado_servicio = $1")
            .bind(id)
            .execute(&self.pool)
            .await
            .map_err(|e| map_sqlx_error(e, "estados_servicio"))?;

        Ok(resultado.rows_affected() > 0)
    }

    async fn soft_delete(&self, id: i64) -> Result<Option<EstadoServicio>, DomainError> {
        sqlx::query_as::<_, EstadoServicio>(
            r#"
            UPDATE estados_servicio
            SET activo = false
            WHERE id_estado_servicio = $1
            RETURNING id_estado_servicio, codigo, nombre, orden_flujo, es_final, activo, creado_en
            "#,
        )
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "estados_servicio"))
    }
}
