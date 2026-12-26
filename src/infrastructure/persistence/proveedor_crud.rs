use async_trait::async_trait;
use sqlx::PgPool;

use crate::{
    domain::{
        entities::proveedores::{ActualizarProveedor, NuevoProveedor, Proveedor},
        errors::DomainError,
        repositories::proveedores_repository::ProveedorRepository,
    },
    infrastructure::persistence::map_sqlx_error,
};

pub struct ProveedoresRepository {
    pool: PgPool,
}

impl ProveedoresRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

#[async_trait]
impl ProveedorRepository for ProveedoresRepository {
    async fn get_all(&self) -> Result<Vec<Proveedor>, DomainError> {
        sqlx::query_as::<_, Proveedor>(
            "SELECT id_proveedor, nrc, nombre, tipo_proveedor_id, telefono, correo, direccion, activo, creado_en, actualizado_en FROM proveedores ORDER BY id_proveedor",
        )
        .fetch_all(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "proveedores"))
    }

    async fn get_by_id(&self, id_proveedor: i64) -> Result<Option<Proveedor>, DomainError> {
        sqlx::query_as::<_, Proveedor>(
            "SELECT id_proveedor, nrc, nombre, tipo_proveedor_id, telefono, correo, direccion, activo, creado_en, actualizado_en FROM proveedores WHERE id_proveedor = $1",
        )
        .bind(id_proveedor)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "proveedores"))
    }

    async fn create(&self, data: NuevoProveedor) -> Result<Proveedor, DomainError> {
        sqlx::query_as::<_, Proveedor>(
            r#"
            INSERT INTO proveedores (
                nrc, nombre, tipo_proveedor_id,
                telefono, correo, direccion, activo,
                creado_en, actualizado_en
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
            RETURNING id_proveedor, nrc, nombre, tipo_proveedor_id, telefono, correo, direccion, activo, creado_en, actualizado_en
            "#,
        )
        .bind(data.nrc)
        .bind(data.nombre)
        .bind(data.tipo_proveedor_id)
        .bind(data.telefono)
        .bind(data.correo)
        .bind(data.direccion)
        .bind(data.activo)
        .fetch_one(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "proveedores"))
    }

    async fn update(
        &self,
        id_proveedor: i64,
        data: ActualizarProveedor,
    ) -> Result<Option<Proveedor>, DomainError> {
        sqlx::query_as::<_, Proveedor>(
            r#"
            UPDATE proveedores
            SET
                nrc = $1,
                nombre = $2,
                tipo_proveedor_id = COALESCE($3, tipo_proveedor_id),
                telefono = COALESCE($4, telefono),
                correo = COALESCE($5, correo),
                direccion = COALESCE($6, direccion),
                activo = COALESCE($7, activo),
                actualizado_en = NOW()
            WHERE id_proveedor = $8
            RETURNING id_proveedor, nrc, nombre, tipo_proveedor_id, telefono, correo, direccion, activo, creado_en, actualizado_en
            "#,
        )
        .bind(data.nrc)
        .bind(data.nombre)
        .bind(data.tipo_proveedor_id)
        .bind(data.telefono)
        .bind(data.correo)
        .bind(data.direccion)
        .bind(data.activo)
        .bind(id_proveedor)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "proveedores"))
    }

    async fn delete(&self, id_proveedor: i64) -> Result<bool, DomainError> {
        let resultado = sqlx::query("DELETE FROM proveedores WHERE id_proveedor = $1")
            .bind(id_proveedor)
            .execute(&self.pool)
            .await
            .map_err(|e| map_sqlx_error(e, "proveedores"))?;

        Ok(resultado.rows_affected() > 0)
    }

    async fn soft_delete(&self, id_proveedor: i64) -> Result<Option<Proveedor>, DomainError> {
        sqlx::query_as::<_, Proveedor>(
            r#"
            UPDATE proveedores
            SET activo = false, actualizado_en = NOW()
            WHERE id_proveedor = $1
            RETURNING id_proveedor, nrc, nombre, tipo_proveedor_id, telefono, correo, direccion, activo, creado_en, actualizado_en
            "#,
        )
        .bind(id_proveedor)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "proveedores"))
    }
}
