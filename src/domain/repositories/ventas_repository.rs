use async_trait::async_trait;
use rust_decimal::Decimal;

use crate::domain::{
    entities::ventas::{ActualizarVenta, NuevaVenta, Venta, VentaConDetalles},
    errors::DomainError,
};

#[async_trait]
pub trait VentaRepository: Send + Sync {
    async fn get_all(&self) -> Result<Vec<Venta>, DomainError>;
    async fn get_by_id(&self, id_venta: i64) -> Result<Option<VentaConDetalles>, DomainError>;
    async fn create(
        &self,
        data: NuevaVenta,
        total_calculado: Decimal,
    ) -> Result<VentaConDetalles, DomainError>;
    async fn update(
        &self,
        id_venta: i64,
        data: ActualizarVenta,
    ) -> Result<Option<Venta>, DomainError>;
    async fn delete(&self, id_venta: i64) -> Result<bool, DomainError>;
}
