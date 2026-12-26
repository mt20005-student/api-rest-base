use async_trait::async_trait;
use sqlx::PgPool;

use crate::{
    domain::{
        entities::servicios_funerarios::{
            ActualizarServicioFunerario, CambiarEstadoServicio, NuevoServicioFunerario,
            ServicioFunerario,
        },
        errors::DomainError,
        repositories::servicios_funerarios_repository::ServicioFunerarioRepository,
    },
    infrastructure::persistence::map_sqlx_error,
};

pub struct ServiciosFunerariosRepository {
    pool: PgPool,
}

impl ServiciosFunerariosRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

#[async_trait]
impl ServicioFunerarioRepository for ServiciosFunerariosRepository {
    async fn get_all(&self) -> Result<Vec<ServicioFunerario>, DomainError> {
        sqlx::query_as::<_, ServicioFunerario>(
            r#"
            SELECT
                id_servicio_funerario, codigo_servicio, nombre_fallecido, nombre_responsable,
                telefono_contacto, fecha_fallecimiento, fecha_velacion, lugar_velacion,
                destino_final, estado_servicio_id, observaciones, creado_en
            FROM servicios_funerarios
            ORDER BY id_servicio_funerario DESC
            "#,
        )
        .fetch_all(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "servicios_funerarios"))
    }

    async fn get_by_id(&self, id: i64) -> Result<Option<ServicioFunerario>, DomainError> {
        sqlx::query_as::<_, ServicioFunerario>(
            r#"
            SELECT
                id_servicio_funerario, codigo_servicio, nombre_fallecido, nombre_responsable,
                telefono_contacto, fecha_fallecimiento, fecha_velacion, lugar_velacion,
                destino_final, estado_servicio_id, observaciones, creado_en
            FROM servicios_funerarios
            WHERE id_servicio_funerario = $1
            "#,
        )
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "servicios_funerarios"))
    }

    async fn create(&self, data: NuevoServicioFunerario) -> Result<ServicioFunerario, DomainError> {
        sqlx::query_as::<_, ServicioFunerario>(
            r#"
            INSERT INTO servicios_funerarios (
                codigo_servicio, nombre_fallecido, nombre_responsable, telefono_contacto,
                fecha_fallecimiento, fecha_velacion, lugar_velacion, destino_final,
                estado_servicio_id, observaciones, creado_en
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())
            RETURNING
                id_servicio_funerario, codigo_servicio, nombre_fallecido, nombre_responsable,
                telefono_contacto, fecha_fallecimiento, fecha_velacion, lugar_velacion,
                destino_final, estado_servicio_id, observaciones, creado_en
            "#,
        )
        .bind(data.codigo_servicio)
        .bind(data.nombre_fallecido)
        .bind(data.nombre_responsable)
        .bind(data.telefono_contacto)
        .bind(data.fecha_fallecimiento)
        .bind(data.fecha_velacion)
        .bind(data.lugar_velacion)
        .bind(data.destino_final)
        .bind(data.estado_servicio_id)
        .bind(data.observaciones)
        .fetch_one(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "servicios_funerarios"))
    }

    async fn update(
        &self,
        id: i64,
        data: ActualizarServicioFunerario,
    ) -> Result<Option<ServicioFunerario>, DomainError> {
        sqlx::query_as::<_, ServicioFunerario>(
            r#"
            UPDATE servicios_funerarios
            SET
                codigo_servicio = $1,
                nombre_fallecido = $2,
                nombre_responsable = $3,
                telefono_contacto = COALESCE($4, telefono_contacto),
                fecha_fallecimiento = COALESCE($5, fecha_fallecimiento),
                fecha_velacion = COALESCE($6, fecha_velacion),
                lugar_velacion = COALESCE($7, lugar_velacion),
                destino_final = COALESCE($8, destino_final),
                estado_servicio_id = COALESCE($9, estado_servicio_id),
                observaciones = COALESCE($10, observaciones)
            WHERE id_servicio_funerario = $11
            RETURNING
                id_servicio_funerario, codigo_servicio, nombre_fallecido, nombre_responsable,
                telefono_contacto, fecha_fallecimiento, fecha_velacion, lugar_velacion,
                destino_final, estado_servicio_id, observaciones, creado_en
            "#,
        )
        .bind(data.codigo_servicio)
        .bind(data.nombre_fallecido)
        .bind(data.nombre_responsable)
        .bind(data.telefono_contacto)
        .bind(data.fecha_fallecimiento)
        .bind(data.fecha_velacion)
        .bind(data.lugar_velacion)
        .bind(data.destino_final)
        .bind(data.estado_servicio_id)
        .bind(data.observaciones)
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "servicios_funerarios"))
    }

    async fn cambiar_estado(
        &self,
        id: i64,
        data: CambiarEstadoServicio,
    ) -> Result<Option<ServicioFunerario>, DomainError> {
        sqlx::query_as::<_, ServicioFunerario>(
            r#"
            UPDATE servicios_funerarios
            SET
                estado_servicio_id = $1,
                observaciones = COALESCE($2, observaciones)
            WHERE id_servicio_funerario = $3
            RETURNING
                id_servicio_funerario, codigo_servicio, nombre_fallecido, nombre_responsable,
                telefono_contacto, fecha_fallecimiento, fecha_velacion, lugar_velacion,
                destino_final, estado_servicio_id, observaciones, creado_en
            "#,
        )
        .bind(data.estado_servicio_id)
        .bind(data.observaciones)
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "servicios_funerarios"))
    }

    async fn delete(&self, id: i64) -> Result<bool, DomainError> {
        let resultado =
            sqlx::query("DELETE FROM servicios_funerarios WHERE id_servicio_funerario = $1")
                .bind(id)
                .execute(&self.pool)
                .await
                .map_err(|e| map_sqlx_error(e, "servicios_funerarios"))?;

        Ok(resultado.rows_affected() > 0)
    }
}
