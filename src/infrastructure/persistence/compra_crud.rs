use async_trait::async_trait;
use rust_decimal::Decimal;
use sqlx::PgPool;

use crate::{
    domain::{
        entities::compras::{
            ActualizarCompra, Compra, CompraConDetalles, DetalleCompra, NuevaCompra,
        },
        errors::DomainError,
        repositories::compras_repository::CompraRepository,
    },
    infrastructure::persistence::map_sqlx_error,
};

pub struct ComprasRepository {
    pool: PgPool,
}

impl ComprasRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

#[async_trait]
impl CompraRepository for ComprasRepository {
    async fn get_all(&self) -> Result<Vec<Compra>, DomainError> {
        sqlx::query_as::<_, Compra>(
            r#"
            SELECT
                id_compra, tipo_documento_id, numero_documento, fecha_compra,
                proveedor_id, observaciones, total_compra, creado_en
            FROM compras
            ORDER BY fecha_compra DESC, id_compra DESC
            "#,
        )
        .fetch_all(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "compras"))
    }

    async fn get_by_id(&self, id_compra: i64) -> Result<Option<CompraConDetalles>, DomainError> {
        let compra = sqlx::query_as::<_, Compra>(
            r#"
            SELECT
                id_compra, tipo_documento_id, numero_documento, fecha_compra,
                proveedor_id, observaciones, total_compra, creado_en
            FROM compras
            WHERE id_compra = $1
            "#,
        )
        .bind(id_compra)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "compras"))?;

        let Some(compra) = compra else {
            return Ok(None);
        };

        let detalles = sqlx::query_as::<_, DetalleCompra>(
            r#"
            SELECT
                id_detalle_compra, compra_id, articulo_id, unidad_medida_id,
                cantidad, costo_unitario, subtotal, notas
            FROM detalle_compras
            WHERE compra_id = $1
            ORDER BY id_detalle_compra
            "#,
        )
        .bind(id_compra)
        .fetch_all(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "detalle_compras"))?;

        Ok(Some(CompraConDetalles { compra, detalles }))
    }

    async fn create(
        &self,
        data: NuevaCompra,
        total_calculado: Decimal,
    ) -> Result<CompraConDetalles, DomainError> {
        let mut tx = self
            .pool
            .begin()
            .await
            .map_err(|e| map_sqlx_error(e, "compras"))?;

        let aplica_compras: Option<bool> = sqlx::query_scalar(
            "SELECT aplica_compras FROM tipos_documento WHERE id_tipo_documento = $1 AND activo = TRUE",
        )
        .bind(data.tipo_documento_id)
        .fetch_optional(&mut *tx)
        .await
        .map_err(|e| map_sqlx_error(e, "tipos_documento"))?;

        match aplica_compras {
            None => {
                return Err(DomainError::Validation(
                    "El tipo de documento indicado no existe o está inactivo".into(),
                ));
            }
            Some(false) => {
                return Err(DomainError::Validation(
                    "El tipo de documento seleccionado no aplica para compras".into(),
                ));
            }
            Some(true) => {}
        }

        let compra = sqlx::query_as::<_, Compra>(
            r#"
            INSERT INTO compras (
                tipo_documento_id, numero_documento, fecha_compra,
                proveedor_id, observaciones, total_compra, creado_en
            )
            VALUES ($1, $2, $3, $4, $5, $6, NOW())
            RETURNING
                id_compra, tipo_documento_id, numero_documento, fecha_compra,
                proveedor_id, observaciones, total_compra, creado_en
            "#,
        )
        .bind(data.tipo_documento_id)
        .bind(&data.numero_documento)
        .bind(data.fecha_compra)
        .bind(data.proveedor_id)
        .bind(&data.observaciones)
        .bind(total_calculado)
        .fetch_one(&mut *tx)
        .await
        .map_err(|e| map_sqlx_error(e, "compras"))?;

        let mut detalles = Vec::with_capacity(data.detalles.len());
        for item in data.detalles {
            let detalle = sqlx::query_as::<_, DetalleCompra>(
                r#"
                INSERT INTO detalle_compras (
                    compra_id, articulo_id, unidad_medida_id,
                    cantidad, costo_unitario, notas
                )
                VALUES ($1, $2, $3, $4, $5, $6)
                RETURNING
                    id_detalle_compra, compra_id, articulo_id, unidad_medida_id,
                    cantidad, costo_unitario, subtotal, notas
                "#,
            )
            .bind(compra.id_compra)
            .bind(item.articulo_id)
            .bind(item.unidad_medida_id)
            .bind(item.cantidad)
            .bind(item.costo_unitario)
            .bind(&item.notas)
            .fetch_one(&mut *tx)
            .await
            .map_err(|e| map_sqlx_error(e, "detalle_compras"))?;

            let saldo_posterior: Decimal = sqlx::query_scalar(
                r#"
                UPDATE articulos
                SET
                    existencia_actual = existencia_actual + $1,
                    costo_unitario = $2,
                    actualizado_en = NOW()
                WHERE id_articulo = $3
                RETURNING existencia_actual
                "#,
            )
            .bind(item.cantidad)
            .bind(item.costo_unitario)
            .bind(item.articulo_id)
            .fetch_one(&mut *tx)
            .await
            .map_err(|e| map_sqlx_error(e, "articulos"))?;

            sqlx::query(
                r#"
                INSERT INTO movimientos_inventario (
                    articulo_id, tipo_movimiento_id, fecha_movimiento,
                    cantidad_entrada, cantidad_salida, costo_unitario,
                    saldo_posterior, referencia_tabla, referencia_id, notas
                )
                SELECT
                    $1, tm.id_tipo_movimiento, $2,
                    $3, 0, $4,
                    $5, 'compras', $6, $7
                FROM tipos_movimiento tm
                WHERE tm.codigo = 'COMPRA'
                "#,
            )
            .bind(item.articulo_id)
            .bind(compra.fecha_compra)
            .bind(item.cantidad)
            .bind(item.costo_unitario)
            .bind(saldo_posterior)
            .bind(compra.id_compra)
            .bind(item.notas)
            .execute(&mut *tx)
            .await
            .map_err(|e| map_sqlx_error(e, "movimientos_inventario"))?;

            detalles.push(detalle);
        }

        tx.commit()
            .await
            .map_err(|e| map_sqlx_error(e, "compras"))?;

        Ok(CompraConDetalles { compra, detalles })
    }

    async fn update(
        &self,
        id_compra: i64,
        data: ActualizarCompra,
    ) -> Result<Option<Compra>, DomainError> {
        sqlx::query_as::<_, Compra>(
            r#"
            UPDATE compras
            SET
                tipo_documento_id = COALESCE($1, tipo_documento_id),
                numero_documento = $2,
                fecha_compra = COALESCE($3, fecha_compra),
                proveedor_id = COALESCE($4, proveedor_id),
                observaciones = COALESCE($5, observaciones),
                total_compra = COALESCE($6, total_compra)
            WHERE id_compra = $7
            RETURNING
                id_compra, tipo_documento_id, numero_documento, fecha_compra,
                proveedor_id, observaciones, total_compra, creado_en
            "#,
        )
        .bind(data.tipo_documento_id)
        .bind(data.numero_documento)
        .bind(data.fecha_compra)
        .bind(data.proveedor_id)
        .bind(data.observaciones)
        .bind(data.total_compra)
        .bind(id_compra)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "compras"))
    }

    async fn delete(&self, id_compra: i64) -> Result<bool, DomainError> {
        let resultado = sqlx::query("DELETE FROM compras WHERE id_compra = $1")
            .bind(id_compra)
            .execute(&self.pool)
            .await
            .map_err(|e| map_sqlx_error(e, "compras"))?;

        Ok(resultado.rows_affected() > 0)
    }
}
