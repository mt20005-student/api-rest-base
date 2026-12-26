use async_trait::async_trait;

use crate::domain::{
    entities::bitacora_auditoria::{BitacoraAuditoria, FiltroBitacora, NuevaBitacoraAuditoria},
    errors::DomainError,
};

#[async_trait]
pub trait BitacoraAuditoriaRepository: Send + Sync {
    async fn get_all(
        &self,
        filtro: FiltroBitacora,
    ) -> Result<Vec<BitacoraAuditoria>, DomainError>;
    async fn get_by_id(&self, id: i64) -> Result<Option<BitacoraAuditoria>, DomainError>;
    async fn create(&self, data: NuevaBitacoraAuditoria) -> Result<BitacoraAuditoria, DomainError>;
}
