use std::sync::Arc;

use crate::domain::{
    entities::proveedores::{actualizarProveedor, proveedores, NuevoProveedor},
    errors::DomainError,
    repositories::proveedores_repository::ProveedorRepository,
};

pub struct ProveedorUseCase {
    repository: Arc<dyn ProveedorRepository>,
}

impl ProveedorUseCase {
    pub fn new(repository: Arc<dyn ProveedorRepository>) -> Self {
        Self { repository }
    }

    pub async fn get_all(&self) -> Result<Vec<proveedores>, DomainError> {
        self.repository.get_all().await
    }

    pub async fn get_by_id(&self, id_proveedores: i64) -> Result<proveedores, DomainError> {
        self.repository
            .get_by_id(id_proveedores)
            .await?
            .ok_or_else(|| {
                DomainError::NotFound(format!("Proveedor con id {id_proveedores} no encontrado"))
            })
    }

    pub async fn create(&self, mut data: NuevoProveedor) -> Result<NuevoProveedor, DomainError> {
        data.nrc = data.nrc.trim().to_string();
        data.nombre = data.nombre.trim().to_string();
        data.tipo_proveedor = data.tipo_proveedor.trim().to_string();

        if data.nrc.is_empty() {
            return Err(DomainError::Validation("El NRC es obligatorio".into()));
        }
        if data.nombre.is_empty() {
            return Err(DomainError::Validation(
                "El nombre del proveedor es obligatorio".into(),
            ));
        }
        if data.tipo_proveedor.is_empty() {
            return Err(DomainError::Validation(
                "El tipo de proveedor es obligatorio".into(),
            ));
        }

        self.repository.create(data).await
    }

    pub async fn update(
        &self,
        id_proveedores: i64,
        data: actualizarProveedor,
    ) -> Result<actualizarProveedor, DomainError> {

        if data.nrc.trim().is_empty() {
            return Err(DomainError::Validation("El NRC no puede estar vacío".into()));
        }
        
        if data.nombre.trim().is_empty() {
            return Err(DomainError::Validation(
                "El nombre no puede estar vacío".into(),
            ));
        }

        self.repository
            .update(id_proveedores, data)
            .await?
            .ok_or_else(|| {
                DomainError::NotFound(format!("Proveedor con id {id_proveedores} no encontrado"))
            })
    }

    pub async fn delete(&self, id_proveedores: i64) -> Result<(), DomainError> {
        let eliminado = self.repository.delete(id_proveedores).await?;
        if !eliminado {
            return Err(DomainError::NotFound(format!(
                "Proveedor con id {id_proveedores} no encontrado"
            )));
        }
        Ok(())
    }

    pub async fn soft_delete(&self, id_proveedores: i64) -> Result<proveedores, DomainError> {
        self.repository
            .soft_delete(id_proveedores)
            .await?
            .ok_or_else(|| {
                DomainError::NotFound(format!("Proveedor con id {id_proveedores} no encontrado"))
            })
    }
}