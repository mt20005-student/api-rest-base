use async_trait::async_trait;
use sqlx::PgPool;

use crate::{
    domain::{
        entities::tipos_proveedor::{ActualizarTipoProveedor, NuevoTipoProveedor, TiposProveedor},
        errors::DomainError,
        repositories::tipos_proveedor_repository::TipoProveedorRepository,
    },
    infrastructure::persistence::map_sqlx_error,
};

pub struct TiposProveedorRepository {
    pool: PgPool,
}

impl TiposProveedorRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

#[async_trait]
impl TipoProveedorRepository for TiposProveedorRepository {
    async fn get_all(&self) -> Result<Vec<TiposProveedor>, DomainError> {
        sqlx::query_as::<_, TiposProveedor>(
            "SELECT id_tipo_proveedor, codigo, nombre, descripcion, activo, creado_en FROM tipos_proveedor ORDER BY id_tipo_proveedor",
        )
        .fetch_all(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "tipos_proveedor"))
    }

    async fn get_by_id(&self, id_tipo_proveedor: i64) -> Result<Option<TiposProveedor>, DomainError> {
        sqlx::query_as::<_, TiposProveedor>(
            "SELECT id_tipo_proveedor, codigo, nombre, descripcion, activo, creado_en FROM tipos_proveedor WHERE id_tipo_proveedor = $1",
        )
        .bind(id_tipo_proveedor)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "tipos_proveedor"))
    }

    async fn create(&self, data: NuevoTipoProveedor) -> Result<TiposProveedor, DomainError> {
        sqlx::query_as::<_, TiposProveedor>(
            r#"
            INSERT INTO tipos_proveedor (codigo, nombre, descripcion, activo, creado_en)
            VALUES ($1, $2, $3, $4, NOW())
            RETURNING id_tipo_proveedor, codigo, nombre, descripcion, activo, creado_en
            "#,
        )
        .bind(data.codigo)
        .bind(data.nombre)
        .bind(data.descripcion)
        .bind(data.activo)
        .fetch_one(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "tipos_proveedor"))
    }

    async fn update(
        &self,
        id_tipo_proveedor: i64,
        data: ActualizarTipoProveedor,
    ) -> Result<Option<TiposProveedor>, DomainError> {
        sqlx::query_as::<_, TiposProveedor>(
            r#"
            UPDATE tipos_proveedor
            SET
                codigo = $1,
                nombre = $2,
                descripcion = COALESCE($3, descripcion),
                activo = COALESCE($4, activo)
            WHERE id_tipo_proveedor = $5
            RETURNING id_tipo_proveedor, codigo, nombre, descripcion, activo, creado_en
            "#,
        )
        .bind(data.codigo)
        .bind(data.nombre)
        .bind(data.descripcion)
        .bind(data.activo)
        .bind(id_tipo_proveedor)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "tipos_proveedor"))
    }

    async fn delete(&self, id_tipo_proveedor: i64) -> Result<bool, DomainError> {
        let resultado = sqlx::query("DELETE FROM tipos_proveedor WHERE id_tipo_proveedor = $1")
            .bind(id_tipo_proveedor)
            .execute(&self.pool)
            .await
            .map_err(|e| map_sqlx_error(e, "tipos_proveedor"))?;

        Ok(resultado.rows_affected() > 0)
    }

    async fn soft_delete(&self, id_tipo_proveedor: i64) -> Result<Option<TiposProveedor>, DomainError> {
        sqlx::query_as::<_, TiposProveedor>(
            r#"
            UPDATE tipos_proveedor
            SET activo = false
            WHERE id_tipo_proveedor = $1
            RETURNING id_tipo_proveedor, codigo, nombre, descripcion, activo, creado_en
            "#,
        )
        .bind(id_tipo_proveedor)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "tipos_proveedor"))
    }
}
