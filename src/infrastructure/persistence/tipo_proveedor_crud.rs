use std::print;

use async_trait::async_trait;
use sqlx::{PgPool, Pool};

use crate::domain::{
    entities::tipos_proveedor::{ActualizarTipoProveedor, NuevoTipoProveedor, TiposProveedor},
    errors::DomainError,
    repositories::tipos_proveedor_repository::TipoProveedorRepository,
};

pub struct TiposProveedorRepository{
    pool:PgPool,
}

impl TiposProveedorRepository {
    pub fn new(pool: PgPool) -> Self{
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
impl TipoProveedorRepository for TiposProveedorRepository {
    
    async fn get_all(&self) -> Result<Vec<TiposProveedor>, DomainError>{
        sqlx::query_as::<_, TiposProveedor>("SELECT * FROM tipos_proveedor")
            .fetch_all(&self.pool)
            .await
            .map_err(map_sqlx_error)
    }

    async fn get_by_id(&self, id_tipo_proveedor: i64) -> Result<Option<TiposProveedor>, DomainError> {
        sqlx::query_as::<_, TiposProveedor>("SELECT * FROM tipos_proveedor WHERE id_tipo_proveedor = $1")
            .bind(id_tipo_proveedor)
            .fetch_optional(&self.pool)
            .await
            .map_err(map_sqlx_error)
    }

    async fn create(&self, nuevo_tipo_proveedor: NuevoTipoProveedor) -> Result<NuevoTipoProveedor, DomainError>{
        sqlx::query_as::<_, NuevoTipoProveedor>(
            r#"
                INSERT INTO tipos_proveedor(
                    codigo, nombre, descripcion, activo, creado_en
                )
                VALUES ($1, $2, $3, $4, NOW())
                RETURNING *
            "#,
        )
        .bind(nuevo_tipo_proveedor.codigo)
        .bind(nuevo_tipo_proveedor.nombre)
        .bind(nuevo_tipo_proveedor.descripcion)
        .bind(nuevo_tipo_proveedor.activo)
        .fetch_one(&self.pool)
        .await
        .map_err(map_sqlx_error)
    }

    async fn update(
        &self,
        id_tipo_proveedor: i64,
        actualizar_tipo_proveedor: ActualizarTipoProveedor,
    ) -> Result<Option<ActualizarTipoProveedor>, DomainError>{
        sqlx::query_as::<_, ActualizarTipoProveedor>(
            r#"
                UPDATE tipos_proveedor
                SET 
                    codigo = COALESCE($1, codigo),
                    nombre = COALESCE($2, nombre),
                    descripcion = COALESCE($3, descripcion),
                    activo = COALESCE($4, activo)
                WHERE id_tipo_proveedor = $5
                RETURNING *
            "#,
        )
        .bind(actualizar_tipo_proveedor.codigo)
        .bind(actualizar_tipo_proveedor.nombre)
        .bind(actualizar_tipo_proveedor.descripcion)
        .bind(actualizar_tipo_proveedor.activo)
        .bind(id_tipo_proveedor)
        .fetch_optional(&self.pool)
        .await
        .map_err(map_sqlx_error)
    }

    async fn delete(&self, id_tipo_proveedor: i64) -> Result<bool, DomainError>{
        let resultado = sqlx::query("DELETE FROM tipos_proveedor WHERE id_tipo_proveedor = $1")
            .bind(id_tipo_proveedor)
            .execute(&self.pool)
            .await
            .map_err(map_sqlx_error)?;

        Ok(resultado.rows_affected() > 0)
    }

    async fn soft_delete(&self, id_tipo_proveedor: i64) -> Result<Option<TiposProveedor>, DomainError>{
        sqlx::query_as::<_, TiposProveedor>(
            r#"
                UPDATE tipos_proveedor
                SET activo = false 
                WHERE id_tipo_proveedor = $1
                RETURNING *
            "#,
        )
        .bind(id_tipo_proveedor)
        .fetch_optional(&self.pool)
        .await
        .map_err(map_sqlx_error)
    }
}
