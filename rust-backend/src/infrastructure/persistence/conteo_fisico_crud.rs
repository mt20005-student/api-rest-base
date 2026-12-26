use async_trait::async_trait;
use rust_decimal::Decimal;
use sqlx::PgPool;

use crate::{
    domain::{
        entities::conteos_fisicos::{
            ConteoFisico, ConteoFisicoConDetalles, DetalleConteoFisico, NuevoConteoFisico,
        },
        errors::DomainError,
        repositories::conteos_fisicos_repository::ConteoFisicoRepository,
    },
    infrastructure::persistence::map_sqlx_error,
};

pub struct ConteosFisicosRepository {
    pool: PgPool,
}

impl ConteosFisicosRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

#[async_trait]
impl ConteoFisicoRepository for ConteosFisicosRepository {
    async fn get_all(&self) -> Result<Vec<ConteoFisico>, DomainError> {
        sqlx::query_as::<_, ConteoFisico>(
            "SELECT id_conteo_fisico, fecha_conteo, responsable, observaciones, creado_en FROM conteos_fisicos ORDER BY fecha_conteo DESC, id_conteo_fisico DESC",
        )
        .fetch_all(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "conteos_fisicos"))
    }

    async fn get_by_id(&self, id: i64) -> Result<Option<ConteoFisicoConDetalles>, DomainError> {
        let conteo = sqlx::query_as::<_, ConteoFisico>(
            "SELECT id_conteo_fisico, fecha_conteo, responsable, observaciones, creado_en FROM conteos_fisicos WHERE id_conteo_fisico = $1",
        )
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "conteos_fisicos"))?;

        let Some(conteo) = conteo else {
            return Ok(None);
        };

        let detalles = sqlx::query_as::<_, DetalleConteoFisico>(
            r#"
            SELECT
                id_detalle_conteo_fisico, conteo_id, articulo_id,
                existencia_sistema, conteo_fisico, diferencia,
                ajuste_aplicado, motivo_diferencia
            FROM detalle_conteos_fisicos
            WHERE conteo_id = $1
            ORDER BY id_detalle_conteo_fisico
            "#,
        )
        .bind(id)
        .fetch_all(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "detalle_conteos_fisicos"))?;

        Ok(Some(ConteoFisicoConDetalles { conteo, detalles }))
    }

    async fn create(&self, data: NuevoConteoFisico) -> Result<ConteoFisicoConDetalles, DomainError> {
        let mut tx = self
            .pool
            .begin()
            .await
            .map_err(|e| map_sqlx_error(e, "conteos_fisicos"))?;

        let conteo = sqlx::query_as::<_, ConteoFisico>(
            r#"
            INSERT INTO conteos_fisicos (fecha_conteo, responsable, observaciones, creado_en)
            VALUES ($1, $2, $3, NOW())
            RETURNING id_conteo_fisico, fecha_conteo, responsable, observaciones, creado_en
            "#,
        )
        .bind(data.fecha_conteo)
        .bind(&data.responsable)
        .bind(&data.observaciones)
        .fetch_one(&mut *tx)
        .await
        .map_err(|e| map_sqlx_error(e, "conteos_fisicos"))?;

        let mut detalles = Vec::with_capacity(data.detalles.len());
        for item in data.detalles {
            let existencia_sistema: Option<Decimal> = sqlx::query_scalar(
                "SELECT existencia_actual FROM articulos WHERE id_articulo = $1",
            )
            .bind(item.articulo_id)
            .fetch_optional(&mut *tx)
            .await
            .map_err(|e| map_sqlx_error(e, "articulos"))?;

            let Some(existencia_sistema) = existencia_sistema else {
                return Err(DomainError::NotFound(format!(
                    "Artículo con id {} no encontrado",
                    item.articulo_id
                )));
            };

            let det = sqlx::query_as::<_, DetalleConteoFisico>(
                r#"
                INSERT INTO detalle_conteos_fisicos (
                    conteo_id, articulo_id, existencia_sistema,
                    conteo_fisico, ajuste_aplicado, motivo_diferencia
                )
                VALUES ($1, $2, $3, $4, FALSE, $5)
                RETURNING
                    id_detalle_conteo_fisico, conteo_id, articulo_id,
                    existencia_sistema, conteo_fisico, diferencia,
                    ajuste_aplicado, motivo_diferencia
                "#,
            )
            .bind(conteo.id_conteo_fisico)
            .bind(item.articulo_id)
            .bind(existencia_sistema)
            .bind(item.conteo_fisico)
            .bind(&item.motivo_diferencia)
            .fetch_one(&mut *tx)
            .await
            .map_err(|e| map_sqlx_error(e, "detalle_conteos_fisicos"))?;

            detalles.push(det);
        }

        tx.commit()
            .await
            .map_err(|e| map_sqlx_error(e, "conteos_fisicos"))?;

        Ok(ConteoFisicoConDetalles { conteo, detalles })
    }

    async fn aplicar_ajustes(&self, id_conteo: i64) -> Result<ConteoFisicoConDetalles, DomainError> {
        let mut tx = self
            .pool
            .begin()
            .await
            .map_err(|e| map_sqlx_error(e, "conteos_fisicos"))?;

        let conteo = sqlx::query_as::<_, ConteoFisico>(
            "SELECT id_conteo_fisico, fecha_conteo, responsable, observaciones, creado_en FROM conteos_fisicos WHERE id_conteo_fisico = $1",
        )
        .bind(id_conteo)
        .fetch_optional(&mut *tx)
        .await
        .map_err(|e| map_sqlx_error(e, "conteos_fisicos"))?;

        let Some(conteo) = conteo else {
            return Err(DomainError::NotFound(format!(
                "Conteo físico con id {id_conteo} no encontrado"
            )));
        };

        let pendientes = sqlx::query_as::<_, DetalleConteoFisico>(
            r#"
            SELECT
                id_detalle_conteo_fisico, conteo_id, articulo_id,
                existencia_sistema, conteo_fisico, diferencia,
                ajuste_aplicado, motivo_diferencia
            FROM detalle_conteos_fisicos
            WHERE conteo_id = $1 AND ajuste_aplicado = FALSE
            FOR UPDATE
            "#,
        )
        .bind(id_conteo)
        .fetch_all(&mut *tx)
        .await
        .map_err(|e| map_sqlx_error(e, "detalle_conteos_fisicos"))?;

        for det in pendientes {
            let costo_unitario: Decimal = sqlx::query_scalar(
                r#"
                UPDATE articulos
                SET existencia_actual = $1, actualizado_en = NOW()
                WHERE id_articulo = $2
                RETURNING costo_unitario
                "#,
            )
            .bind(det.conteo_fisico)
            .bind(det.articulo_id)
            .fetch_one(&mut *tx)
            .await
            .map_err(|e| map_sqlx_error(e, "articulos"))?;

            if det.diferencia != Decimal::ZERO {
                let (entrada, salida) = if det.diferencia > Decimal::ZERO {
                    (det.diferencia, Decimal::ZERO)
                } else {
                    (Decimal::ZERO, det.diferencia.abs())
                };

                sqlx::query(
                    r#"
                    INSERT INTO movimientos_inventario (
                        articulo_id, tipo_movimiento_id, fecha_movimiento,
                        cantidad_entrada, cantidad_salida, costo_unitario,
                        saldo_posterior, referencia_tabla, referencia_id, notas
                    )
                    SELECT
                        $1, tm.id_tipo_movimiento, $2,
                        $3, $4, $5,
                        $6, 'conteos_fisicos', $7, $8
                    FROM tipos_movimiento tm
                    WHERE tm.codigo = 'AJUSTE_CONTEO'
                    "#,
                )
                .bind(det.articulo_id)
                .bind(conteo.fecha_conteo)
                .bind(entrada)
                .bind(salida)
                .bind(costo_unitario)
                .bind(det.conteo_fisico)
                .bind(conteo.id_conteo_fisico)
                .bind(&det.motivo_diferencia)
                .execute(&mut *tx)
                .await
                .map_err(|e| map_sqlx_error(e, "movimientos_inventario"))?;
            }

            sqlx::query(
                "UPDATE detalle_conteos_fisicos SET ajuste_aplicado = TRUE WHERE id_detalle_conteo_fisico = $1",
            )
            .bind(det.id_detalle_conteo_fisico)
            .execute(&mut *tx)
            .await
            .map_err(|e| map_sqlx_error(e, "detalle_conteos_fisicos"))?;
        }

        let detalles = sqlx::query_as::<_, DetalleConteoFisico>(
            r#"
            SELECT
                id_detalle_conteo_fisico, conteo_id, articulo_id,
                existencia_sistema, conteo_fisico, diferencia,
                ajuste_aplicado, motivo_diferencia
            FROM detalle_conteos_fisicos
            WHERE conteo_id = $1
            ORDER BY id_detalle_conteo_fisico
            "#,
        )
        .bind(id_conteo)
        .fetch_all(&mut *tx)
        .await
        .map_err(|e| map_sqlx_error(e, "detalle_conteos_fisicos"))?;

        tx.commit()
            .await
            .map_err(|e| map_sqlx_error(e, "conteos_fisicos"))?;

        Ok(ConteoFisicoConDetalles { conteo, detalles })
    }

    async fn delete(&self, id: i64) -> Result<bool, DomainError> {
        let resultado = sqlx::query("DELETE FROM conteos_fisicos WHERE id_conteo_fisico = $1")
            .bind(id)
            .execute(&self.pool)
            .await
            .map_err(|e| map_sqlx_error(e, "conteos_fisicos"))?;

        Ok(resultado.rows_affected() > 0)
    }
}
