use async_trait::async_trait;
use sqlx::PgPool;

use crate::{
    domain::{
        entities::articulos::{
            ActualizarArticulo, Articulo, NuevoArticulo, VistaResumenExistencias,
        },
        errors::DomainError,
        repositories::articulos_repository::ArticuloRepository,
    },
    infrastructure::persistence::map_sqlx_error,
};

pub struct ArticulosRepository {
    pool: PgPool,
}

impl ArticulosRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

#[async_trait]
impl ArticuloRepository for ArticulosRepository {
    async fn get_all(&self) -> Result<Vec<Articulo>, DomainError> {
        sqlx::query_as::<_, Articulo>(
            r#"
            SELECT
                id_articulo, codigo, nombre, categoria_articulo_id, unidad_medida_id,
                costo_unitario, precio_venta, inventario_inicial, existencia_actual,
                stock_minimo, es_retornable, activo, creado_en, actualizado_en
            FROM articulos
            ORDER BY id_articulo
            "#,
        )
        .fetch_all(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "articulos"))
    }

    async fn get_by_id(&self, id: i64) -> Result<Option<Articulo>, DomainError> {
        sqlx::query_as::<_, Articulo>(
            r#"
            SELECT
                id_articulo, codigo, nombre, categoria_articulo_id, unidad_medida_id,
                costo_unitario, precio_venta, inventario_inicial, existencia_actual,
                stock_minimo, es_retornable, activo, creado_en, actualizado_en
            FROM articulos
            WHERE id_articulo = $1
            "#,
        )
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "articulos"))
    }

    async fn get_resumen_existencias(&self) -> Result<Vec<VistaResumenExistencias>, DomainError> {
        sqlx::query_as::<_, VistaResumenExistencias>(
            r#"
            SELECT
                id_articulo, codigo, articulo, categoria, unidad_medida, unidad_abrev,
                costo_unitario, inventario_inicial, entradas, salidas, existencia,
                valor_total_dolares, stock_minimo, alerta_stock_bajo
            FROM vista_resumen_existencias
            ORDER BY id_articulo
            "#,
        )
        .fetch_all(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "vista_resumen_existencias"))
    }

    async fn get_alertas_stock_bajo(&self) -> Result<Vec<VistaResumenExistencias>, DomainError> {
        sqlx::query_as::<_, VistaResumenExistencias>(
            r#"
            SELECT
                id_articulo, codigo, articulo, categoria, unidad_medida, unidad_abrev,
                costo_unitario, inventario_inicial, entradas, salidas, existencia,
                valor_total_dolares, stock_minimo, alerta_stock_bajo
            FROM vista_resumen_existencias
            WHERE alerta_stock_bajo = TRUE
            ORDER BY existencia ASC
            "#,
        )
        .fetch_all(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "vista_resumen_existencias"))
    }

    async fn create(&self, data: NuevoArticulo) -> Result<Articulo, DomainError> {
        let mut tx = self
            .pool
            .begin()
            .await
            .map_err(|e| map_sqlx_error(e, "articulos"))?;

        let articulo = sqlx::query_as::<_, Articulo>(
            r#"
            INSERT INTO articulos (
                codigo, nombre, categoria_articulo_id, unidad_medida_id,
                costo_unitario, precio_venta, inventario_inicial, existencia_actual,
                stock_minimo, es_retornable, activo, creado_en, actualizado_en
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $7, $8, $9, $10, NOW(), NOW())
            RETURNING
                id_articulo, codigo, nombre, categoria_articulo_id, unidad_medida_id,
                costo_unitario, precio_venta, inventario_inicial, existencia_actual,
                stock_minimo, es_retornable, activo, creado_en, actualizado_en
            "#,
        )
        .bind(&data.codigo)
        .bind(&data.nombre)
        .bind(data.categoria_articulo_id)
        .bind(data.unidad_medida_id)
        .bind(data.costo_unitario)
        .bind(data.precio_venta)
        .bind(data.inventario_inicial)
        .bind(data.stock_minimo)
        .bind(data.es_retornable)
        .bind(data.activo)
        .fetch_one(&mut *tx)
        .await
        .map_err(|e| map_sqlx_error(e, "articulos"))?;

        if data.inventario_inicial > rust_decimal::Decimal::ZERO {
            sqlx::query(
                r#"
                INSERT INTO movimientos_inventario (
                    articulo_id, tipo_movimiento_id, fecha_movimiento,
                    cantidad_entrada, cantidad_salida, costo_unitario,
                    saldo_posterior, referencia_tabla, referencia_id, notas
                )
                SELECT
                    $1, tm.id_tipo_movimiento, CURRENT_DATE,
                    $2, 0, $3,
                    $2, 'articulos', $1, 'Inventario inicial de artículo'
                FROM tipos_movimiento tm
                WHERE tm.codigo = 'INVENTARIO_INICIAL'
                "#,
            )
            .bind(articulo.id_articulo)
            .bind(data.inventario_inicial)
            .bind(data.costo_unitario)
            .execute(&mut *tx)
            .await
            .map_err(|e| map_sqlx_error(e, "movimientos_inventario"))?;
        }

        tx.commit()
            .await
            .map_err(|e| map_sqlx_error(e, "articulos"))?;

        Ok(articulo)
    }

    async fn update(&self, id: i64, data: ActualizarArticulo) -> Result<Option<Articulo>, DomainError> {
        sqlx::query_as::<_, Articulo>(
            r#"
            UPDATE articulos
            SET
                codigo = $1,
                nombre = $2,
                categoria_articulo_id = COALESCE($3, categoria_articulo_id),
                unidad_medida_id = COALESCE($4, unidad_medida_id),
                costo_unitario = COALESCE($5, costo_unitario),
                precio_venta = COALESCE($6, precio_venta),
                stock_minimo = COALESCE($7, stock_minimo),
                es_retornable = COALESCE($8, es_retornable),
                activo = COALESCE($9, activo),
                actualizado_en = NOW()
            WHERE id_articulo = $10
            RETURNING
                id_articulo, codigo, nombre, categoria_articulo_id, unidad_medida_id,
                costo_unitario, precio_venta, inventario_inicial, existencia_actual,
                stock_minimo, es_retornable, activo, creado_en, actualizado_en
            "#,
        )
        .bind(data.codigo)
        .bind(data.nombre)
        .bind(data.categoria_articulo_id)
        .bind(data.unidad_medida_id)
        .bind(data.costo_unitario)
        .bind(data.precio_venta)
        .bind(data.stock_minimo)
        .bind(data.es_retornable)
        .bind(data.activo)
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "articulos"))
    }

    async fn delete(&self, id: i64) -> Result<bool, DomainError> {
        let resultado = sqlx::query("DELETE FROM articulos WHERE id_articulo = $1")
            .bind(id)
            .execute(&self.pool)
            .await
            .map_err(|e| map_sqlx_error(e, "articulos"))?;

        Ok(resultado.rows_affected() > 0)
    }

    async fn soft_delete(&self, id: i64) -> Result<Option<Articulo>, DomainError> {
        sqlx::query_as::<_, Articulo>(
            r#"
            UPDATE articulos
            SET activo = false, actualizado_en = NOW()
            WHERE id_articulo = $1
            RETURNING
                id_articulo, codigo, nombre, categoria_articulo_id, unidad_medida_id,
                costo_unitario, precio_venta, inventario_inicial, existencia_actual,
                stock_minimo, es_retornable, activo, creado_en, actualizado_en
            "#,
        )
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "articulos"))
    }
}
