use async_trait::async_trait;

use crate::domain::{
    entities::proveedores::{actualizarProveedor, proveedores, NuevoProveedor},
    errors::DomainError,
};

#[async_trait]
pub trait ProveedorRepository: Send + Sync {
    async fn get_all(&self) -> Result<Vec<proveedores>, DomainError>;
    async fn get_by_id(&self, id_proveedor: i64) -> Result<Option<proveedores>, DomainError>;
    async fn create(&self, nuevo_proveedor: NuevoProveedor) -> Result<NuevoProveedor, DomainError>;
    async fn update(
        &self,
        id_proveedor: i64,
        actualizar_proveedor: actualizarProveedor,        
    ) -> Result<Option<actualizarProveedor>, DomainError>;
    async fn delete(&self, id_proveedor: i64) -> Result<bool, DomainError>;
    async fn soft_delete(&self, id_proveedor: i64) -> Result<Option<proveedores>, DomainError>;       
}