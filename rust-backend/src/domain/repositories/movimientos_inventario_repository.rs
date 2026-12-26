use async_trait::async_trait;

use crate::domain::{
    entities::movimientos_inventario::{MovimientoInventario, NuevoMovimientoInventario},
    errors::DomainError,
};

#[async_trait]
pub trait MovimientoInventarioRepository: Send + Sync {
    async fn get_all(&self) -> Result<Vec<MovimientoInventario>, DomainError>;
    async fn get_by_articulo(&self, articulo_id: i64)
        -> Result<Vec<MovimientoInventario>, DomainError>;
    async fn get_by_id(&self, id: i64) -> Result<Option<MovimientoInventario>, DomainError>;
    async fn create(
        &self,
        data: NuevoMovimientoInventario,
    ) -> Result<MovimientoInventario, DomainError>;
}
