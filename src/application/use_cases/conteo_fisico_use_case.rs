use std::sync::Arc;
use chrono::Utc;

use crate::{
    application::use_cases::{normalizar_texto_opcional, validar_id},
    domain::{
        entities::conteos_fisicos::{ConteoFisico, ConteoFisicoConDetalles, NuevoConteoFisico},
        errors::DomainError,
        repositories::conteos_fisicos_repository::ConteoFisicoRepository,
    },
};

pub struct ConteoFisicoUseCase {
    repository: Arc<dyn ConteoFisicoRepository>,
}

impl ConteoFisicoUseCase {
    pub fn new(repository: Arc<dyn ConteoFisicoRepository>) -> Self {
        Self { repository }
    }

    pub async fn get_all(&self) -> Result<Vec<ConteoFisico>, DomainError> {
        self.repository.get_all().await
    }

    pub async fn get_by_id(&self, id: i64) -> Result<ConteoFisicoConDetalles, DomainError> {
        validar_id(id, "conteo físico")?;
        self.repository
            .get_by_id(id)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Conteo físico con id {id} no encontrado")))
    }

    pub async fn create(&self, mut data: NuevoConteoFisico) -> Result<ConteoFisicoConDetalles, DomainError> {
        if data.fecha_conteo > Utc::now().date_naive() {
            return Err(DomainError::Validation(
                "La fecha de conteo no puede ser futura".into(),
            ));
        }
        data.responsable = normalizar_texto_opcional(data.responsable, 150, "El responsable")?;
        data.observaciones = normalizar_texto_opcional(data.observaciones, 1000, "Las observaciones")?;

        if data.detalles.is_empty() {
            return Err(DomainError::Validation(
                "El conteo físico debe incluir al menos un artículo".into(),
            ));
        }

        for item in &mut data.detalles {
            validar_id(item.articulo_id, "artículo")?;
            if item.conteo_fisico.is_sign_negative() || item.conteo_fisico.normalize().scale() > 3 {
                return Err(DomainError::Validation(
                    "El conteo físico debe ser >= 0 y tener hasta 3 decimales".into(),
                ));
            }
            item.motivo_diferencia =
                normalizar_texto_opcional(item.motivo_diferencia.take(), 500, "El motivo")?;
        }

        self.repository.create(data).await
    }

    pub async fn aplicar_ajustes(&self, id_conteo: i64) -> Result<ConteoFisicoConDetalles, DomainError> {
        validar_id(id_conteo, "conteo físico")?;
        self.repository.aplicar_ajustes(id_conteo).await
    }

    pub async fn delete(&self, id: i64) -> Result<(), DomainError> {
        validar_id(id, "conteo físico")?;
        if !self.repository.delete(id).await? {
            return Err(DomainError::NotFound(format!("Conteo físico con id {id} no encontrado")));
        }
        Ok(())
    }
}
