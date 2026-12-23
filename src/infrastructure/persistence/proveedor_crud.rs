use std::print;

use async_trait::async_trait;
use sqlx::PgPool;

use crate::domain::{
    entities::proveedores::{actualizarProveedor, proveedores, NuevoProveedor},
    errors::DomainError,
    repositories::proveedores_repository::ProveedorRepository,
};

pub struct ProveedoresRepository {
    pool: PgPool,
}

impl ProveedoresRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

fn map_sqlx_error(err: sqlx::Error) -> DomainError {
    if let sqlx::Error::Database(db_err) = &err {
        if db_err.code().as_deref() == Some("23505") {
            return DomainError::Conflicto(
                "Ya existe un proveedor registrado con ese NRC".to_string(),
            );
        }
    }

    tracing::error!("Error de PostgreSQL en ProveedoresRepository: {:?}", err);
    print!("{err}");
    DomainError::DatabaseError("Error interno al consultar la base de datos".to_string())
}

#[async_trait]
impl ProveedorRepository for ProveedoresRepository {
    async fn get_all(&self) -> Result<Vec<proveedores>, DomainError> {
        sqlx::query_as::<_, proveedores>("SELECT * FROM proveedores")
            .fetch_all(&self.pool)
            .await
            .map_err(map_sqlx_error)
    }

    async fn get_by_id(&self, id_proveedores: i64) -> Result<Option<proveedores>, DomainError> {
        sqlx::query_as::<_, proveedores>("SELECT * FROM proveedores WHERE id_proveedor = $1")
            .bind(id_proveedores)
            .fetch_optional(&self.pool)
            .await
            .map_err(map_sqlx_error)
    }

    async fn create(&self, nuevo_proveedor: NuevoProveedor) -> Result<NuevoProveedor, DomainError> {
        sqlx::query_as::<_, NuevoProveedor>(
            r#"
            INSERT INTO proveedores (
                nrc, nombre, tipo_proveedor_id,
                telefono, correo, direccion, activo,
                creado_en, actualizado_en
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
            RETURNING *
            "#,
        )
        .bind(nuevo_proveedor.nrc)
        .bind(nuevo_proveedor.nombre)
        .bind(nuevo_proveedor.tipo_proveedor_id)
        .bind(nuevo_proveedor.telefono)
        .bind(nuevo_proveedor.correo)
        .bind(nuevo_proveedor.direccion)
        .bind(nuevo_proveedor.activo)
        .fetch_one(&self.pool)
        .await
        .map_err(map_sqlx_error)
    }

    async fn update(
        &self,
        id_proveedores: i64,
        actualizar_proveedor: actualizarProveedor,
    ) -> Result<Option<actualizarProveedor>, DomainError> {
        sqlx::query_as::<_, actualizarProveedor>(
            r#"
            UPDATE proveedores
            SET
                nrc = COALESCE($1, nrc),
                nombre = COALESCE($2, nombre),
                tipo_proveedor_id = COALESCE($3, tipo_proveedor_id),
                telefono = COALESCE($4, telefono),
                correo = COALESCE($5, correo),
                direccion = COALESCE($6, direccion),
                activo = COALESCE($7, activo),
                actualizado_en = NOW()
            WHERE id_proveedor = $8
            RETURNING *
            "#,
        )
        .bind(actualizar_proveedor.nrc)
        .bind(actualizar_proveedor.nombre)
        .bind(actualizar_proveedor.tipo_proveedor_id)
        .bind(actualizar_proveedor.telefono)
        .bind(actualizar_proveedor.correo)
        .bind(actualizar_proveedor.direccion)
        .bind(actualizar_proveedor.activo)
        .bind(id_proveedores)
        .fetch_optional(&self.pool)
        .await
        .map_err(map_sqlx_error)
    }

    async fn delete(&self, id_proveedores: i64) -> Result<bool, DomainError> {
        let resultado = sqlx::query("DELETE FROM proveedores WHERE id_proveedor = $1")
            .bind(id_proveedores)
            .execute(&self.pool)
            .await
            .map_err(map_sqlx_error)?;

        Ok(resultado.rows_affected() > 0)
    }

    async fn soft_delete(&self, id_proveedores: i64) -> Result<Option<proveedores>, DomainError> {
        sqlx::query_as::<_, proveedores>(
            r#"
            UPDATE proveedores
            SET activo = false, actualizado_en = NOW()
            WHERE id_proveedor = $1
            RETURNING *
            "#,
        )
        .bind(id_proveedores)
        .fetch_optional(&self.pool)
        .await
        .map_err(map_sqlx_error)
    }
}