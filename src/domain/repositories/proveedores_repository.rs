use async_trait::async_trait;

use crate::domain::{
    entities::proveedores::{ActualizarProveedor, NuevoProveedor, Proveedor},
    errors::DomainError,
};

#[async_trait]
pub trait ProveedorRepository: Send + Sync {
    async fn get_all(&self) -> Result<Vec<Proveedor>, DomainError>;
    async fn get_by_id(&self, id_proveedor: i64) -> Result<Option<Proveedor>, DomainError>;
    async fn create(&self, data: NuevoProveedor) -> Result<Proveedor, DomainError>;
    async fn update(
        &self,
        id_proveedor: i64,
        data: ActualizarProveedor,
    ) -> Result<Option<Proveedor>, DomainError>;
    async fn delete(&self, id_proveedor: i64) -> Result<bool, DomainError>;
    async fn soft_delete(&self, id_proveedor: i64) -> Result<Option<Proveedor>, DomainError>;
}
