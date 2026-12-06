use sqlx::{PgPool, Row};
use crate::domain::entities::proveedores::{proveedores, NuevoProveedor, actualizar_prestamo};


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

    pub async fn create(&self, nuevo_proveedor: NuevoProveedor) -> Result<Option<proveedores>, sqlx::Error>{
        let proveedor = sqlx::<_, proveedores>(
            
        )
    }
}



