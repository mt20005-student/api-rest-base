use async_trait::async_trait;
use rust_decimal::Decimal;
use sqlx::PgPool;

use crate::{
    domain::{
        entities::ventas::{ActualizarVenta, DetalleVenta, NuevaVenta, Venta, VentaConDetalles},
        errors::DomainError,
        repositories::ventas_repository::VentaRepository,
    },
    infrastructure::persistence::map_sqlx_error,
};

pub struct VentasRepository {
    pool: PgPool,
}

impl VentasRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

#[async_trait]
impl VentaRepository for VentasRepository {
    async fn get_all(&self) -> Result<Vec<Venta>, DomainError> {
        sqlx::query_as::<_, Venta>(
            r#"
            SELECT
                id_venta, tipo_documento_id, numero_documento, fecha_venta,
                cliente_nombre, servicio_id, observaciones, total_venta, creado_en
            FROM ventas
            ORDER BY fecha_venta DESC, id_venta DESC
            "#,
        )
        .fetch_all(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "ventas"))
    }

    async fn get_by_id(&self, id_venta: i64) -> Result<Option<VentaConDetalles>, DomainError> {
        let venta = sqlx::query_as::<_, Venta>(
            r#"
            SELECT
                id_venta, tipo_documento_id, numero_documento, fecha_venta,
                cliente_nombre, servicio_id, observaciones, total_venta, creado_en
            FROM ventas
            WHERE id_venta = $1
            "#,
        )
        .bind(id_venta)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "ventas"))?;

        let Some(venta) = venta else {
            return Ok(None);
        };

        let detalles = sqlx::query_as::<_, DetalleVenta>(
            r#"
            SELECT
                id_detalle_venta, venta_id, articulo_id, unidad_medida_id,
                cantidad, precio_unitario, subtotal
            FROM detalle_ventas
            WHERE venta_id = $1
            ORDER BY id_detalle_venta
            "#,
        )
        .bind(id_venta)
        .fetch_all(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "detalle_ventas"))?;

        Ok(Some(VentaConDetalles { venta, detalles }))
    }

    async fn create(
        &self,
        data: NuevaVenta,
        total_calculado: Decimal,
    ) -> Result<VentaConDetalles, DomainError> {
        let mut tx = self
            .pool
            .begin()
            .await
            .map_err(|e| map_sqlx_error(e, "ventas"))?;

        let aplica_ventas: Option<bool> = sqlx::query_scalar(
            "SELECT aplica_ventas FROM tipos_documento WHERE id_tipo_documento = $1 AND activo = TRUE",
        )
        .bind(data.tipo_documento_id)
        .fetch_optional(&mut *tx)
        .await
        .map_err(|e| map_sqlx_error(e, "tipos_documento"))?;

        match aplica_ventas {
            None => {
                return Err(DomainError::Validation(
                    "El tipo de documento indicado no existe o está inactivo".into(),
                ));
            }
            Some(false) => {
                return Err(DomainError::Validation(
                    "El tipo de documento seleccionado no aplica para ventas".into(),
                ));
            }
            Some(true) => {}
        }

        let venta = sqlx::query_as::<_, Venta>(
            r#"
            INSERT INTO ventas (
                tipo_documento_id, numero_documento, fecha_venta,
                cliente_nombre, servicio_id, observaciones, total_venta, creado_en
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
            RETURNING
                id_venta, tipo_documento_id, numero_documento, fecha_venta,
                cliente_nombre, servicio_id, observaciones, total_venta, creado_en
            "#,
        )
        .bind(data.tipo_documento_id)
        .bind(&data.numero_documento)
        .bind(data.fecha_venta)
        .bind(&data.cliente_nombre)
        .bind(data.servicio_id)
        .bind(&data.observaciones)
        .bind(total_calculado)
        .fetch_one(&mut *tx)
        .await
        .map_err(|e| map_sqlx_error(e, "ventas"))?;

        let mut detalles = Vec::with_capacity(data.detalles.len());
        for item in data.detalles {
            let row: Option<(Decimal, Decimal)> = sqlx::query_as(
                "SELECT existencia_actual, costo_unitario FROM articulos WHERE id_articulo = $1 AND activo = TRUE FOR UPDATE",
            )
            .bind(item.articulo_id)
            .fetch_optional(&mut *tx)
            .await
            .map_err(|e| map_sqlx_error(e, "articulos"))?;

            let Some((existencia_actual, costo_unitario)) = row else {
                return Err(DomainError::NotFound(format!(
                    "Artículo con id {} no existe o está inactivo",
                    item.articulo_id
                )));
            };

            if existencia_actual < item.cantidad {
                return Err(DomainError::Conflicto(format!(
                    "Stock insuficiente para el artículo {} (disponible: {}, solicitado: {})",
                    item.articulo_id, existencia_actual, item.cantidad
                )));
            }

            let detalle = sqlx::query_as::<_, DetalleVenta>(
                r#"
                INSERT INTO detalle_ventas (
                    venta_id, articulo_id, unidad_medida_id, cantidad, precio_unitario
                )
                VALUES ($1, $2, $3, $4, $5)
                RETURNING
                    id_detalle_venta, venta_id, articulo_id, unidad_medida_id,
                    cantidad, precio_unitario, subtotal
                "#,
            )
            .bind(venta.id_venta)
            .bind(item.articulo_id)
            .bind(item.unidad_medida_id)
            .bind(item.cantidad)
            .bind(item.precio_unitario)
            .fetch_one(&mut *tx)
            .await
            .map_err(|e| map_sqlx_error(e, "detalle_ventas"))?;

            let saldo_posterior: Decimal = sqlx::query_scalar(
                r#"
                UPDATE articulos
                SET
                    existencia_actual = existencia_actual - $1,
                    actualizado_en = NOW()
                WHERE id_articulo = $2
                RETURNING existencia_actual
                "#,
            )
            .bind(item.cantidad)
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
                    0, $3, $4,
                    $5, 'ventas', $6, 'Salida por venta'
                FROM tipos_movimiento tm
                WHERE tm.codigo = 'VENTA'
                "#,
            )
            .bind(item.articulo_id)
            .bind(venta.fecha_venta)
            .bind(item.cantidad)
            .bind(costo_unitario)
            .bind(saldo_posterior)
            .bind(venta.id_venta)
            .execute(&mut *tx)
            .await
            .map_err(|e| map_sqlx_error(e, "movimientos_inventario"))?;

            detalles.push(detalle);
        }

        tx.commit()
            .await
            .map_err(|e| map_sqlx_error(e, "ventas"))?;

        Ok(VentaConDetalles { venta, detalles })
    }

    async fn update(&self, id_venta: i64, data: ActualizarVenta) -> Result<Option<Venta>, DomainError> {
        sqlx::query_as::<_, Venta>(
            r#"
            UPDATE ventas
            SET
                tipo_documento_id = COALESCE($1, tipo_documento_id),
                numero_documento = $2,
                fecha_venta = COALESCE($3, fecha_venta),
                cliente_nombre = COALESCE($4, cliente_nombre),
                servicio_id = COALESCE($5, servicio_id),
                observaciones = COALESCE($6, observaciones),
                total_venta = COALESCE($7, total_venta)
            WHERE id_venta = $8
            RETURNING
                id_venta, tipo_documento_id, numero_documento, fecha_venta,
                cliente_nombre, servicio_id, observaciones, total_venta, creado_en
            "#,
        )
        .bind(data.tipo_documento_id)
        .bind(data.numero_documento)
        .bind(data.fecha_venta)
        .bind(data.cliente_nombre)
        .bind(data.servicio_id)
        .bind(data.observaciones)
        .bind(data.total_venta)
        .bind(id_venta)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "ventas"))
    }

    async fn delete(&self, id_venta: i64) -> Result<bool, DomainError> {
        let resultado = sqlx::query("DELETE FROM ventas WHERE id_venta = $1")
            .bind(id_venta)
            .execute(&self.pool)
            .await
            .map_err(|e| map_sqlx_error(e, "ventas"))?;

        Ok(resultado.rows_affected() > 0)
    }
}
