use std::print;
use async_trait::async_trait;
use sqlx::{PgPool, pool};


use crate::domain::{
    entities::compras::{ActualizarCompra, Compras, NuevaCompra},
    errors::DomainError,
    repositories::compras_repository::CompraRepository,
};

pub struct ComprasRepository {
    pool: PgPool,
}

impl ComprasRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }    
}

fn map_sqlx_error(err: sqlx::Error) -> DomainError {
    if let sqlx::Error::Database(db_err ) = &err {
        if db_err.code().as_deref() == Some("23505") {
            return DomainError::Conflicto(
            "Ya existe un compra registrada con ese ccf".to_string(),
            );
        }
    }

    tracing::error!("Error de PostgreSQL en ComprasRepository: {:?}",  err);
    print!("{err}");
    DomainError::DatabaseError("Error interno al consultar la base de datos".to_string())
}

#[async_trait]
impl CompraRepository for ComprasRepository{
    
    async fn get_all(&self) -> Result<Vec<Compras>, DomainError>{
        sqlx::query_as::<_, Compras>("SELECT * FROM compras")
            .fetch_all(&self.pool)
            .await
            .map_err(map_sqlx_error)
    }

    async fn get_by_id(&self, id_compra: i64) -> Result<Option<Compras>, DomainError> {
        sqlx::query_as::<_, Compras>("SELECT * FROM compras WHERE id_compra = $1")
        .bind(id_compra)
        .fetch_optional(&self.pool)
        .await
        .map_err(map_sqlx_error)
    }

    async fn create(&self, nueva_compra: NuevaCompra) -> Result<NuevaCompra, DomainError> {
        sqlx::query_as::<_, NuevaCompra>(
            r#"
                INSERT INTO compras (
                    numero_ccf, fecha_compra,
                    proveedor_id, tipo_proveedor,
                    observaciones, total_compra, creado_en
                )
                VALUES ($1, $2, $3, $4, $5, $6, NOW())
                RETURNING *
            "#,
        )
        .bind(nueva_compra.numero_ccf)
        .bind(nueva_compra.fecha_compra)
        .bind(nueva_compra.proveedor_id)
        .bind(nueva_compra.tipo_proveedor)
        .bind(nueva_compra.observaciones)
        .bind(nueva_compra.total_compra)
        .fetch_one(&self.pool)
        .await
        .map_err(map_sqlx_error)
    }

    async fn update(
        &self,
        id_compra: i64,
        actualizar_compra: ActualizarCompra,
    ) -> Result<Option<ActualizarCompra>, DomainError> {
        sqlx::query_as::<_, ActualizarCompra>(
            r#"
            UPDATE compras
            SET
                numero_ccf = COALESCE($1, numero_ccf),
                fecha_compra = COALESCE($2, fecha_compra),
                proveedor_id = COALESCE($3, proveedor_id),
                tipo_proveedor = COALESCE($4, tipo_proveedor),
                observaciones = COALESCE($5, observaciones),
                total_compra = COALESCE($6, total_compra)
            WHERE id_compra = $7
            RETURNING *
            "#,
        )
        .bind(actualizar_compra.numero_ccf)
        .bind(actualizar_compra.fecha_compra)
        .bind(actualizar_compra.proveedor_id)
        .bind(actualizar_compra.tipo_proveedor)
        .bind(actualizar_compra.observaciones)
        .bind(actualizar_compra.total_compra)
        .bind(id_compra)
        .fetch_optional(&self.pool)
        .await
        .map_err(map_sqlx_error)
    }

    async fn delete(&self, id_compra: i64) -> Result<bool, DomainError> {
        let resultado = sqlx::query("DELETE FROM compras WHERE id_compra = $1")
            .bind(id_compra)
            .execute(&self.pool)
            .await
            .map_err(map_sqlx_error)?;

        Ok(resultado.rows_affected() > 0)
    }
}

