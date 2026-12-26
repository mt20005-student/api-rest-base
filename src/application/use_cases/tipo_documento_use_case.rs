use std::sync::Arc;

use crate::{
    application::use_cases::{normalizar_codigo, normalizar_nombre, validar_id},
    domain::{
        entities::tipos_documento::{ActualizarTipoDocumento, NuevoTipoDocumento, TipoDocumento},
        errors::DomainError,
        repositories::tipos_documento_repository::TipoDocumentoRepository,
    },
};

pub struct TipoDocumentoUseCase {
    repository: Arc<dyn TipoDocumentoRepository>,
}

impl TipoDocumentoUseCase {
    pub fn new(repository: Arc<dyn TipoDocumentoRepository>) -> Self {
        Self { repository }
    }

    pub async fn get_all(&self) -> Result<Vec<TipoDocumento>, DomainError> {
        self.repository.get_all().await
    }

    pub async fn get_by_id(&self, id: i64) -> Result<TipoDocumento, DomainError> {
        validar_id(id, "tipo de documento")?;
        self.repository
            .get_by_id(id)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Tipo de documento con id {id} no encontrado")))
    }

    pub async fn create(&self, mut data: NuevoTipoDocumento) -> Result<TipoDocumento, DomainError> {
        data.codigo = normalizar_codigo(&data.codigo, 20)?;
        data.nombre = normalizar_nombre(&data.nombre, 2, 100)?;
        if !data.aplica_compras && !data.aplica_ventas {
            return Err(DomainError::Validation(
                "El tipo de documento debe aplicar al menos a compras o ventas".into(),
            ));
        }
        self.repository.create(data).await
    }

    pub async fn update(
        &self,
        id: i64,
        mut data: ActualizarTipoDocumento,
    ) -> Result<TipoDocumento, DomainError> {
        validar_id(id, "tipo de documento")?;
        data.codigo = normalizar_codigo(&data.codigo, 20)?;
        data.nombre = normalizar_nombre(&data.nombre, 2, 100)?;
        self.repository
            .update(id, data)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Tipo de documento con id {id} no encontrado")))
    }

    pub async fn delete(&self, id: i64) -> Result<(), DomainError> {
        validar_id(id, "tipo de documento")?;
        if !self.repository.delete(id).await? {
            return Err(DomainError::NotFound(format!("Tipo de documento con id {id} no encontrado")));
        }
        Ok(())
    }

    pub async fn soft_delete(&self, id: i64) -> Result<TipoDocumento, DomainError> {
        validar_id(id, "tipo de documento")?;
        self.repository
            .soft_delete(id)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Tipo de documento con id {id} no encontrado")))
    }
}
