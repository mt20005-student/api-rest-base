use std::sync::Arc;

use crate::{
    application::use_cases::{normalizar_codigo, normalizar_nombre, validar_id},
    domain::{
        entities::unidades_medida::{ActualizarUnidadMedida, NuevaUnidadMedida, UnidadMedida},
        errors::DomainError,
        repositories::unidades_medida_repository::UnidadMedidaRepository,
    },
};

pub struct UnidadMedidaUseCase {
    repository: Arc<dyn UnidadMedidaRepository>,
}

impl UnidadMedidaUseCase {
    pub fn new(repository: Arc<dyn UnidadMedidaRepository>) -> Self {
        Self { repository }
    }

    pub async fn get_all(&self) -> Result<Vec<UnidadMedida>, DomainError> {
        self.repository.get_all().await
    }

    pub async fn get_by_id(&self, id: i64) -> Result<UnidadMedida, DomainError> {
        validar_id(id, "unidad de medida")?;
        self.repository
            .get_by_id(id)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Unidad de medida con id {id} no encontrada")))
    }

    pub async fn create(&self, mut data: NuevaUnidadMedida) -> Result<UnidadMedida, DomainError> {
        data.codigo = normalizar_codigo(&data.codigo, 20)?;
        data.nombre = normalizar_nombre(&data.nombre, 2, 60)?;
        data.abreviatura = data.abreviatura.trim().to_uppercase();
        if data.abreviatura.is_empty() || data.abreviatura.chars().count() > 15 {
            return Err(DomainError::Validation(
                "La abreviatura es obligatoria y no puede superar los 15 caracteres".into(),
            ));
        }
        self.repository.create(data).await
    }

    pub async fn update(
        &self,
        id: i64,
        mut data: ActualizarUnidadMedida,
    ) -> Result<UnidadMedida, DomainError> {
        validar_id(id, "unidad de medida")?;
        data.codigo = normalizar_codigo(&data.codigo, 20)?;
        data.nombre = normalizar_nombre(&data.nombre, 2, 60)?;
        data.abreviatura = data.abreviatura.trim().to_uppercase();
        if data.abreviatura.is_empty() || data.abreviatura.chars().count() > 15 {
            return Err(DomainError::Validation(
                "La abreviatura es obligatoria y no puede superar los 15 caracteres".into(),
            ));
        }
        self.repository
            .update(id, data)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Unidad de medida con id {id} no encontrada")))
    }

    pub async fn delete(&self, id: i64) -> Result<(), DomainError> {
        validar_id(id, "unidad de medida")?;
        if !self.repository.delete(id).await? {
            return Err(DomainError::NotFound(format!("Unidad de medida con id {id} no encontrada")));
        }
        Ok(())
    }

    pub async fn soft_delete(&self, id: i64) -> Result<UnidadMedida, DomainError> {
        validar_id(id, "unidad de medida")?;
        self.repository
            .soft_delete(id)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Unidad de medida con id {id} no encontrada")))
    }
}
