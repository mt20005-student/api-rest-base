use async_trait::async_trait;

use crate::domain::{
    entities::estados_servicio::{ActualizarEstadoServicio, EstadoServicio, NuevoEstadoServicio},
    errors::DomainError,
};

#[async_trait]
pub trait EstadoServicioRepository: Send + Sync {
    async fn get_all(&self) -> Result<Vec<EstadoServicio>, DomainError>;
    async fn get_by_id(&self, id: i64) -> Result<Option<EstadoServicio>, DomainError>;
    async fn create(&self, data: NuevoEstadoServicio) -> Result<EstadoServicio, DomainError>;
    async fn update(
        &self,
        id: i64,
        data: ActualizarEstadoServicio,
    ) -> Result<Option<EstadoServicio>, DomainError>;
    async fn delete(&self, id: i64) -> Result<bool, DomainError>;
    async fn soft_delete(&self, id: i64) -> Result<Option<EstadoServicio>, DomainError>;
}
