use std::sync::Arc;

use crate::{
    application::use_cases::{normalizar_codigo, normalizar_nombre, normalizar_texto_opcional, validar_id},
    domain::{
        entities::tipos_proveedor::{ActualizarTipoProveedor, NuevoTipoProveedor, TiposProveedor},
        errors::DomainError,
        repositories::tipos_proveedor_repository::TipoProveedorRepository,
    },
};

pub struct TipoProveedorCase {
    repository: Arc<dyn TipoProveedorRepository>,
}

impl TipoProveedorCase {
    pub fn new(repository: Arc<dyn TipoProveedorRepository>) -> Self {
        Self { repository }
    }

    pub async fn get_all(&self) -> Result<Vec<TiposProveedor>, DomainError> {
        self.repository.get_all().await
    }

    pub async fn get_by_id(&self, id: i64) -> Result<TiposProveedor, DomainError> {
        validar_id(id, "tipo de proveedor")?;
        self.repository
            .get_by_id(id)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Tipo de proveedor con id {id} no encontrado")))
    }

    pub async fn create(&self, mut data: NuevoTipoProveedor) -> Result<TiposProveedor, DomainError> {
        data.codigo = normalizar_codigo(&data.codigo, 30)?;
        data.nombre = normalizar_nombre(&data.nombre, 2, 80)?;
        data.descripcion = normalizar_texto_opcional(data.descripcion, 500, "La descripción")?;
        self.repository.create(data).await
    }

    pub async fn update(
        &self,
        id: i64,
        mut data: ActualizarTipoProveedor,
    ) -> Result<TiposProveedor, DomainError> {
        validar_id(id, "tipo de proveedor")?;
        data.codigo = normalizar_codigo(&data.codigo, 30)?;
        data.nombre = normalizar_nombre(&data.nombre, 2, 80)?;
        data.descripcion = normalizar_texto_opcional(data.descripcion, 500, "La descripción")?;
        self.repository
            .update(id, data)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Tipo de proveedor con id {id} no encontrado")))
    }

    pub async fn delete(&self, id: i64) -> Result<(), DomainError> {
        validar_id(id, "tipo de proveedor")?;
        if !self.repository.delete(id).await? {
            return Err(DomainError::NotFound(format!("Tipo de proveedor con id {id} no encontrado")));
        }
        Ok(())
    }

    pub async fn soft_delete(&self, id: i64) -> Result<TiposProveedor, DomainError> {
        validar_id(id, "tipo de proveedor")?;
        self.repository
            .soft_delete(id)
            .await?
            .ok_or_else(|| DomainError::NotFound(format!("Tipo de proveedor con id {id} no encontrado")))
    }
}
