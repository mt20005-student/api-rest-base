use async_trait::async_trait;

use crate::domain::{
    entities::tipos_proveedor::{ActualizarTipoProveedor, NuevoTipoProveedor,TiposProveedor},
    errors::DomainError,
};

#[async_trait]
pub trait TipoProveedorRepository: Send + Sync {
    async fn get_all(&self) -> Result<Vec<TiposProveedor>, DomainError>;
    async fn get_by_id(&self, id_tipo_proveedor: i64) -> Result<Option<TiposProveedor>, DomainError>;
    async fn create(&self, nuevo_tipo_proveedor: NuevoTipoProveedor) -> Result<NuevoTipoProveedor, DomainError>;
    async fn update(
        &self,
        id_tipo_proveedor: i64,
        actualizar_tipo_proveedor: ActualizarTipoProveedor,
    ) -> Result<Option<ActualizarTipoProveedor>, DomainError>;
    async fn delete(&self, id_tipo_proveedor: i64) -> Result<bool, DomainError>;
    async fn soft_delete(&self, id_tipo_proveedor: i64) ->Result<Option<TiposProveedor>, DomainError>;
}