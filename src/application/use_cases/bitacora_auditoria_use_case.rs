use std::sync::Arc;

use crate::{
    application::use_cases::{normalizar_texto_opcional, validar_id},
    domain::{
        entities::bitacora_auditoria::{BitacoraAuditoria, FiltroBitacora, NuevaBitacoraAuditoria},
        errors::DomainError,
        repositories::bitacora_auditoria_repository::BitacoraAuditoriaRepository,
    },
};

pub struct BitacoraAuditoriaUseCase {
    repository: Arc<dyn BitacoraAuditoriaRepository>,
}

impl BitacoraAuditoriaUseCase {
    pub fn new(repository: Arc<dyn BitacoraAuditoriaRepository>) -> Self {
        Self { repository }
    }

    pub async fn get_all(
        &self,
        filtro: FiltroBitacora,
    ) -> Result<Vec<BitacoraAuditoria>, DomainError> {
        self.repository.get_all(filtro).await
    }

    pub async fn get_by_id(&self, id: i64) -> Result<BitacoraAuditoria, DomainError> {
        validar_id(id, "bitácora de auditoría")?;
        self.repository
            .get_by_id(id)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Registro de auditoría {id} no encontrado")))
    }

    pub async fn create(
        &self,
        mut data: NuevaBitacoraAuditoria,
    ) -> Result<BitacoraAuditoria, DomainError> {
        data.tabla_afectada = data.tabla_afectada.trim().to_string();
        if data.tabla_afectada.is_empty() || data.tabla_afectada.chars().count() > 60 {
            return Err(DomainError::Validation(
                "La tabla afectada es obligatoria y no puede superar los 60 caracteres".into(),
            ));
        }
        validar_id(data.registro_id, "registro")?;
        validar_id(data.accion_auditoria_id, "acción de auditoría")?;
        data.usuario_nombre = normalizar_texto_opcional(data.usuario_nombre, 120, "El usuario")?;

        self.repository.create(data).await
    }
}
