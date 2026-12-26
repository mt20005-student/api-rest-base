use async_trait::async_trait;
use rust_decimal::Decimal;
use sqlx::PgPool;

use crate::{
    domain::{
        entities::movimientos_inventario::{MovimientoInventario, NuevoMovimientoInventario},
        errors::DomainError,
        repositories::movimientos_inventario_repository::MovimientoInventarioRepository,
    },
    infrastructure::persistence::map_sqlx_error,
};

pub struct MovimientosInventarioRepository {
    pool: PgPool,
}

impl MovimientosInventarioRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

#[async_trait]
impl MovimientoInventarioRepository for MovimientosInventarioRepository {
    async fn get_all(&self) -> Result<Vec<MovimientoInventario>, DomainError> {
        sqlx::query_as::<_, MovimientoInventario>(
            r#"
            SELECT
                id_movimiento_inventario, articulo_id, tipo_movimiento_id, fecha_movimiento,
                cantidad_entrada, cantidad_salida, costo_unitario, saldo_posterior,
                referencia_tabla, referencia_id, notas, creado_en
            FROM movimientos_inventario
            ORDER BY fecha_movimiento DESC, id_movimiento_inventario DESC
            "#,
        )
        .fetch_all(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "movimientos_inventario"))
    }

    async fn get_by_articulo(
        &self,
        articulo_id: i64,
    ) -> Result<Vec<MovimientoInventario>, DomainError> {
        sqlx::query_as::<_, MovimientoInventario>(
            r#"
            SELECT
                id_movimiento_inventario, articulo_id, tipo_movimiento_id, fecha_movimiento,
                cantidad_entrada, cantidad_salida, costo_unitario, saldo_posterior,
                referencia_tabla, referencia_id, notas, creado_en
            FROM movimientos_inventario
            WHERE articulo_id = $1
            ORDER BY fecha_movimiento ASC, id_movimiento_inventario ASC
            "#,
        )
        .bind(articulo_id)
        .fetch_all(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "movimientos_inventario"))
    }

    async fn get_by_id(&self, id: i64) -> Result<Option<MovimientoInventario>, DomainError> {
        sqlx::query_as::<_, MovimientoInventario>(
            r#"
            SELECT
                id_movimiento_inventario, articulo_id, tipo_movimiento_id, fecha_movimiento,
                cantidad_entrada, cantidad_salida, costo_unitario, saldo_posterior,
                referencia_tabla, referencia_id, notas, creado_en
            FROM movimientos_inventario
            WHERE id_movimiento_inventario = $1
            "#,
        )
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "movimientos_inventario"))
    }

    async fn create(
        &self,
        data: NuevoMovimientoInventario,
    ) -> Result<MovimientoInventario, DomainError> {
        let mut tx = self
            .pool
            .begin()
            .await
            .map_err(|e| map_sqlx_error(e, "movimientos_inventario"))?;

        let existencia_actual: Option<Decimal> = sqlx::query_scalar(
            "SELECT existencia_actual FROM articulos WHERE id_articulo = $1 FOR UPDATE",
        )
        .bind(data.articulo_id)
        .fetch_optional(&mut *tx)
        .await
        .map_err(|e| map_sqlx_error(e, "articulos"))?;

        let Some(existencia_actual) = existencia_actual else {
            return Err(DomainError::NotFound(format!(
                "Artículo con id {} no encontrado",
                data.articulo_id
            )));
        };

        let saldo_posterior = existencia_actual + data.cantidad_entrada - data.cantidad_salida;
        if saldo_posterior.is_sign_negative() {
            return Err(DomainError::Conflicto(
                "El movimiento dejaría la existencia del artículo en negativo".into(),
            ));
        }

        sqlx::query(
            "UPDATE articulos SET existencia_actual = $1, actualizado_en = NOW() WHERE id_articulo = $2",
        )
        .bind(saldo_posterior)
        .bind(data.articulo_id)
        .execute(&mut *tx)
        .await
        .map_err(|e| map_sqlx_error(e, "articulos"))?;

        let movimiento = sqlx::query_as::<_, MovimientoInventario>(
            r#"
            INSERT INTO movimientos_inventario (
                articulo_id, tipo_movimiento_id, fecha_movimiento,
                cantidad_entrada, cantidad_salida, costo_unitario,
                saldo_posterior, referencia_tabla, referencia_id, notas, creado_en
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())
            RETURNING
                id_movimiento_inventario, articulo_id, tipo_movimiento_id, fecha_movimiento,
                cantidad_entrada, cantidad_salida, costo_unitario, saldo_posterior,
                referencia_tabla, referencia_id, notas, creado_en
            "#,
        )
        .bind(data.articulo_id)
        .bind(data.tipo_movimiento_id)
        .bind(data.fecha_movimiento)
        .bind(data.cantidad_entrada)
        .bind(data.cantidad_salida)
        .bind(data.costo_unitario)
        .bind(saldo_posterior)
        .bind(data.referencia_tabla)
        .bind(data.referencia_id)
        .bind(data.notas)
        .fetch_one(&mut *tx)
        .await
        .map_err(|e| map_sqlx_error(e, "movimientos_inventario"))?;

        tx.commit()
            .await
            .map_err(|e| map_sqlx_error(e, "movimientos_inventario"))?;

        Ok(movimiento)
    }
}
