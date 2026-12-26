use async_trait::async_trait;

use crate::domain::{
    entities::servicios_funerarios::{
        ActualizarServicioFunerario, CambiarEstadoServicio, NuevoServicioFunerario,
        ServicioFunerario,
    },
    errors::DomainError,
};

#[async_trait]
pub trait ServicioFunerarioRepository: Send + Sync {
    async fn get_all(&self) -> Result<Vec<ServicioFunerario>, DomainError>;
    async fn get_by_id(&self, id: i64) -> Result<Option<ServicioFunerario>, DomainError>;
    async fn create(&self, data: NuevoServicioFunerario) -> Result<ServicioFunerario, DomainError>;
    async fn update(
        &self,
        id: i64,
        data: ActualizarServicioFunerario,
    ) -> Result<Option<ServicioFunerario>, DomainError>;
    async fn cambiar_estado(
        &self,
        id: i64,
        data: CambiarEstadoServicio,
    ) -> Result<Option<ServicioFunerario>, DomainError>;
    async fn delete(&self, id: i64) -> Result<bool, DomainError>;
}
