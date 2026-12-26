use async_trait::async_trait;
use rust_decimal::Decimal;

use crate::domain::{
    entities::compras::{ActualizarCompra, Compra, CompraConDetalles, NuevaCompra},
    errors::DomainError,
};

#[async_trait]
pub trait CompraRepository: Send + Sync {
    async fn get_all(&self) -> Result<Vec<Compra>, DomainError>;
    async fn get_by_id(&self, id_compra: i64) -> Result<Option<CompraConDetalles>, DomainError>;
    async fn create(
        &self,
        data: NuevaCompra,
        total_calculado: Decimal,
    ) -> Result<CompraConDetalles, DomainError>;
    async fn update(
        &self,
        id_compra: i64,
        data: ActualizarCompra,
    ) -> Result<Option<Compra>, DomainError>;
    async fn delete(&self, id_compra: i64) -> Result<bool, DomainError>;
}
