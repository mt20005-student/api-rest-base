use async_trait::async_trait;
use sqlx::PgPool;

use crate::{
    domain::{
        entities::unidades_medida::{ActualizarUnidadMedida, NuevaUnidadMedida, UnidadMedida},
        errors::DomainError,
        repositories::unidades_medida_repository::UnidadMedidaRepository,
    },
    infrastructure::persistence::map_sqlx_error,
};

pub struct UnidadesMedidaRepository {
    pool: PgPool,
}

impl UnidadesMedidaRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

#[async_trait]
impl UnidadMedidaRepository for UnidadesMedidaRepository {
    async fn get_all(&self) -> Result<Vec<UnidadMedida>, DomainError> {
        sqlx::query_as::<_, UnidadMedida>(
            "SELECT id_unidad_medida, codigo, nombre, abreviatura, activo, creado_en FROM unidades_medida ORDER BY id_unidad_medida",
        )
        .fetch_all(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "unidades_medida"))
    }

    async fn get_by_id(&self, id: i64) -> Result<Option<UnidadMedida>, DomainError> {
        sqlx::query_as::<_, UnidadMedida>(
            "SELECT id_unidad_medida, codigo, nombre, abreviatura, activo, creado_en FROM unidades_medida WHERE id_unidad_medida = $1",
        )
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "unidades_medida"))
    }

    async fn create(&self, data: NuevaUnidadMedida) -> Result<UnidadMedida, DomainError> {
        sqlx::query_as::<_, UnidadMedida>(
            r#"
            INSERT INTO unidades_medida (codigo, nombre, abreviatura, activo, creado_en)
            VALUES ($1, $2, $3, $4, NOW())
            RETURNING id_unidad_medida, codigo, nombre, abreviatura, activo, creado_en
            "#,
        )
        .bind(data.codigo)
        .bind(data.nombre)
        .bind(data.abreviatura)
        .bind(data.activo)
        .fetch_one(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "unidades_medida"))
    }

    async fn update(
        &self,
        id: i64,
        data: ActualizarUnidadMedida,
    ) -> Result<Option<UnidadMedida>, DomainError> {
        sqlx::query_as::<_, UnidadMedida>(
            r#"
            UPDATE unidades_medida
            SET
                codigo = $1,
                nombre = $2,
                abreviatura = $3,
                activo = COALESCE($4, activo)
            WHERE id_unidad_medida = $5
            RETURNING id_unidad_medida, codigo, nombre, abreviatura, activo, creado_en
            "#,
        )
        .bind(data.codigo)
        .bind(data.nombre)
        .bind(data.abreviatura)
        .bind(data.activo)
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "unidades_medida"))
    }

    async fn delete(&self, id: i64) -> Result<bool, DomainError> {
        let resultado = sqlx::query("DELETE FROM unidades_medida WHERE id_unidad_medida = $1")
            .bind(id)
            .execute(&self.pool)
            .await
            .map_err(|e| map_sqlx_error(e, "unidades_medida"))?;

        Ok(resultado.rows_affected() > 0)
    }

    async fn soft_delete(&self, id: i64) -> Result<Option<UnidadMedida>, DomainError> {
        sqlx::query_as::<_, UnidadMedida>(
            r#"
            UPDATE unidades_medida
            SET activo = false
            WHERE id_unidad_medida = $1
            RETURNING id_unidad_medida, codigo, nombre, abreviatura, activo, creado_en
            "#,
        )
        .bind(id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| map_sqlx_error(e, "unidades_medida"))
    }
}
