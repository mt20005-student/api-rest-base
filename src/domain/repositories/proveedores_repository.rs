use sqlx::{PgPool, Row};
use crate::domain::entities::proveedores::{proveedores, NuevoProveedor, actualizarProveedor};


pub struct ProveedoresRepository {
    pool: PgPool,
}

impl ProveedoresRepository {
    pub fn new(pool: PgPool) -> Self{
        Self { pool }
    }

    pub async fn get_all(&self) -> Result<Vec<proveedores>, sqlx::Error> {
        let proveedores = sqlx::query_as::<_, proveedores>(
            r#"SELECT * FROM proveedores ORDER BY id_proveedores ASC"#
        )
            .fetch_all(&self.pool)
            .await?;
        Ok(proveedores)
    }

    pub async fn get_by_id(&self, id_proveedor: i64) -> Result<Option<proveedores>, sqlx::Error>{
         let proveedor = sqlx::query_as::<_, proveedores>(
            r#"SELECT * FROM proveedores WHERE id_proveedor = $1"#
        )
           .bind(id_proveedor)
           .fetch_optional(&self.pool)
           .await?;
        Ok(proveedor)
    }

    pub async fn create(&self, nuevo_proveedor: NuevoProveedor) -> Result<proveedores, sqlx::Error> {
        let proveedor = sqlx::query_as::<_, proveedores>(
            r#"
            INSERT INTO proveedores (
                nrc, nombre, tipo_proveedor,
                telefono, correo, direccion, activo,
                creado_en, actualizado_en
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
            RETURNING *
            "#,
        )
        .bind(nuevo_proveedor.nrc)
        .bind(nuevo_proveedor.nombre)
        .bind(nuevo_proveedor.tipo_proveedor)
        .bind(nuevo_proveedor.telefono)
        .bind(nuevo_proveedor.correo)
        .bind(nuevo_proveedor.direccion)
        .bind(nuevo_proveedor.activo)
        .fetch_one(&self.pool)
        .await?;

        Ok(proveedor)
    }

    pub async fn update(&self, id_proveedor: i64, actualizar_proveedor: actualizarProveedor) -> Result<Option<proveedores>, sqlx::Error>{
        let proveedor = sqlx::query_as::<_, proveedores>(
            r#"
            UPDATE proveedores 
            SET 
                nrc = COALESCE($1, nrc), 
                nombre = COALESCE($2, nombre),
                tipo_proveedor = COALESCE($3, tipo_proveedor),
                telefono = COALESCE($4, telefono),
                correo = COALESCE($5, correo),
                direccion = COALESCE($5, direccion),
                activo = COALESCE($6, activo),
                actualizado_en = NOW()
            WHERE id_proveedor = $8
            RETURNING *
            "#,
        )
        .bind(actualizar_proveedor.nrc)
        .bind(actualizar_proveedor.nombre)
        .bind(actualizar_proveedor.tipo_proveedor)
        .bind(actualizar_proveedor.telefono)
        .bind(actualizar_proveedor.correo)
        .bind(actualizar_proveedor.direccion)
        .bind(actualizar_proveedor.activo)
        .bind(id_proveedor)
        .fetch_optional(&self.pool)
        .await?;

        Ok(proveedor)
    }

    pub async fn delete(&self, id_proveedores: i64) -> Result<bool, sqlx::Error> {
        let resultado = sqlx::query("DELETE FROM proveedores WHERE id_proveedores = $1")
            .bind(id_proveedores)
            .execute(&self.pool)
            .await?;

        Ok(resultado.rows_affected() > 0)
    }

    pub async fn soft_delete(&self, id_proveedores: i64) -> Result<Option<proveedores>, sqlx::Error> {
        let proveedor = sqlx::query_as::<_, proveedores>(
            r#"
            UPDATE proveedores
            SET activo = false, actualizado_en = NOW()
            WHERE id_proveedores = $1
            RETURNING *
            "#,
        )
        .bind(id_proveedores)
        .fetch_optional(&self.pool)
        .await?;

        Ok(proveedor)
    }
}



