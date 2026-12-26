use async_trait::async_trait;
use sqlx::PgPool;

use crate::{
    domain::{
        entities::paquetes::{
            ActualizarPaquete, DetallePaquete, NuevoDetallePaquete, NuevoPaquete, Paquete,
            PaqueteConDetalles,
        },
        errors::DomainError,
        repositories::paquetes_repository::PaqueteRepository,
    },
    infrastructure::persistence::map_sqlx_error,
};

pub struct PaquetesRepository {
    pool: PgPool,
}

impl PaquetesRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

#[async_trait]
impl PaqueteRepository for PaquetesRepository {
    async fn get_all(&self) -> Result<Vec<Paquete>, DomainError> {
        sqlx::query_as::<_, Paquete>(
            "SELECT id_paquete, codigo, nombre, descripcion, precio_total, activo, creado_en FROM paquetes ORDER BY id_paquete",
        )
        .fetch_all(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "paquetes"))
    }

    async fn get_by_id(&self, id: i64) -> Result<Option<PaqueteConDetalles>, DomainError> {
        let paquete = sqlx::query_as::<_, Paquete>(
            "SELECT id_paquete, codigo, nombre, descripcion, precio_total, activo, creado_en FROM paquetes WHERE id_paquete = $1",
        )
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "paquetes"))?;

        let Some(paquete) = paquete else {
            return Ok(None);
        };

        let detalles = sqlx::query_as::<_, DetallePaquete>(
            "SELECT id_detalle_paquete, paquete_id, articulo_id, cantidad FROM detalle_paquetes WHERE paquete_id = $1 ORDER BY id_detalle_paquete",
        )
        .bind(id)
        .fetch_all(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "detalle_paquetes"))?;

        Ok(Some(PaqueteConDetalles { paquete, detalles }))
    }

    async fn create(&self, data: NuevoPaquete) -> Result<PaqueteConDetalles, DomainError> {
        let mut tx = self
            .pool
            .begin()
            .await
            .map_err(|e| map_sqlx_error(e, "paquetes"))?;

        let paquete = sqlx::query_as::<_, Paquete>(
            r#"
            INSERT INTO paquetes (codigo, nombre, descripcion, precio_total, activo, creado_en)
            VALUES ($1, $2, $3, $4, $5, NOW())
            RETURNING id_paquete, codigo, nombre, descripcion, precio_total, activo, creado_en
            "#,
        )
        .bind(&data.codigo)
        .bind(&data.nombre)
        .bind(&data.descripcion)
        .bind(data.precio_total)
        .bind(data.activo)
        .fetch_one(&mut *tx)
        .await
        .map_err(|e| map_sqlx_error(e, "paquetes"))?;

        let mut detalles = Vec::with_capacity(data.detalles.len());
        for item in data.detalles {
            let det = sqlx::query_as::<_, DetallePaquete>(
                r#"
                INSERT INTO detalle_paquetes (paquete_id, articulo_id, cantidad)
                VALUES ($1, $2, $3)
                RETURNING id_detalle_paquete, paquete_id, articulo_id, cantidad
                "#,
            )
            .bind(paquete.id_paquete)
            .bind(item.articulo_id)
            .bind(item.cantidad)
            .fetch_one(&mut *tx)
            .await
            .map_err(|e| map_sqlx_error(e, "detalle_paquetes"))?;
            detalles.push(det);
        }

        tx.commit()
            .await
            .map_err(|e| map_sqlx_error(e, "paquetes"))?;

        Ok(PaqueteConDetalles { paquete, detalles })
    }

    async fn update(&self, id: i64, data: ActualizarPaquete) -> Result<Option<Paquete>, DomainError> {
        sqlx::query_as::<_, Paquete>(
            r#"
            UPDATE paquetes
            SET
                codigo = $1,
                nombre = $2,
                descripcion = COALESCE($3, descripcion),
                precio_total = COALESCE($4, precio_total),
                activo = COALESCE($5, activo)
            WHERE id_paquete = $6
            RETURNING id_paquete, codigo, nombre, descripcion, precio_total, activo, creado_en
            "#,
        )
        .bind(data.codigo)
        .bind(data.nombre)
        .bind(data.descripcion)
        .bind(data.precio_total)
        .bind(data.activo)
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "paquetes"))
    }

    async fn add_detalle(
        &self,
        paquete_id: i64,
        detalle: NuevoDetallePaquete,
    ) -> Result<DetallePaquete, DomainError> {
        sqlx::query_as::<_, DetallePaquete>(
            r#"
            INSERT INTO detalle_paquetes (paquete_id, articulo_id, cantidad)
            VALUES ($1, $2, $3)
            RETURNING id_detalle_paquete, paquete_id, articulo_id, cantidad
            "#,
        )
        .bind(paquete_id)
        .bind(detalle.articulo_id)
        .bind(detalle.cantidad)
        .fetch_one(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "detalle_paquetes"))
    }

    async fn remove_detalle(&self, paquete_id: i64, detalle_id: i64) -> Result<bool, DomainError> {
        let resultado = sqlx::query(
            "DELETE FROM detalle_paquetes WHERE paquete_id = $1 AND id_detalle_paquete = $2",
        )
        .bind(paquete_id)
        .bind(detalle_id)
        .execute(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "detalle_paquetes"))?;

        Ok(resultado.rows_affected() > 0)
    }

    async fn delete(&self, id: i64) -> Result<bool, DomainError> {
        let resultado = sqlx::query("DELETE FROM paquetes WHERE id_paquete = $1")
            .bind(id)
            .execute(&self.pool)
            .await
            .map_err(|e| map_sqlx_error(e, "paquetes"))?;

        Ok(resultado.rows_affected() > 0)
    }

    async fn soft_delete(&self, id: i64) -> Result<Option<Paquete>, DomainError> {
        sqlx::query_as::<_, Paquete>(
            r#"
            UPDATE paquetes
            SET activo = false
            WHERE id_paquete = $1
            RETURNING id_paquete, codigo, nombre, descripcion, precio_total, activo, creado_en
            "#,
        )
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "paquetes"))
    }
}
