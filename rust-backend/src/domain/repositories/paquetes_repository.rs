use async_trait::async_trait;

use crate::domain::{
    entities::paquetes::{
        ActualizarPaquete, DetallePaquete, NuevoDetallePaquete, NuevoPaquete, Paquete,
        PaqueteConDetalles,
    },
    errors::DomainError,
};

#[async_trait]
pub trait PaqueteRepository: Send + Sync {
    async fn get_all(&self) -> Result<Vec<Paquete>, DomainError>;
    async fn get_by_id(&self, id: i64) -> Result<Option<PaqueteConDetalles>, DomainError>;
    async fn create(&self, data: NuevoPaquete) -> Result<PaqueteConDetalles, DomainError>;
    async fn update(
        &self,
        id: i64,
        data: ActualizarPaquete,
    ) -> Result<Option<Paquete>, DomainError>;
    async fn add_detalle(
        &self,
        paquete_id: i64,
        detalle: NuevoDetallePaquete,
    ) -> Result<DetallePaquete, DomainError>;
    async fn remove_detalle(&self, paquete_id: i64, detalle_id: i64) -> Result<bool, DomainError>;
    async fn delete(&self, id: i64) -> Result<bool, DomainError>;
    async fn soft_delete(&self, id: i64) -> Result<Option<Paquete>, DomainError>;
}
