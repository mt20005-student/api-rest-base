use async_trait::async_trait;

use crate::domain::{
    entities::tipos_movimiento::{ActualizarTipoMovimiento, NuevoTipoMovimiento, TipoMovimiento},
    errors::DomainError,
};

#[async_trait]
pub trait TipoMovimientoRepository: Send + Sync {
    async fn get_all(&self) -> Result<Vec<TipoMovimiento>, DomainError>;
    async fn get_by_id(&self, id: i64) -> Result<Option<TipoMovimiento>, DomainError>;
    async fn create(&self, data: NuevoTipoMovimiento) -> Result<TipoMovimiento, DomainError>;
    async fn update(
        &self,
        id: i64,
        data: ActualizarTipoMovimiento,
    ) -> Result<Option<TipoMovimiento>, DomainError>;
    async fn delete(&self, id: i64) -> Result<bool, DomainError>;
    async fn soft_delete(&self, id: i64) -> Result<Option<TipoMovimiento>, DomainError>;
}
