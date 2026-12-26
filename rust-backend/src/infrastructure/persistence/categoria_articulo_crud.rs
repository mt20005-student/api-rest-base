use async_trait::async_trait;
use sqlx::PgPool;

use crate::{
    domain::{
        entities::categorias_articulo::{
            ActualizarCategoriaArticulo, CategoriaArticulo, NuevaCategoriaArticulo,
        },
        errors::DomainError,
        repositories::categorias_articulo_repository::CategoriaArticuloRepository,
    },
    infrastructure::persistence::map_sqlx_error,
};

pub struct CategoriasArticuloRepository {
    pool: PgPool,
}

impl CategoriasArticuloRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

#[async_trait]
impl CategoriaArticuloRepository for CategoriasArticuloRepository {
    async fn get_all(&self) -> Result<Vec<CategoriaArticulo>, DomainError> {
        sqlx::query_as::<_, CategoriaArticulo>(
            "SELECT id_categoria_articulo, codigo, nombre, descripcion, activo, creado_en FROM categorias_articulo ORDER BY id_categoria_articulo",
        )
        .fetch_all(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "categorias_articulo"))
    }

    async fn get_by_id(&self, id: i64) -> Result<Option<CategoriaArticulo>, DomainError> {
        sqlx::query_as::<_, CategoriaArticulo>(
            "SELECT id_categoria_articulo, codigo, nombre, descripcion, activo, creado_en FROM categorias_articulo WHERE id_categoria_articulo = $1",
        )
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "categorias_articulo"))
    }

    async fn create(&self, data: NuevaCategoriaArticulo) -> Result<CategoriaArticulo, DomainError> {
        sqlx::query_as::<_, CategoriaArticulo>(
            r#"
            INSERT INTO categorias_articulo (codigo, nombre, descripcion, activo, creado_en)
            VALUES ($1, $2, $3, $4, NOW())
            RETURNING id_categoria_articulo, codigo, nombre, descripcion, activo, creado_en
            "#,
        )
        .bind(data.codigo)
        .bind(data.nombre)
        .bind(data.descripcion)
        .bind(data.activo)
        .fetch_one(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "categorias_articulo"))
    }

    async fn update(
        &self,
        id: i64,
        data: ActualizarCategoriaArticulo,
    ) -> Result<Option<CategoriaArticulo>, DomainError> {
        sqlx::query_as::<_, CategoriaArticulo>(
            r#"
            UPDATE categorias_articulo
            SET
                codigo = $1,
                nombre = $2,
                descripcion = COALESCE($3, descripcion),
                activo = COALESCE($4, activo)
            WHERE id_categoria_articulo = $5
            RETURNING id_categoria_articulo, codigo, nombre, descripcion, activo, creado_en
            "#,
        )
        .bind(data.codigo)
        .bind(data.nombre)
        .bind(data.descripcion)
        .bind(data.activo)
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "categorias_articulo"))
    }

    async fn delete(&self, id: i64) -> Result<bool, DomainError> {
        let resultado =
            sqlx::query("DELETE FROM categorias_articulo WHERE id_categoria_articulo = $1")
                .bind(id)
                .execute(&self.pool)
                .await
                .map_err(|e| map_sqlx_error(e, "categorias_articulo"))?;

        Ok(resultado.rows_affected() > 0)
    }

    async fn soft_delete(&self, id: i64) -> Result<Option<CategoriaArticulo>, DomainError> {
        sqlx::query_as::<_, CategoriaArticulo>(
            r#"
            UPDATE categorias_articulo
            SET activo = false
            WHERE id_categoria_articulo = $1
            RETURNING id_categoria_articulo, codigo, nombre, descripcion, activo, creado_en
            "#,
        )
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "categorias_articulo"))
    }
}
