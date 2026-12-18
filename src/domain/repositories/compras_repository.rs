use async_trait::async_trait;

use crate::domain::{
    entities::compras::{ActualizarCompra, NuevaCompra, Compras},
    errors::DomainError,
};

#[async_trait]
pub trait CompraRepository: Send + Sync {
    async fn get_all(&self) -> Result<Vec<Compras>, DomainError>;
    async fn get_by_id(&self, id_compra: i64) -> Result<Option<Compras>, DomainError>;
    async fn create(&self, nueva_compra: NuevaCompra) -> Result<NuevaCompra, DomainError>;
    async fn update(
        &self,
        id_compra: i64,
        actualizar_compra: ActualizarCompra,        
    ) -> Result<Option<ActualizarCompra>, DomainError>;
    async fn delete(&self, id_compra: i64) -> Result<bool, DomainError>; 
    //no se aplica compras no se pueden ocultar
   // async fn soft_delete(&self, id_compra: i64) -> Result<Option<Compras>, DomainError>;   
}