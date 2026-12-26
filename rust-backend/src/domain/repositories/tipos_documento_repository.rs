use async_trait::async_trait;

use crate::domain::{
    entities::tipos_documento::{ActualizarTipoDocumento, NuevoTipoDocumento, TipoDocumento},
    errors::DomainError,
};

#[async_trait]
pub trait TipoDocumentoRepository: Send + Sync {
    async fn get_all(&self) -> Result<Vec<TipoDocumento>, DomainError>;
    async fn get_by_id(&self, id: i64) -> Result<Option<TipoDocumento>, DomainError>;
    async fn create(&self, data: NuevoTipoDocumento) -> Result<TipoDocumento, DomainError>;
    async fn update(
        &self,
        id: i64,
        data: ActualizarTipoDocumento,
    ) -> Result<Option<TipoDocumento>, DomainError>;
    async fn delete(&self, id: i64) -> Result<bool, DomainError>;
    async fn soft_delete(&self, id: i64) -> Result<Option<TipoDocumento>, DomainError>;
}
