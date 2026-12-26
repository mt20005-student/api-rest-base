use std::sync::Arc;

use crate::{
    application::use_cases::{normalizar_codigo, normalizar_nombre, validar_id},
    domain::{
        entities::estados_servicio::{ActualizarEstadoServicio, EstadoServicio, NuevoEstadoServicio},
        errors::DomainError,
        repositories::estados_servicio_repository::EstadoServicioRepository,
    },
};

pub struct EstadoServicioUseCase {
    repository: Arc<dyn EstadoServicioRepository>,
}

impl EstadoServicioUseCase {
    pub fn new(repository: Arc<dyn EstadoServicioRepository>) -> Self {
        Self { repository }
    }

    pub async fn get_all(&self) -> Result<Vec<EstadoServicio>, DomainError> {
        self.repository.get_all().await
    }

    pub async fn get_by_id(&self, id: i64) -> Result<EstadoServicio, DomainError> {
        validar_id(id, "estado de servicio")?;
        self.repository
            .get_by_id(id)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Estado de servicio con id {id} no encontrado")))
    }

    pub async fn create(&self, mut data: NuevoEstadoServicio) -> Result<EstadoServicio, DomainError> {
        data.codigo = normalizar_codigo(&data.codigo, 30)?;
        data.nombre = normalizar_nombre(&data.nombre, 2, 80)?;
        if data.orden_flujo <= 0 {
            return Err(DomainError::Validation("El orden de flujo debe ser positivo".into()));
        }
        self.repository.create(data).await
    }

    pub async fn update(
        &self,
        id: i64,
        mut data: ActualizarEstadoServicio,
    ) -> Result<EstadoServicio, DomainError> {
        validar_id(id, "estado de servicio")?;
        data.codigo = normalizar_codigo(&data.codigo, 30)?;
        data.nombre = normalizar_nombre(&data.nombre, 2, 80)?;
        if let Some(orden) = data.orden_flujo {
            if orden <= 0 {
                return Err(DomainError::Validation("El orden de flujo debe ser positivo".into()));
            }
        }
        self.repository
            .update(id, data)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Estado de servicio con id {id} no encontrado")))
    }

    pub async fn delete(&self, id: i64) -> Result<(), DomainError> {
        validar_id(id, "estado de servicio")?;
        if !self.repository.delete(id).await? {
            return Err(DomainError::NotFound(format!("Estado de servicio con id {id} no encontrado")));
        }
        Ok(())
    }

    pub async fn soft_delete(&self, id: i64) -> Result<EstadoServicio, DomainError> {
        validar_id(id, "estado de servicio")?;
        self.repository
            .soft_delete(id)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Estado de servicio con id {id} no encontrado")));
    }
}
