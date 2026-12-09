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
        let proveedores = sqlx::query_as::<_, proveedores>("SELECT * FROM proveedores
        ")
            .fetch_all(&self.pool)
            .await?;
        Ok(proveedores)
    }

    pub async fn get_by_id(&self, id_proveedor: i64) -> Result<Option<proveedores>, sqlx::Error>{
         let proveedor = sqlx::query_as::<_, proveedores>("SELECT * FROM proveedores WHERE id_proveedor = $1
        ")
           .bind(id_proveedor)
           .fetch_optional(&self.pool)
           .await?;
        Ok(proveedor)
    }

    pub async fn create(&self, nuevo_proveedor: NuevoProveedor) -> Result<proveedores, sqlx::Error>{
        let proveedor = sqlx::query_as::<_,proveedores>(
           r#"
            INSERT INTO proveedores (
                nrc, nombre, tipo_proveedor,
                telefono, correo, direccion, activo,
                creado_en, actualizado_en
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
            RETURNING *
            "#
        )
        .bind(nuevo_proveedor.nrc)
        .bind(nuevo_proveedor.nombre)
        .bind(nuevo_proveedor.tipo_proveedor)
        .bind(nuevo_proveedor.telefono)
        .bind(nuevo_proveedor.correo)
        .bind(nuevo_proveedor.activo)
        .bind(nuevo_proveedor.creado_en)
        .bind(nuevo_proveedor.actualizado_en)
        .fetch_one(&self.pool)
        .await?;


        Ok(proveedor)
    }

    pub async fn update(&self, id_proveedor: i64, actualizar_proveedor: actualizarProveedor) -> Result<Option<proveedores>, sqlx::Error>{
        let proveedore = sqlx::query_as::<_, proveedores>(
            r#"
            UPDATE proveedores SET  
            
            "#
        )
    }
}



