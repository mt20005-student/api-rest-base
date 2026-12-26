use async_trait::async_trait;

use crate::domain::{
    entities::acciones_auditoria::{AccionAuditoria, ActualizarAccionAuditoria, NuevaAccionAuditoria},
    errors::DomainError,
};

#[async_trait]
pub trait AccionAuditoriaRepository: Send + Sync {
    async fn get_all(&self) -> Result<Vec<AccionAuditoria>, DomainError>;
    async fn get_by_id(&self, id: i64) -> Result<Option<AccionAuditoria>, DomainError>;
    async fn create(&self, data: NuevaAccionAuditoria) -> Result<AccionAuditoria, DomainError>;
    async fn update(
        &self,
        id: i64,
        data: ActualizarAccionAuditoria,
    ) -> Result<Option<AccionAuditoria>, DomainError>;
    async fn delete(&self, id: i64) -> Result<bool, DomainError>;
    async fn soft_delete(&self, id: i64) -> Result<Option<AccionAuditoria>, DomainError>;
}
