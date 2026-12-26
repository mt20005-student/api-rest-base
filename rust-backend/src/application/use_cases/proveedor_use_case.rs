use std::sync::Arc;

use crate::{
    application::use_cases::{normalizar_nombre, normalizar_texto_opcional, validar_id},
    domain::{
        entities::proveedores::{ActualizarProveedor, NuevoProveedor, Proveedor},
        errors::DomainError,
        repositories::proveedores_repository::ProveedorRepository,
    },
};

pub struct ProveedorUseCase {
    repository: Arc<dyn ProveedorRepository>,
}

impl ProveedorUseCase {
    pub fn new(repository: Arc<dyn ProveedorRepository>) -> Self {
        Self { repository }
    }

    pub async fn get_all(&self) -> Result<Vec<Proveedor>, DomainError> {
        self.repository.get_all().await
    }

    pub async fn get_by_id(&self, id: i64) -> Result<Proveedor, DomainError> {
        validar_id(id, "proveedor")?;
        self.repository
            .get_by_id(id)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Proveedor con id {id} no encontrado")))
    }

    pub async fn create(&self, mut data: NuevoProveedor) -> Result<Proveedor, DomainError> {
        data.nrc = data.nrc.trim().to_string();
        if data.nrc.is_empty() || data.nrc.chars().count() > 30 {
            return Err(DomainError::Validation(
                "El NRC es obligatorio y no puede superar los 30 caracteres".into(),
            ));
        }
        data.nombre = normalizar_nombre(&data.nombre, 2, 180)?;
        validar_id(data.tipo_proveedor_id, "tipo de proveedor")?;
        data.telefono = normalizar_texto_opcional(data.telefono, 40, "El teléfono")?;
        data.correo = normalizar_texto_opcional(data.correo, 120, "El correo")?;
        if let Some(ref correo) = data.correo {
            if !correo.contains('@') {
                return Err(DomainError::Validation("El correo electrónico no es válido".into()));
            }
        }
        data.direccion = normalizar_texto_opcional(data.direccion, 500, "La dirección")?;
        self.repository.create(data).await
    }

    pub async fn update(
        &self,
        id: i64,
        mut data: ActualizarProveedor,
    ) -> Result<Proveedor, DomainError> {
        validar_id(id, "proveedor")?;
        data.nrc = data.nrc.trim().to_string();
        if data.nrc.is_empty() || data.nrc.chars().count() > 30 {
            return Err(DomainError::Validation(
                "El NRC es obligatorio y no puede superar los 30 caracteres".into(),
            ));
        }
        data.nombre = normalizar_nombre(&data.nombre, 2, 180)?;
        if let Some(tipo_id) = data.tipo_proveedor_id {
            validar_id(tipo_id, "tipo de proveedor")?;
        }
        data.telefono = normalizar_texto_opcional(data.telefono, 40, "El teléfono")?;
        data.correo = normalizar_texto_opcional(data.correo, 120, "El correo")?;
        if let Some(ref correo) = data.correo {
            if !correo.contains('@') {
                return Err(DomainError::Validation("El correo electrónico no es válido".into()));
            }
        }
        data.direccion = normalizar_texto_opcional(data.direccion, 500, "La dirección")?;

        self.repository
            .update(id, data)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Proveedor con id {id} no encontrado")))
    }

    pub async fn delete(&self, id: i64) -> Result<(), DomainError> {
        validar_id(id, "proveedor")?;
        if !self.repository.delete(id).await? {
            return Err(DomainError::NotFound(format!("Proveedor con id {id} no encontrado")));
        }
        Ok(())
    }

    pub async fn soft_delete(&self, id: i64) -> Result<Proveedor, DomainError> {
        validar_id(id, "proveedor")?;
        self.repository
            .soft_delete(id)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Proveedor con id {id} no encontrado")))
    }
}
