use std::sync::Arc;

use crate::{
    application::use_cases::{normalizar_codigo, normalizar_nombre, validar_id},
    domain::{
        entities::acciones_auditoria::{
            AccionAuditoria, ActualizarAccionAuditoria, NuevaAccionAuditoria,
        },
        errors::DomainError,
        repositories::acciones_auditoria_repository::AccionAuditoriaRepository,
    },
};

pub struct AccionAuditoriaUseCase {
    repository: Arc<dyn AccionAuditoriaRepository>,
}

impl AccionAuditoriaUseCase {
    pub fn new(repository: Arc<dyn AccionAuditoriaRepository>) -> Self {
        Self { repository }
    }

    pub async fn get_all(&self) -> Result<Vec<AccionAuditoria>, DomainError> {
        self.repository.get_all().await
    }

    pub async fn get_by_id(&self, id: i64) -> Result<AccionAuditoria, DomainError> {
        validar_id(id, "acción de auditoría")?;
        self.repository
            .get_by_id(id)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Acción de auditoría con id {id} no encontrada")))
    }

    pub async fn create(&self, mut data: NuevaAccionAuditoria) -> Result<AccionAuditoria, DomainError> {
        data.codigo = normalizar_codigo(&data.codigo, 30)?;
        data.nombre = normalizar_nombre(&data.nombre, 2, 80)?;
        self.repository.create(data).await
    }

    pub async fn update(
        &self,
        id: i64,
        mut data: ActualizarAccionAuditoria,
    ) -> Result<AccionAuditoria, DomainError> {
        validar_id(id, "acción de auditoría")?;
        data.codigo = normalizar_codigo(&data.codigo, 30)?;
        data.nombre = normalizar_nombre(&data.nombre, 2, 80)?;
        self.repository
            .update(id, data)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Acción de auditoría con id {id} no encontrada")))
    }

    pub async fn delete(&self, id: i64) -> Result<(), DomainError> {
        validar_id(id, "acción de auditoría")?;
        if !self.repository.delete(id).await? {
            return Err(DomainError::NotFound(format!("Acción de auditoría con id {id} no encontrada")));
        }
        Ok(())
    }

    pub async fn soft_delete(&self, id: i64) -> Result<AccionAuditoria, DomainError> {
        validar_id(id, "acción de auditoría")?;
        self.repository
            .soft_delete(id)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Acción de auditoría con id {id} no encontrada")))
    }
}
