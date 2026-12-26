use async_trait::async_trait;

use crate::domain::{
    entities::tipos_proveedor::{ActualizarTipoProveedor, NuevoTipoProveedor, TiposProveedor},
    errors::DomainError,
};

#[async_trait]
pub trait TipoProveedorRepository: Send + Sync {
    async fn get_all(&self) -> Result<Vec<TiposProveedor>, DomainError>;
    async fn get_by_id(&self, id_tipo_proveedor: i64) -> Result<Option<TiposProveedor>, DomainError>;
    async fn create(&self, data: NuevoTipoProveedor) -> Result<TiposProveedor, DomainError>;
    async fn update(
        &self,
        id_tipo_proveedor: i64,
        data: ActualizarTipoProveedor,
    ) -> Result<Option<TiposProveedor>, DomainError>;
    async fn delete(&self, id_tipo_proveedor: i64) -> Result<bool, DomainError>;
    async fn soft_delete(&self, id_tipo_proveedor: i64)
        -> Result<Option<TiposProveedor>, DomainError>;
}
